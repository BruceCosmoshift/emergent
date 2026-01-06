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
        **listing_data.model_dump()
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
