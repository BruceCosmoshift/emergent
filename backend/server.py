# Tradepost Backend Server - WITH REVIEW SYSTEM

from fastapi import FastAPI, APIRouter, HTTPException, status, Depends, UploadFile, File, Query
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
from dotenv import load_dotenv
from pathlib import Path
from datetime import datetime, timezone, timedelta
from typing import List, Optional
import os
import logging
import base64
import uuid

from models import (
    User, UserCreate, UserLogin, UserUpdate, UserResponse,
    Listing, ListingCreate, ListingUpdate, ListingResponse, ListingImage,
    Message, MessageCreate,
    SafetyAlert, SafetyAlertCreate,
    Transaction, Category,
    SuccessResponse, ErrorResponse,
    UserTier, ProfileType, VerificationStatus, ListingStatus, ListingType, AlertType
)
from auth import (
    get_password_hash, verify_password, create_access_token, create_refresh_token,
    get_current_user_id, check_listing_limit, deduct_listing_credit, check_image_limit
)
from ai_services import (
    verify_id_document_ai, verify_business_document_ai,
    moderate_message_content_ai, moderate_listing_content_ai
)

load_dotenv(Path(__file__).parent / '.env')

mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

app = FastAPI(title="Tradepost API", version="1.0.0")
api_router = APIRouter(prefix="/api")
security = HTTPBearer()

logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(name)s - %(levelname)s - %(message)s')
logger = logging.getLogger(__name__)

async def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(security)) -> dict:
    user_id = await get_current_user_id(credentials)
    user = await db.users.find_one({"id": user_id}, {"_id": 0})
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    if not user.get("is_active"):
        raise HTTPException(status_code=403, detail="Account inactive")
    if user.get("is_banned"):
        raise HTTPException(status_code=403, detail=f"Account banned: {user.get('ban_reason')}")
    return user

@api_router.post("/auth/register", response_model=SuccessResponse, status_code=status.HTTP_201_CREATED)
async def register(user_data: UserCreate):
    existing_user = await db.users.find_one({"email": user_data.email})
    if existing_user:
        raise HTTPException(status_code=400, detail="Email already registered")
    
    user = User(
        email=user_data.email,
        hashed_password=get_password_hash(user_data.password),
        profile_type=user_data.profile_type,
        full_name=user_data.full_name,
        phone=user_data.phone
    )
    
    if user.subscription.tier == UserTier.FREE:
        user.credits.tier_listing_credits = 2
        user.credits.tier_credits_expiry = datetime.now(timezone.utc) + timedelta(days=90)
    
    user_dict = user.model_dump()
    user_dict['created_at'] = user_dict['created_at'].isoformat()
    user_dict['updated_at'] = user_dict['updated_at'].isoformat()
    if user_dict['credits']['tier_credits_expiry']:
        user_dict['credits']['tier_credits_expiry'] = user_dict['credits']['tier_credits_expiry'].isoformat()
    
    await db.users.insert_one(user_dict)
    
    access_token = create_access_token(data={"sub": user.id})
    refresh_token = create_refresh_token(data={"sub": user.id})
    
    return SuccessResponse(
        message="User registered successfully",
        data={"user_id": user.id, "access_token": access_token, "refresh_token": refresh_token, "token_type": "bearer"}
    )

@api_router.post("/auth/login")
async def login(credentials: UserLogin):
    user = await db.users.find_one({"email": credentials.email}, {"_id": 0})
    if not user or not verify_password(credentials.password, user["hashed_password"]):
        raise HTTPException(status_code=401, detail="Invalid email or password")
    if not user.get("is_active"):
        raise HTTPException(status_code=403, detail="Account is inactive")
    if user.get("is_banned"):
        raise HTTPException(status_code=403, detail="Account is banned")
    
    await db.users.update_one({"id": user["id"]}, {"$set": {"last_login": datetime.now(timezone.utc).isoformat()}})
    
    access_token = create_access_token(data={"sub": user["id"]})
    refresh_token = create_refresh_token(data={"sub": user["id"]})
    
    return {
        "access_token": access_token,
        "refresh_token": refresh_token,
        "token_type": "bearer",
        "user": {"id": user["id"], "email": user["email"], "full_name": user.get("full_name"), "profile_type": user.get("profile_type"), "tier": user.get("subscription", {}).get("tier", "free"), "is_moderator": user.get("is_moderator", False)}
    }

@api_router.get("/auth/me")
async def get_me(current_user: dict = Depends(get_current_user)):
    user_data = current_user.copy()
    user_data.pop("hashed_password", None)
    user_data.pop("id_number_encrypted", None)
    return user_data

@api_router.put("/auth/profile")
async def update_profile(update_data: UserUpdate, current_user: dict = Depends(get_current_user)):
    update_dict = update_data.model_dump(exclude_unset=True)
    if update_dict:
        update_dict["updated_at"] = datetime.now(timezone.utc).isoformat()
        await db.users.update_one({"id": current_user["id"]}, {"$set": update_dict})
    return SuccessResponse(message="Profile updated successfully")

@api_router.post("/listings", response_model=SuccessResponse, status_code=status.HTTP_201_CREATED)
async def create_listing(listing_data: ListingCreate, current_user: dict = Depends(get_current_user)):
    active_count = await db.listings.count_documents({"owner_id": current_user["id"], "status": {"$in": ["active", "draft", "pending_review"]}})
    if not check_listing_limit(current_user, active_count):
        raise HTTPException(status_code=403, detail="Listing limit reached")
    if listing_data.age_restricted and not current_user.get("age_verified"):
        raise HTTPException(status_code=403, detail="Age verification required")
    
    listing = Listing(owner_id=current_user["id"], **listing_data.model_dump(), status=ListingStatus.PENDING_REVIEW)
    listing.expires_at = datetime.now(timezone.utc) + timedelta(days=90)
    
    listing_dict = listing.model_dump()
    listing_dict['created_at'] = listing_dict['created_at'].isoformat()
    listing_dict['updated_at'] = listing_dict['updated_at'].isoformat()
    listing_dict['expires_at'] = listing_dict['expires_at'].isoformat()
    
    await db.listings.insert_one(listing_dict)
    
    tier = current_user.get("subscription", {}).get("tier", "free")
    if tier == "free" or active_count >= {"free": 2, "starter": 10, "standard": 30, "enterprise": 400}.get(tier, 2):
        updated_credits = deduct_listing_credit(current_user.get("credits", {}))
        await db.users.update_one({"id": current_user["id"]}, {"$set": {"credits": updated_credits}})
    
    return SuccessResponse(message="Listing created - pending review", data={"listing_id": listing.id, "status": "pending_review"})

@api_router.get("/listings")
async def get_listings(category: Optional[str] = None, listing_type: Optional[ListingType] = None, min_price: Optional[float] = None, max_price: Optional[float] = None, town: Optional[str] = None, search: Optional[str] = None, page: int = Query(1, ge=1), limit: int = Query(20, ge=1, le=100)):
    query = {"status": "active"}  # ONLY ACTIVE LISTINGS
    if category: query["category"] = category
    if listing_type: query["listing_type"] = listing_type
    if min_price is not None or max_price is not None:
        query["price"] = {}
        if min_price is not None: query["price"]["$gte"] = min_price
        if max_price is not None: query["price"]["$lte"] = max_price
    if town: query["location.town"] = {"$regex": town, "$options": "i"}
    if search: query["$or"] = [{"title": {"$regex": search, "$options": "i"}}, {"description": {"$regex": search, "$options": "i"}}]
    
    total = await db.listings.count_documents(query)
    skip = (page - 1) * limit
    cursor = db.listings.find(query, {"_id": 0}).sort("boost_score", -1).skip(skip).limit(limit)
    listings = await cursor.to_list(length=limit)
    return {"total": total, "page": page, "limit": limit, "listings": listings}

@api_router.get("/listings/{listing_id}")
async def get_listing_by_id(listing_id: str):
    """Get a single listing by ID"""
    listing = await db.listings.find_one({"id": listing_id}, {"_id": 0})
    if not listing:
        raise HTTPException(status_code=404, detail="Listing not found")
    # Increment view count
    await db.listings.update_one({"id": listing_id}, {"$inc": {"view_count": 1}})
    return listing

@api_router.put("/listings/{listing_id}")
async def update_listing(listing_id: str, listing_data: ListingUpdate, current_user: dict = Depends(get_current_user)):
    """Update a listing (owner only)"""
    listing = await db.listings.find_one({"id": listing_id}, {"_id": 0})
    if not listing:
        raise HTTPException(status_code=404, detail="Listing not found")
    if listing["owner_id"] != current_user["id"]:
        raise HTTPException(status_code=403, detail="Not authorized to edit this listing")
    
    update_dict = listing_data.model_dump(exclude_unset=True)
    if update_dict:
        update_dict["updated_at"] = datetime.now(timezone.utc).isoformat()
        # If listing was active and content changed, set back to pending review
        if listing["status"] == "active" and ("title" in update_dict or "description" in update_dict):
            update_dict["status"] = "pending_review"
        await db.listings.update_one({"id": listing_id}, {"$set": update_dict})
    
    return SuccessResponse(message="Listing updated successfully")

@api_router.delete("/listings/{listing_id}")
async def delete_listing(listing_id: str, current_user: dict = Depends(get_current_user)):
    """Delete a listing (owner only)"""
    listing = await db.listings.find_one({"id": listing_id}, {"_id": 0})
    if not listing:
        raise HTTPException(status_code=404, detail="Listing not found")
    if listing["owner_id"] != current_user["id"] and not current_user.get("is_moderator"):
        raise HTTPException(status_code=403, detail="Not authorized to delete this listing")
    
    await db.listings.delete_one({"id": listing_id})
    return SuccessResponse(message="Listing deleted successfully")

@api_router.get("/listings/my/all")
async def get_my_listings(status_filter: Optional[ListingStatus] = None, current_user: dict = Depends(get_current_user)):
    query = {"owner_id": current_user["id"]}
    if status_filter: query["status"] = status_filter
    cursor = db.listings.find(query, {"_id": 0}).sort("created_at", -1)
    listings = await cursor.to_list(length=1000)
    return {"listings": listings}

@api_router.post("/moderation/approve-listing/{listing_id}")
async def approve_listing(listing_id: str, current_user: dict = Depends(get_current_user)):
    if not current_user.get("is_moderator") and not current_user.get("is_admin"):
        raise HTTPException(status_code=403, detail="Moderator access required")
    listing = await db.listings.find_one({"id": listing_id}, {"_id": 0})
    if not listing:
        raise HTTPException(status_code=404, detail="Listing not found")
    await db.listings.update_one({"id": listing_id}, {"$set": {"status": "active", "moderated_by": current_user["id"], "moderated_at": datetime.now(timezone.utc).isoformat(), "updated_at": datetime.now(timezone.utc).isoformat()}})
    return SuccessResponse(message="Listing approved and is now public")

@api_router.post("/moderation/reject-listing/{listing_id}")
async def reject_listing(listing_id: str, reason: str = Query(..., min_length=3), current_user: dict = Depends(get_current_user)):
    if not current_user.get("is_moderator") and not current_user.get("is_admin"):
        raise HTTPException(status_code=403, detail="Moderator access required")
    listing = await db.listings.find_one({"id": listing_id}, {"_id": 0})
    if not listing:
        raise HTTPException(status_code=404, detail="Listing not found")
    await db.listings.update_one({"id": listing_id}, {"$set": {"status": "rejected", "rejection_reason": reason, "moderated_by": current_user["id"], "moderated_at": datetime.now(timezone.utc).isoformat(), "updated_at": datetime.now(timezone.utc).isoformat()}})
    return SuccessResponse(message="Listing rejected")

@api_router.post("/verification/business-document")
async def submit_business_verification(cipc_number: str, company_name: str, document_text: str, current_user: dict = Depends(get_current_user)):
    """Submit business document for verification"""
    verification_result = await verify_business_document_ai(cipc_number, company_name, document_text)
    
    await db.users.update_one({"id": current_user["id"]}, {"$set": {
        "business_info": {
            "company_name": company_name,
            "cipc_number": cipc_number,
            "registration_docs": [],
            "verification_status": "verified" if verification_result["verified"] else "pending"
        },
        "updated_at": datetime.now(timezone.utc).isoformat()
    }})
    
    doc = {
        "id": str(uuid.uuid4()),
        "user_id": current_user["id"],
        "verification_type": "business_cipc",
        "ai_confidence": verification_result["confidence"],
        "ai_flags": verification_result["flags"],
        "extracted_data": verification_result["extracted_data"],
        "status": "verified" if verification_result["verified"] else "pending",
        "submitted_at": datetime.now(timezone.utc).isoformat()
    }
    await db.verification_documents.insert_one(doc)
    
    return {
        "success": True,
        "verified": verification_result["verified"],
        "confidence": verification_result["confidence"],
        "message": "Business verification successful" if verification_result["verified"] else "Verification pending manual review",
        "flags": verification_result["flags"]
    }

@api_router.put("/auth/profile/avatar")
async def update_profile_avatar(avatar_url: str, current_user: dict = Depends(get_current_user)):
    """Update user's avatar URL"""
    await db.users.update_one({"id": current_user["id"]}, {"$set": {"avatar_url": avatar_url, "updated_at": datetime.now(timezone.utc).isoformat()}})
    return SuccessResponse(message="Avatar updated successfully")

@api_router.get("/moderation/queue")
async def get_moderation_queue(current_user: dict = Depends(get_current_user)):
    if not current_user.get("is_moderator"):
        raise HTTPException(status_code=403, detail="Moderator access required")
    pending_listings = await db.listings.find({"status": "pending_review"}, {"_id": 0}).limit(50).to_list(length=50)
    return {"pending_listings": pending_listings}

@api_router.post("/verification/id-document")
async def submit_id_verification(id_number: str, document_text: str, selfie_data: Optional[str] = None, current_user: dict = Depends(get_current_user)):
    verification_result = await verify_id_document_ai(id_number, document_text, selfie_data)
    encrypted_id = base64.b64encode(id_number.encode()).decode()
    await db.users.update_one({"id": current_user["id"]}, {"$set": {"id_number_encrypted": encrypted_id, "age_verified": verification_result["age_verified"], "age_verified_date": datetime.now(timezone.utc).isoformat() if verification_result["age_verified"] else None, "verification_status": "verified" if verification_result["verified"] else "pending", "date_of_birth": verification_result["extracted_data"].get("birth_date")}})
    doc = {"id": str(uuid.uuid4()), "user_id": current_user["id"], "verification_type": "individual_id", "ai_confidence": verification_result["confidence"], "ai_flags": verification_result["flags"], "extracted_data": verification_result["extracted_data"], "status": "verified" if verification_result["verified"] else "pending", "submitted_at": datetime.now(timezone.utc).isoformat()}
    await db.verification_documents.insert_one(doc)
    return {"success": True, "verified": verification_result["verified"], "age_verified": verification_result["age_verified"], "confidence": verification_result["confidence"], "message": "Verification successful" if verification_result["verified"] else "Verification pending manual review", "flags": verification_result["flags"]}

@api_router.post("/safety-alerts", response_model=SuccessResponse, status_code=status.HTTP_201_CREATED)
async def create_safety_alert(alert_data: SafetyAlertCreate, current_user: dict = Depends(get_current_user)):
    alert = SafetyAlert(reporter_id=current_user["id"], **alert_data.model_dump())
    alert_dict = alert.model_dump()
    alert_dict['created_at'] = alert_dict['created_at'].isoformat()
    alert_dict['updated_at'] = alert_dict['updated_at'].isoformat()
    await db.safety_alerts.insert_one(alert_dict)
    return SuccessResponse(message="Safety alert created successfully", data={"alert_id": alert.id})

@api_router.get("/safety-alerts")
async def get_safety_alerts(alert_type: Optional[AlertType] = None, page: int = Query(1, ge=1), limit: int = Query(20, ge=1, le=100)):
    query = {"status": "active"}
    if alert_type: query["alert_type"] = alert_type
    total = await db.safety_alerts.count_documents(query)
    skip = (page - 1) * limit
    cursor = db.safety_alerts.find(query, {"_id": 0}).sort("created_at", -1).skip(skip).limit(limit)
    alerts = await cursor.to_list(length=limit)
    return {"total": total, "page": page, "limit": limit, "alerts": alerts}

@api_router.get("/categories")
async def get_categories():
    categories = [{"id": "vehicles", "name": "Vehicles", "icon": "🚗", "subcategories": [{"id": "cars", "name": "Cars"}], "listing_types": ["buy_sell"]}, {"id": "property", "name": "Property", "icon": "🏠", "subcategories": [{"id": "houses", "name": "Houses"}], "listing_types": ["buy_sell"]}, {"id": "electronics", "name": "Electronics", "icon": "📱", "subcategories": [{"id": "phones", "name": "Phones"}], "listing_types": ["buy_sell"]}]
    return {"categories": categories}

@api_router.get("/health")
async def health_check():
    return {"status": "healthy", "timestamp": datetime.now(timezone.utc).isoformat(), "version": "1.0.0"}

app.include_router(api_router)
app.add_middleware(CORSMiddleware, allow_credentials=True, allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','), allow_methods=["*"], allow_headers=["*"])

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()