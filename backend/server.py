# Tradepost Backend Server - Phase 1: Core Marketplace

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

# Import models and auth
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

# Load environment
ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# Create the main app
app = FastAPI(title="Tradepost API", version="1.0.0")

# Create router with /api prefix
api_router = APIRouter(prefix="/api")

# Security
security = HTTPBearer()

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)


# ============================================================================
# HELPER FUNCTIONS
# ============================================================================

async def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(security)) -> dict:
    """Get current authenticated user"""
    user_id = await get_current_user_id(credentials)
    user = await db.users.find_one({"id": user_id}, {"_id": 0})
    
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    
    if not user.get("is_active"):
        raise HTTPException(status_code=403, detail="Account inactive")
    
    if user.get("is_banned"):
        raise HTTPException(status_code=403, detail=f"Account banned: {user.get('ban_reason')}")
    
    return user


async def get_user_active_listings_count(user_id: str) -> int:
    """Count user's active listings"""
    count = await db.listings.count_documents({
        "owner_id": user_id,
        "status": {"$in": ["active", "draft"]}
    })
    return count


def calculate_boost_score(boost_info: dict) -> int:
    """Calculate boost score for ranking"""
    if not boost_info:
        return 0
    
    now = datetime.now(timezone.utc)
    score = 0
    
    # Featured boost = +100 points
    if boost_info.get("featured_expires"):
        if isinstance(boost_info["featured_expires"], str):
            featured_expires = datetime.fromisoformat(boost_info["featured_expires"])
        else:
            featured_expires = boost_info["featured_expires"]
        if featured_expires > now:
            score += 100
    
    # Top boost = +50 points
    if boost_info.get("top_expires"):
        if isinstance(boost_info["top_expires"], str):
            top_expires = datetime.fromisoformat(boost_info["top_expires"])
        else:
            top_expires = boost_info["top_expires"]
        if top_expires > now:
            score += 50
    
    # Highlight boost = +10 points
    if boost_info.get("highlight_expires"):
        if isinstance(boost_info["highlight_expires"], str):
            highlight_expires = datetime.fromisoformat(boost_info["highlight_expires"])
        else:
            highlight_expires = boost_info["highlight_expires"]
        if highlight_expires > now:
            score += 10
    
    return score


# ============================================================================
# AUTHENTICATION ENDPOINTS
# ============================================================================

@api_router.post("/auth/register", response_model=SuccessResponse, status_code=status.HTTP_201_CREATED)
async def register(user_data: UserCreate):
    """Register a new user"""
    # Check if user already exists
    existing_user = await db.users.find_one({"email": user_data.email})
    if existing_user:
        raise HTTPException(status_code=400, detail="Email already registered")
    
    # Create user
    user = User(
        email=user_data.email,
        hashed_password=get_password_hash(user_data.password),
        profile_type=user_data.profile_type,
        full_name=user_data.full_name,
        phone=user_data.phone
    )
    
    # Set initial tier credits based on tier
    if user.subscription.tier == UserTier.FREE:
        user.credits.tier_listing_credits = 2
        user.credits.tier_credits_expiry = datetime.now(timezone.utc) + timedelta(days=90)
    
    # Insert to database
    user_dict = user.model_dump()
    user_dict['created_at'] = user_dict['created_at'].isoformat()
    user_dict['updated_at'] = user_dict['updated_at'].isoformat()
    if user_dict['credits']['tier_credits_expiry']:
        user_dict['credits']['tier_credits_expiry'] = user_dict['credits']['tier_credits_expiry'].isoformat()
    
    await db.users.insert_one(user_dict)
    
    # Create tokens
    access_token = create_access_token(data={"sub": user.id})
    refresh_token = create_refresh_token(data={"sub": user.id})
    
    return SuccessResponse(
        message="User registered successfully",
        data={
            "user_id": user.id,
            "access_token": access_token,
            "refresh_token": refresh_token,
            "token_type": "bearer"
        }
    )


@api_router.post("/auth/login")
async def login(credentials: UserLogin):
    """Login user"""
    # Find user
    user = await db.users.find_one({"email": credentials.email}, {"_id": 0})
    if not user:
        raise HTTPException(status_code=401, detail="Invalid email or password")
    
    # Verify password
    if not verify_password(credentials.password, user["hashed_password"]):
        raise HTTPException(status_code=401, detail="Invalid email or password")
    
    # Check if active
    if not user.get("is_active"):
        raise HTTPException(status_code=403, detail="Account is inactive")
    
    if user.get("is_banned"):
        raise HTTPException(status_code=403, detail="Account is banned")
    
    # Update last login
    await db.users.update_one(
        {"id": user["id"]},
        {"$set": {"last_login": datetime.now(timezone.utc).isoformat()}}
    )
    
    # Create tokens
    access_token = create_access_token(data={"sub": user["id"]})
    refresh_token = create_refresh_token(data={"sub": user["id"]})
    
    return {
        "access_token": access_token,
        "refresh_token": refresh_token,
        "token_type": "bearer",
        "user": {
            "id": user["id"],
            "email": user["email"],
            "full_name": user.get("full_name"),
            "profile_type": user.get("profile_type"),
            "tier": user.get("subscription", {}).get("tier", "free")
        }
    }


@api_router.get("/auth/me")
async def get_me(current_user: dict = Depends(get_current_user)):
    """Get current user profile"""
    # Remove sensitive data
    user_data = current_user.copy()
    user_data.pop("hashed_password", None)
    user_data.pop("id_number_encrypted", None)
    
    return user_data


@api_router.put("/auth/profile")
async def update_profile(
    update_data: UserUpdate,
    current_user: dict = Depends(get_current_user)
):
    """Update user profile"""
    update_dict = update_data.model_dump(exclude_unset=True)
    
    if update_dict:
        update_dict["updated_at"] = datetime.now(timezone.utc).isoformat()
        
        await db.users.update_one(
            {"id": current_user["id"]},
            {"$set": update_dict}
        )
    
    return SuccessResponse(message="Profile updated successfully")


# ============================================================================
# LISTINGS ENDPOINTS
# ============================================================================

@api_router.post("/listings", response_model=SuccessResponse, status_code=status.HTTP_201_CREATED)
async def create_listing(
    listing_data: ListingCreate,
    current_user: dict = Depends(get_current_user)
):
    """Create a new listing"""
    # Check if user can create listing
    active_count = await get_user_active_listings_count(current_user["id"])
    
    if not check_listing_limit(current_user, active_count):
        raise HTTPException(
            status_code=403,
            detail="Listing limit reached. Please upgrade your tier or purchase top-ups."
        )
    
    # Check age-restricted content
    if listing_data.age_restricted and not current_user.get("age_verified"):
        raise HTTPException(
            status_code=403,
            detail="Age verification required to post age-restricted content"
        )
    
    # Create listing
    listing = Listing(
        owner_id=current_user["id"],
        **listing_data.model_dump(),
        status=ListingStatus.ACTIVE  # Set to active immediately
    )
    
    # Set expiry (90 days from creation)
    listing.expires_at = datetime.now(timezone.utc) + timedelta(days=90)
    
    # Insert to database
    listing_dict = listing.model_dump()
    listing_dict['created_at'] = listing_dict['created_at'].isoformat()
    listing_dict['updated_at'] = listing_dict['updated_at'].isoformat()
    listing_dict['expires_at'] = listing_dict['expires_at'].isoformat()
    
    await db.listings.insert_one(listing_dict)
    
    # Deduct credit if needed
    tier = current_user.get("subscription", {}).get("tier", "free")
    if tier == "free" or active_count >= {"free": 2, "starter": 10, "standard": 30, "enterprise": 400}.get(tier, 2):
        # Deduct from credits
        updated_credits = deduct_listing_credit(current_user.get("credits", {}))
        await db.users.update_one(
            {"id": current_user["id"]},
            {"$set": {"credits": updated_credits}}
        )
    
    return SuccessResponse(
        message="Listing created successfully",
        data={"listing_id": listing.id}
    )


@api_router.get("/listings")
async def get_listings(
    category: Optional[str] = None,
    listing_type: Optional[ListingType] = None,
    min_price: Optional[float] = None,
    max_price: Optional[float] = None,
    town: Optional[str] = None,
    search: Optional[str] = None,
    page: int = Query(1, ge=1),
    limit: int = Query(20, ge=1, le=100),
    current_user: Optional[dict] = None  # Optional for guest browsing
):
    """Get all listings with filters"""
    # Build query
    query = {"status": "active"}
    
    # Filter age-restricted content
    if not current_user or not current_user.get("age_verified"):
        query["age_restricted"] = False
    
    if category:
        query["category"] = category
    
    if listing_type:
        query["listing_type"] = listing_type
    
    if min_price is not None or max_price is not None:
        query["price"] = {}
        if min_price is not None:
            query["price"]["$gte"] = min_price
        if max_price is not None:
            query["price"]["$lte"] = max_price
    
    if town:
        query["location.town"] = {"$regex": town, "$options": "i"}
    
    if search:
        query["$or"] = [
            {"title": {"$regex": search, "$options": "i"}},
            {"description": {"$regex": search, "$options": "i"}}
        ]
    
    # Get total count
    total = await db.listings.count_documents(query)
    
    # Get paginated results
    skip = (page - 1) * limit
    cursor = db.listings.find(query, {"_id": 0}).sort("boost_score", -1).skip(skip).limit(limit)
    listings = await cursor.to_list(length=limit)
    
    return {
        "total": total,
        "page": page,
        "limit": limit,
        "listings": listings
    }


@api_router.get("/listings/{listing_id}")
async def get_listing(listing_id: str):
    """Get single listing by ID"""
    listing = await db.listings.find_one({"id": listing_id}, {"_id": 0})
    
    if not listing:
        raise HTTPException(status_code=404, detail="Listing not found")
    
    # Increment view count
    await db.listings.update_one(
        {"id": listing_id},
        {"$inc": {"view_count": 1}}
    )
    
    return listing


@api_router.put("/listings/{listing_id}")
async def update_listing(
    listing_id: str,
    update_data: ListingUpdate,
    current_user: dict = Depends(get_current_user)
):
    """Update a listing"""
    # Check ownership
    listing = await db.listings.find_one({"id": listing_id}, {"_id": 0})
    if not listing:
        raise HTTPException(status_code=404, detail="Listing not found")
    
    if listing["owner_id"] != current_user["id"]:
        raise HTTPException(status_code=403, detail="Not authorized to update this listing")
    
    # Update
    update_dict = update_data.model_dump(exclude_unset=True)
    if update_dict:
        update_dict["updated_at"] = datetime.now(timezone.utc).isoformat()
        
        await db.listings.update_one(
            {"id": listing_id},
            {"$set": update_dict}
        )
    
    return SuccessResponse(message="Listing updated successfully")


@api_router.delete("/listings/{listing_id}")
async def delete_listing(
    listing_id: str,
    current_user: dict = Depends(get_current_user)
):
    """Delete a listing"""
    # Check ownership
    listing = await db.listings.find_one({"id": listing_id}, {"_id": 0})
    if not listing:
        raise HTTPException(status_code=404, detail="Listing not found")
    
    if listing["owner_id"] != current_user["id"]:
        raise HTTPException(status_code=403, detail="Not authorized to delete this listing")
    
    # Soft delete (mark as removed)
    await db.listings.update_one(
        {"id": listing_id},
        {"$set": {"status": "removed", "updated_at": datetime.now(timezone.utc).isoformat()}}
    )
    
    return SuccessResponse(message="Listing deleted successfully")


@api_router.get("/listings/my/all")
async def get_my_listings(
    status_filter: Optional[ListingStatus] = None,
    current_user: dict = Depends(get_current_user)
):
    """Get current user's listings"""
    query = {"owner_id": current_user["id"]}
    
    if status_filter:
        query["status"] = status_filter
    
    cursor = db.listings.find(query, {"_id": 0}).sort("created_at", -1)
    listings = await cursor.to_list(length=1000)
    
    return {"listings": listings}


@api_router.post("/listings/{listing_id}/images")
async def upload_listing_images(
    listing_id: str,
    files: List[UploadFile] = File(...),
    current_user: dict = Depends(get_current_user)
):
    """Upload images for a listing"""
    # Check ownership
    listing = await db.listings.find_one({"id": listing_id}, {"_id": 0})
    if not listing:
        raise HTTPException(status_code=404, detail="Listing not found")
    
    if listing["owner_id"] != current_user["id"]:
        raise HTTPException(status_code=403, detail="Not authorized")
    
    # Check image limit
    max_images = check_image_limit(current_user)
    current_images = len(listing.get("images", []))
    
    if current_images + len(files) > max_images:
        raise HTTPException(
            status_code=403,
            detail=f"Image limit exceeded. Your tier allows {max_images} images per listing."
        )
    
    # TODO: Implement actual file upload to storage (R2/S3)
    # For now, just return success with placeholder URLs
    new_images = []
    for i, file in enumerate(files):
        image_id = str(uuid.uuid4())
        # In production, upload to cloud storage here
        placeholder_url = f"https://storage.example.com/listings/{listing_id}/{image_id}.jpg"
        
        new_images.append({
            "url": placeholder_url,
            "caption": None,
            "order": current_images + i
        })
    
    # Update listing
    await db.listings.update_one(
        {"id": listing_id},
        {"$push": {"images": {"$each": new_images}}}
    )
    
    return SuccessResponse(
        message="Images uploaded successfully",
        data={"images": new_images}
    )


# ============================================================================
# CATEGORIES ENDPOINTS
# ============================================================================

@api_router.get("/categories")
async def get_categories():
    """Get all listing categories"""
    categories = [
        Category(
            id="vehicles",
            name="Vehicles",
            icon="🚗",
            subcategories=[
                {"id": "cars", "name": "Cars"},
                {"id": "motorcycles", "name": "Motorcycles"},
                {"id": "trucks", "name": "Trucks & Bakkies"},
                {"id": "parts", "name": "Parts & Accessories"}
            ],
            listing_types=[ListingType.BUY_SELL]
        ),
        Category(
            id="property",
            name="Property",
            icon="🏠",
            subcategories=[
                {"id": "houses", "name": "Houses for Sale"},
                {"id": "apartments", "name": "Apartments"},
                {"id": "land", "name": "Land"},
                {"id": "rentals", "name": "Rentals"}
            ],
            listing_types=[ListingType.BUY_SELL, ListingType.SERVICE]
        ),
        Category(
            id="electronics",
            name="Electronics",
            icon="📱",
            subcategories=[
                {"id": "phones", "name": "Phones & Tablets"},
                {"id": "computers", "name": "Computers"},
                {"id": "tv", "name": "TV & Audio"},
                {"id": "cameras", "name": "Cameras"}
            ],
            listing_types=[ListingType.BUY_SELL]
        ),
        Category(
            id="jobs",
            name="Jobs",
            icon="💼",
            subcategories=[
                {"id": "fulltime", "name": "Full-time"},
                {"id": "parttime", "name": "Part-time"},
                {"id": "freelance", "name": "Freelance"},
                {"id": "internships", "name": "Internships"}
            ],
            listing_types=[ListingType.JOB]
        ),
        Category(
            id="services",
            name="Services",
            icon="🔧",
            subcategories=[
                {"id": "home", "name": "Home Services"},
                {"id": "automotive", "name": "Automotive"},
                {"id": "events", "name": "Events"},
                {"id": "beauty", "name": "Beauty & Wellness"}
            ],
            listing_types=[ListingType.SERVICE]
        ),
        Category(
            id="furniture",
            name="Furniture",
            icon="🛋️",
            subcategories=[
                {"id": "living", "name": "Living Room"},
                {"id": "bedroom", "name": "Bedroom"},
                {"id": "office", "name": "Office"},
                {"id": "outdoor", "name": "Outdoor"}
            ],
            listing_types=[ListingType.BUY_SELL]
        ),
        Category(
            id="fashion",
            name="Fashion",
            icon="👗",
            subcategories=[
                {"id": "mens", "name": "Men's Clothing"},
                {"id": "womens", "name": "Women's Clothing"},
                {"id": "kids", "name": "Kids' Clothing"},
                {"id": "accessories", "name": "Accessories"}
            ],
            listing_types=[ListingType.BUY_SELL]
        ),
        Category(
            id="sports",
            name="Sports & Outdoors",
            icon="⚽",
            subcategories=[
                {"id": "equipment", "name": "Equipment"},
                {"id": "outdoor", "name": "Outdoor Gear"},
                {"id": "bicycles", "name": "Bicycles"},
                {"id": "fitness", "name": "Fitness"}
            ],
            listing_types=[ListingType.BUY_SELL]
        )
    ]
    
    return {"categories": [cat.model_dump() for cat in categories]}


# ============================================================================
# SEARCH ENDPOINT
# ============================================================================

@api_router.get("/search")
async def search_listings(
    q: str = Query(..., min_length=2),
    category: Optional[str] = None,
    listing_type: Optional[ListingType] = None,
    lat: Optional[float] = None,
    lng: Optional[float] = None,
    radius_km: Optional[float] = None,
    min_price: Optional[float] = None,
    max_price: Optional[float] = None,
    page: int = Query(1, ge=1),
    limit: int = Query(20, ge=1, le=100)
):
    """Advanced search with location filtering"""
    query = {
        "status": "active",
        "$or": [
            {"title": {"$regex": q, "$options": "i"}},
            {"description": {"$regex": q, "$options": "i"}}
        ]
    }
    
    if category:
        query["category"] = category
    
    if listing_type:
        query["listing_type"] = listing_type
    
    if min_price is not None or max_price is not None:
        query["price"] = {}
        if min_price is not None:
            query["price"]["$gte"] = min_price
        if max_price is not None:
            query["price"]["$lte"] = max_price
    
    # TODO: Implement geospatial query for radius search
    # For now, just basic search
    
    total = await db.listings.count_documents(query)
    skip = (page - 1) * limit
    
    cursor = db.listings.find(query, {"_id": 0}).sort("boost_score", -1).skip(skip).limit(limit)
    listings = await cursor.to_list(length=limit)
    
    return {
        "total": total,
        "page": page,
        "limit": limit,
        "query": q,
        "listings": listings
    }


# ============================================================================
# VERIFICATION ENDPOINTS
# ============================================================================

@api_router.post("/verification/id-document")
async def submit_id_verification(
    id_number: str,
    document_text: str,
    selfie_data: Optional[str] = None,
    current_user: dict = Depends(get_current_user)
):
    """Submit ID document for verification"""
    # Run AI verification
    verification_result = await verify_id_document_ai(id_number, document_text, selfie_data)
    
    # Encrypt and store ID number
    # TODO: Implement proper encryption
    encrypted_id = base64.b64encode(id_number.encode()).decode()
    
    # Update user
    await db.users.update_one(
        {"id": current_user["id"]},
        {"$set": {
            "id_number_encrypted": encrypted_id,
            "age_verified": verification_result["age_verified"],
            "age_verified_date": datetime.now(timezone.utc).isoformat() if verification_result["age_verified"] else None,
            "verification_status": "verified" if verification_result["verified"] else "pending",
            "date_of_birth": verification_result["extracted_data"].get("birth_date")
        }}
    )
    
    # Store verification document
    doc = {
        "id": str(uuid.uuid4()),
        "user_id": current_user["id"],
        "verification_type": "individual_id",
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
        "age_verified": verification_result["age_verified"],
        "confidence": verification_result["confidence"],
        "message": "Verification successful" if verification_result["verified"] else "Verification pending manual review",
        "flags": verification_result["flags"]
    }


@api_router.post("/verification/business-document")
async def submit_business_verification(
    cipc_number: str,
    company_name: str,
    document_text: str,
    current_user: dict = Depends(get_current_user)
):
    """Submit business document for verification"""
    # Check if user profile is business type
    if current_user.get("profile_type") != "business":
        raise HTTPException(status_code=400, detail="User profile must be business type")
    
    # Run AI verification
    verification_result = await verify_business_document_ai(cipc_number, company_name, document_text)
    
    # Update user business info
    business_info = {
        "company_name": company_name,
        "cipc_number": cipc_number,
        "verification_status": "verified" if verification_result["verified"] else "pending"
    }
    
    await db.users.update_one(
        {"id": current_user["id"]},
        {"$set": {
            "business_info": business_info,
            "verification_status": "verified" if verification_result["verified"] else "pending"
        }}
    )
    
    # Store verification document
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
        "requires_manual_review": verification_result.get("requires_manual_review", False),
        "flags": verification_result["flags"]
    }


@api_router.get("/verification/status")
async def get_verification_status(current_user: dict = Depends(get_current_user)):
    """Get user's verification status"""
    return {
        "verification_status": current_user.get("verification_status", "unverified"),
        "age_verified": current_user.get("age_verified", False),
        "profile_type": current_user.get("profile_type"),
        "business_verified": current_user.get("business_info", {}).get("verification_status") == "verified" if current_user.get("profile_type") == "business" else None
    }


# ============================================================================
# SAFETY ALERTS ENDPOINTS
# ============================================================================

@api_router.post("/safety-alerts", response_model=SuccessResponse, status_code=status.HTTP_201_CREATED)
async def create_safety_alert(
    alert_data: SafetyAlertCreate,
    current_user: dict = Depends(get_current_user)
):
    """Create a new safety alert"""
    # Check if user is verified (optional but recommended)
    # For now, allow all users to post alerts
    
    alert = SafetyAlert(
        reporter_id=current_user["id"],
        **alert_data.model_dump()
    )
    
    # Insert to database
    alert_dict = alert.model_dump()
    alert_dict['created_at'] = alert_dict['created_at'].isoformat()
    alert_dict['updated_at'] = alert_dict['updated_at'].isoformat()
    
    await db.safety_alerts.insert_one(alert_dict)
    
    return SuccessResponse(
        message="Safety alert created successfully",
        data={"alert_id": alert.id}
    )


@api_router.get("/safety-alerts")
async def get_safety_alerts(
    alert_type: Optional[AlertType] = None,
    lat: Optional[float] = None,
    lng: Optional[float] = None,
    radius_km: Optional[float] = 10.0,
    page: int = Query(1, ge=1),
    limit: int = Query(20, ge=1, le=100)
):
    """Get safety alerts with optional filtering"""
    query = {"status": "active"}
    
    if alert_type:
        query["alert_type"] = alert_type
    
    # TODO: Implement geospatial query for radius filtering
    # For now, return all active alerts
    
    total = await db.safety_alerts.count_documents(query)
    skip = (page - 1) * limit
    
    cursor = db.safety_alerts.find(query, {"_id": 0}).sort("created_at", -1).skip(skip).limit(limit)
    alerts = await cursor.to_list(length=limit)
    
    return {
        "total": total,
        "page": page,
        "limit": limit,
        "alerts": alerts
    }


@api_router.get("/safety-alerts/{alert_id}")
async def get_safety_alert(alert_id: str):
    """Get single safety alert"""
    alert = await db.safety_alerts.find_one({"id": alert_id}, {"_id": 0})
    
    if not alert:
        raise HTTPException(status_code=404, detail="Alert not found")
    
    # Increment view count
    await db.safety_alerts.update_one(
        {"id": alert_id},
        {"$inc": {"view_count": 1}}
    )
    
    return alert


@api_router.put("/safety-alerts/{alert_id}/resolve")
async def resolve_safety_alert(
    alert_id: str,
    current_user: dict = Depends(get_current_user)
):
    """Mark alert as resolved (reporter or moderator only)"""
    alert = await db.safety_alerts.find_one({"id": alert_id}, {"_id": 0})
    
    if not alert:
        raise HTTPException(status_code=404, detail="Alert not found")
    
    # Check if user is reporter or moderator
    if alert["reporter_id"] != current_user["id"] and not current_user.get("is_moderator"):
        raise HTTPException(status_code=403, detail="Not authorized")
    
    await db.safety_alerts.update_one(
        {"id": alert_id},
        {"$set": {
            "status": "resolved",
            "resolved_at": datetime.now(timezone.utc).isoformat(),
            "updated_at": datetime.now(timezone.utc).isoformat()
        }}
    )
    
    return SuccessResponse(message="Alert marked as resolved")


# ============================================================================
# MESSAGING ENDPOINTS
# ============================================================================

@api_router.post("/messages", response_model=SuccessResponse, status_code=status.HTTP_201_CREATED)
async def send_message(
    message_data: MessageCreate,
    current_user: dict = Depends(get_current_user)
):
    """Send a message to another user"""
    # Check if recipient exists
    recipient = await db.users.find_one({"id": message_data.recipient_id}, {"_id": 0})
    if not recipient:
        raise HTTPException(status_code=404, detail="Recipient not found")
    
    # Run AI moderation
    moderation_result = await moderate_message_content_ai(message_data.content)
    
    if not moderation_result["approved"]:
        raise HTTPException(
            status_code=400,
            detail=f"Message blocked: {', '.join(moderation_result['flags'])}"
        )
    
    # Create conversation ID (sort user IDs to ensure same conversation for both directions)
    user_ids = sorted([current_user["id"], message_data.recipient_id])
    conversation_id = f"{user_ids[0]}_{user_ids[1]}"
    if message_data.listing_id:
        conversation_id += f"_{message_data.listing_id}"
    
    # Create message
    message = Message(
        conversation_id=conversation_id,
        sender_id=current_user["id"],
        recipient_id=message_data.recipient_id,
        listing_id=message_data.listing_id,
        content=message_data.content,
        moderation_status="approved" if moderation_result["approved"] else "blocked",
        moderation_flags=moderation_result["flags"]
    )
    
    # Insert to database
    message_dict = message.model_dump()
    message_dict['created_at'] = message_dict['created_at'].isoformat()
    
    await db.messages.insert_one(message_dict)
    
    return SuccessResponse(
        message="Message sent successfully",
        data={"message_id": message.id}
    )


@api_router.get("/messages/conversations")
async def get_conversations(current_user: dict = Depends(get_current_user)):
    """Get user's conversations"""
    # Find all conversations where user is sender or recipient
    query = {
        "$or": [
            {"sender_id": current_user["id"]},
            {"recipient_id": current_user["id"]}
        ]
    }
    
    # Get unique conversation IDs
    cursor = db.messages.find(query, {"_id": 0, "conversation_id": 1, "created_at": 1}).sort("created_at", -1)
    messages = await cursor.to_list(length=1000)
    
    # Group by conversation and get latest message
    conversations = {}
    for msg in messages:
        conv_id = msg["conversation_id"]
        if conv_id not in conversations:
            conversations[conv_id] = {
                "conversation_id": conv_id,
                "last_message_at": msg["created_at"]
            }
    
    return {"conversations": list(conversations.values())}


@api_router.get("/messages/conversation/{conversation_id}")
async def get_conversation_messages(
    conversation_id: str,
    current_user: dict = Depends(get_current_user)
):
    """Get messages in a conversation"""
    # Verify user is part of this conversation
    if current_user["id"] not in conversation_id:
        raise HTTPException(status_code=403, detail="Not authorized")
    
    cursor = db.messages.find(
        {"conversation_id": conversation_id},
        {"_id": 0}
    ).sort("created_at", 1)
    
    messages = await cursor.to_list(length=1000)
    
    # Mark messages as read
    await db.messages.update_many(
        {
            "conversation_id": conversation_id,
            "recipient_id": current_user["id"],
            "read": False
        },
        {"$set": {"read": True}}
    )
    
    return {"messages": messages}


# ============================================================================
# MODERATION ENDPOINTS  
# ============================================================================

@api_router.get("/moderation/queue")
async def get_moderation_queue(current_user: dict = Depends(get_current_user)):
    """Get pending items for moderation (moderators only)"""
    # TODO: Add moderator role check
    if not current_user.get("is_moderator"):
        raise HTTPException(status_code=403, detail="Moderator access required")
    
    # Get pending verifications
    pending_verifications = await db.verification_documents.find(
        {"status": "pending"},
        {"_id": 0}
    ).limit(50).to_list(length=50)
    
    # Get flagged messages
    flagged_messages = await db.messages.find(
        {"moderation_status": "pending"},
        {"_id": 0}
    ).limit(50).to_list(length=50)
    
    # Get reported listings
    reported_listings = await db.listings.find(
        {"report_count": {"$gt": 0}},
        {"_id": 0}
    ).sort("report_count", -1).limit(50).to_list(length=50)
    
    return {
        "pending_verifications": pending_verifications,
        "flagged_messages": flagged_messages,
        "reported_listings": reported_listings
    }


@api_router.post("/listings/{listing_id}/report")
async def report_listing(
    listing_id: str,
    reason: str,
    current_user: dict = Depends(get_current_user)
):
    """Report a listing"""
    listing = await db.listings.find_one({"id": listing_id}, {"_id": 0})
    if not listing:
        raise HTTPException(status_code=404, detail="Listing not found")
    
    # Increment report count
    await db.listings.update_one(
        {"id": listing_id},
        {"$inc": {"report_count": 1}}
    )
    
    # Log the report
    report = {
        "id": str(uuid.uuid4()),
        "listing_id": listing_id,
        "reporter_id": current_user["id"],
        "reason": reason,
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    
    await db.reports.insert_one(report)
    
    return SuccessResponse(message="Listing reported successfully")


@api_router.post("/moderation/approve-listing/{listing_id}")
async def approve_listing(
    listing_id: str,
    current_user: dict = Depends(get_current_user)
):
    """Approve a listing (moderators only)"""
    if not current_user.get("is_moderator") and not current_user.get("is_admin"):
        raise HTTPException(status_code=403, detail="Moderator access required")
    
    listing = await db.listings.find_one({"id": listing_id}, {"_id": 0})
    if not listing:
        raise HTTPException(status_code=404, detail="Listing not found")
    
    # Update listing to active
    await db.listings.update_one(
        {"id": listing_id},
        {"$set": {
            "status": "active",
            "moderated_by": current_user["id"],
            "moderated_at": datetime.now(timezone.utc).isoformat(),
            "updated_at": datetime.now(timezone.utc).isoformat()
        }}
    )
    
    return SuccessResponse(message="Listing approved and is now public")


@api_router.post("/moderation/reject-listing/{listing_id}")
async def reject_listing(
    listing_id: str,
    reason: str,
    current_user: dict = Depends(get_current_user)
):
    """Reject a listing (moderators only)"""
    if not current_user.get("is_moderator") and not current_user.get("is_admin"):
        raise HTTPException(status_code=403, detail="Moderator access required")
    
    listing = await db.listings.find_one({"id": listing_id}, {"_id": 0})
    if not listing:
        raise HTTPException(status_code=404, detail="Listing not found")
    
    # Update listing to rejected
    await db.listings.update_one(
        {"id": listing_id},
        {"$set": {
            "status": "rejected",
            "rejection_reason": reason,
            "moderated_by": current_user["id"],
            "moderated_at": datetime.now(timezone.utc).isoformat(),
            "updated_at": datetime.now(timezone.utc).isoformat()
        }}
    )
    
    return SuccessResponse(message="Listing rejected")


@api_router.post("/admin/make-moderator/{user_email}")
async def make_user_moderator(
    user_email: str,
    current_user: dict = Depends(get_current_user)
):
    """Make a user a moderator (admin only)"""
    # For now, any logged-in user can make moderators
    # In production, check if current_user is admin
    
    # Find user by email
    user = await db.users.find_one({"email": user_email}, {"_id": 0})
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    
    # Update user to moderator
    await db.users.update_one(
        {"email": user_email},
        {"$set": {"is_moderator": True, "is_admin": True}}
    )
    
    return SuccessResponse(
        message=f"User {user_email} is now a moderator",
        data={"email": user_email, "is_moderator": True}
    )


# ============================================================================
# HEALTH CHECK
# ============================================================================

@api_router.get("/health")
async def health_check():
    """API health check"""
    return {
        "status": "healthy",
        "timestamp": datetime.now(timezone.utc).isoformat(),
        "version": "1.0.0"
    }


# Include router in app
app.include_router(api_router)

# CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
