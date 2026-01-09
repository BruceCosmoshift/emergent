# Tradepost Backend - Database Models

from pydantic import BaseModel, Field, EmailStr, ConfigDict, field_validator
from typing import Optional, List, Literal
from datetime import datetime, timezone
from enum import Enum
import uuid


# Enums for consistent status values
class UserTier(str, Enum):
    FREE = "free"
    STARTER = "starter"
    STANDARD = "standard"
    ENTERPRISE = "enterprise"


class ProfileType(str, Enum):
    GUEST = "guest"
    INDIVIDUAL = "individual"
    BUSINESS = "business"


class VerificationStatus(str, Enum):
    UNVERIFIED = "unverified"
    PENDING = "pending"
    VERIFIED = "verified"
    REJECTED = "rejected"


class SubscriptionStatus(str, Enum):
    ACTIVE = "active"
    GRACE = "grace"
    CANCELLED = "cancelled"
    EXPIRED = "expired"


class ListingStatus(str, Enum):
    DRAFT = "draft"
    ACTIVE = "active"
    PENDING_REVIEW = "pending_review"
    PAUSED = "paused"
    SOLD = "sold"
    EXPIRED = "expired"
    REMOVED = "removed"
    REJECTED = "rejected"


class ListingType(str, Enum):
    BUY_SELL = "buy_sell"
    JOB = "job"
    SERVICE = "service"


class AlertType(str, Enum):
    FIRE = "fire"
    BREAKIN = "breakin"
    ACCIDENT = "accident"
    ROADCLOSURE = "roadclosure"


class TransactionType(str, Enum):
    SUBSCRIPTION = "subscription"
    BOOST_LISTING = "boost_listing"
    BOOST_BUSINESS = "boost_business"
    TOPUP = "topup"


class TransactionStatus(str, Enum):
    PENDING = "pending"
    SUCCESS = "success"
    FAILED = "failed"
    REFUNDED = "refunded"


# Helper function for generating UUIDs
def generate_uuid():
    return str(uuid.uuid4())


def utc_now():
    return datetime.now(timezone.utc)


# User Models
class CreditBank(BaseModel):
    """Credits available to user"""
    listing_credits: int = 0  # From top-ups
    tier_listing_credits: int = 0  # From subscription (expire in 3 months)
    tier_credits_expiry: Optional[datetime] = None
    
    highlight_boosts: int = 0
    top_boosts: int = 0
    featured_boosts: int = 0
    
    business_boost_standard: int = 0
    business_boost_premium: int = 0
    business_boost_enterprise: int = 0


class SubscriptionInfo(BaseModel):
    """Subscription details"""
    tier: UserTier = UserTier.FREE
    status: SubscriptionStatus = SubscriptionStatus.ACTIVE
    billing_date: Optional[datetime] = None
    next_billing_date: Optional[datetime] = None
    grace_period_ends: Optional[datetime] = None
    payment_gateway: Optional[str] = None  # payfast, paystack, paypal
    gateway_subscription_id: Optional[str] = None


class Location(BaseModel):
    """Geographic location"""
    address: Optional[str] = None
    town: Optional[str] = None
    province: Optional[str] = None
    country: str = "South Africa"
    lat: Optional[float] = None
    lng: Optional[float] = None


class BusinessInfo(BaseModel):
    """Business profile information"""
    company_name: Optional[str] = None
    cipc_number: Optional[str] = None
    registration_docs: List[str] = []  # URLs to uploaded docs
    verification_status: VerificationStatus = VerificationStatus.UNVERIFIED


class User(BaseModel):
    """Complete user model"""
    model_config = ConfigDict(extra="ignore")
    
    id: str = Field(default_factory=generate_uuid)
    email: EmailStr
    hashed_password: str
    
    # Profile
    profile_type: ProfileType = ProfileType.GUEST
    full_name: Optional[str] = None
    phone: Optional[str] = None
    location: Optional[Location] = None
    bio: Optional[str] = None
    avatar_url: Optional[str] = None
    
    # Verification
    email_verified: bool = False
    verification_status: VerificationStatus = VerificationStatus.UNVERIFIED
    date_of_birth: Optional[str] = None  # YYYY-MM-DD format
    id_number_encrypted: Optional[str] = None  # Encrypted ID number
    age_verified: bool = False
    age_verified_date: Optional[datetime] = None
    
    # Business info (if profile_type is BUSINESS)
    business_info: Optional[BusinessInfo] = None
    
    # Credits & Subscription
    credits: CreditBank = Field(default_factory=CreditBank)
    subscription: SubscriptionInfo = Field(default_factory=SubscriptionInfo)
    
    # Metadata
    is_active: bool = True
    is_banned: bool = False
    ban_reason: Optional[str] = None
    created_at: datetime = Field(default_factory=utc_now)
    updated_at: datetime = Field(default_factory=utc_now)
    last_login: Optional[datetime] = None


class UserCreate(BaseModel):
    """User registration"""
    email: EmailStr
    password: str
    profile_type: ProfileType
    full_name: Optional[str] = None
    phone: Optional[str] = None
    
    @field_validator('password')
    @classmethod
    def password_strength(cls, v):
        if len(v) < 8:
            raise ValueError('Password must be at least 8 characters')
        return v


class UserLogin(BaseModel):
    """User login"""
    email: EmailStr
    password: str


class UserUpdate(BaseModel):
    """Update user profile"""
    full_name: Optional[str] = None
    phone: Optional[str] = None
    location: Optional[Location] = None
    bio: Optional[str] = None
    avatar_url: Optional[str] = None


class UserResponse(BaseModel):
    """Public user data (no sensitive info)"""
    model_config = ConfigDict(extra="ignore")
    
    id: str
    email: EmailStr
    profile_type: ProfileType
    full_name: Optional[str] = None
    location: Optional[Location] = None
    bio: Optional[str] = None
    avatar_url: Optional[str] = None
    verification_status: VerificationStatus
    age_verified: bool
    subscription_tier: UserTier
    created_at: datetime


# Listing Models
class ListingImage(BaseModel):
    """Image for a listing"""
    url: str
    caption: Optional[str] = None
    order: int = 0


class BoostInfo(BaseModel):
    """Active boosts on a listing"""
    highlight_expires: Optional[datetime] = None
    top_expires: Optional[datetime] = None
    featured_expires: Optional[datetime] = None


class Listing(BaseModel):
    """Complete listing model"""
    model_config = ConfigDict(extra="ignore")
    
    id: str = Field(default_factory=generate_uuid)
    owner_id: str  # User ID
    
    # Basic info
    title: str
    description: str
    category: str
    subcategory: Optional[str] = None
    listing_type: ListingType
    
    # Pricing
    price: Optional[float] = None
    currency: str = "ZAR"
    negotiable: bool = False
    
    # Location
    location: Location
    
    # Media
    images: List[ListingImage] = []
    
    # Status
    status: ListingStatus = ListingStatus.DRAFT
    age_restricted: bool = False
    
    # Boosts
    boost_info: Optional[BoostInfo] = None
    boost_score: int = 0  # Calculated score for ranking
    
    # Stats
    view_count: int = 0
    favorite_count: int = 0
    report_count: int = 0
    
    # Timestamps
    created_at: datetime = Field(default_factory=utc_now)
    updated_at: datetime = Field(default_factory=utc_now)
    expires_at: Optional[datetime] = None  # Auto-expire after X days


class ListingCreate(BaseModel):
    """Create new listing"""
    title: str
    description: str
    category: str
    subcategory: Optional[str] = None
    listing_type: ListingType
    price: Optional[float] = None
    negotiable: bool = False
    location: Location
    age_restricted: bool = False
    
    @field_validator('title')
    @classmethod
    def title_length(cls, v):
        if len(v) < 5:
            raise ValueError('Title must be at least 5 characters')
        if len(v) > 100:
            raise ValueError('Title must be less than 100 characters')
        return v


class ListingUpdate(BaseModel):
    """Update listing"""
    title: Optional[str] = None
    description: Optional[str] = None
    category: Optional[str] = None
    subcategory: Optional[str] = None
    price: Optional[float] = None
    negotiable: Optional[bool] = None
    location: Optional[Location] = None
    status: Optional[ListingStatus] = None


class ListingResponse(BaseModel):
    """Public listing data"""
    model_config = ConfigDict(extra="ignore")
    
    id: str
    owner_id: str
    title: str
    description: str
    category: str
    subcategory: Optional[str] = None
    listing_type: ListingType
    price: Optional[float] = None
    currency: str
    negotiable: bool
    location: Location
    images: List[ListingImage]
    status: ListingStatus
    age_restricted: bool
    view_count: int
    created_at: datetime
    updated_at: datetime


# Message Models
class Message(BaseModel):
    """Message between users"""
    model_config = ConfigDict(extra="ignore")
    
    id: str = Field(default_factory=generate_uuid)
    conversation_id: str
    sender_id: str
    recipient_id: str
    listing_id: Optional[str] = None
    
    content: str
    moderation_status: Literal["pending", "approved", "blocked"] = "pending"
    moderation_flags: List[str] = []
    
    read: bool = False
    created_at: datetime = Field(default_factory=utc_now)


class MessageCreate(BaseModel):
    """Create new message"""
    recipient_id: str
    listing_id: Optional[str] = None
    content: str
    
    @field_validator('content')
    @classmethod
    def content_length(cls, v):
        if len(v) < 1:
            raise ValueError('Message cannot be empty')
        if len(v) > 5000:
            raise ValueError('Message too long')
        return v


# Safety Alert Models
class SafetyAlert(BaseModel):
    """Community safety alert"""
    model_config = ConfigDict(extra="ignore")
    
    id: str = Field(default_factory=generate_uuid)
    reporter_id: str
    
    # Alert details
    alert_type: AlertType
    title: str
    description: str
    severity: Literal["low", "medium", "high", "critical"] = "medium"
    
    # Location
    location: Location
    radius_km: float = 10.0  # Default 10km, user customizable
    
    # Media
    images: List[str] = []
    
    # Status
    status: Literal["active", "resolved", "archived", "flagged"] = "active"
    resolved_at: Optional[datetime] = None
    
    # Stats
    view_count: int = 0
    
    # Timestamps
    created_at: datetime = Field(default_factory=utc_now)
    updated_at: datetime = Field(default_factory=utc_now)


class SafetyAlertCreate(BaseModel):
    """Create safety alert"""
    alert_type: AlertType
    title: str
    description: str
    severity: Literal["low", "medium", "high", "critical"] = "medium"
    location: Location
    radius_km: float = 10.0
    
    @field_validator('radius_km')
    @classmethod
    def validate_radius(cls, v):
        if v < 1 or v > 100:
            raise ValueError('Radius must be between 1 and 100 km')
        return v


# Transaction Models
class Transaction(BaseModel):
    """Payment transaction"""
    model_config = ConfigDict(extra="ignore")
    
    id: str = Field(default_factory=generate_uuid)
    user_id: str
    
    # Transaction details
    transaction_type: TransactionType
    payment_gateway: Literal["payfast", "paystack", "paypal"]
    gateway_transaction_id: Optional[str] = None
    
    # Amount
    amount: float
    currency: str = "ZAR"
    
    # Status
    status: TransactionStatus = TransactionStatus.PENDING
    
    # Product details
    product_details: dict = {}  # tier_name, boost_type, quantity, etc.
    credits_issued: dict = {}  # What credits were given
    
    # Timestamps
    created_at: datetime = Field(default_factory=utc_now)
    completed_at: Optional[datetime] = None


# Verification Models
class VerificationDocument(BaseModel):
    """Document submitted for verification"""
    model_config = ConfigDict(extra="ignore")
    
    id: str = Field(default_factory=generate_uuid)
    user_id: str
    verification_type: Literal["individual_id", "business_cipc"]
    
    # Documents (encrypted storage)
    document_urls: List[str] = []
    selfie_url: Optional[str] = None
    
    # AI analysis results
    ai_confidence: Optional[float] = None
    ai_flags: List[str] = []
    extracted_data: dict = {}
    
    # Moderator review
    moderator_id: Optional[str] = None
    moderator_notes: Optional[str] = None
    
    # Status
    status: VerificationStatus = VerificationStatus.PENDING
    
    # Timestamps
    submitted_at: datetime = Field(default_factory=utc_now)
    reviewed_at: Optional[datetime] = None


# Category Models
class Category(BaseModel):
    """Listing category"""
    id: str
    name: str
    icon: Optional[str] = None
    subcategories: List[dict] = []  # [{id, name}]
    listing_types: List[ListingType] = [ListingType.BUY_SELL]


# Common response models
class SuccessResponse(BaseModel):
    """Generic success response"""
    success: bool = True
    message: str
    data: Optional[dict] = None


class ErrorResponse(BaseModel):
    """Generic error response"""
    success: bool = False
    error: str
    details: Optional[dict] = None
