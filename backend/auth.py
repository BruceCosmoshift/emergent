# Authentication utilities for Tradepost

from passlib.context import CryptContext
from datetime import datetime, timedelta, timezone
from jose import JWTError, jwt
from fastapi import HTTPException, status, Depends
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from typing import Optional
import os

# Password hashing
pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")

# JWT settings
SECRET_KEY = os.getenv("JWT_SECRET_KEY", "your-secret-key-change-in-production")
ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES = 60 * 24  # 24 hours
REFRESH_TOKEN_EXPIRE_DAYS = 30

# Security scheme
security = HTTPBearer()


def verify_password(plain_password: str, hashed_password: str) -> bool:
    """Verify a plain password against a hashed password"""
    return pwd_context.verify(plain_password, hashed_password)


def get_password_hash(password: str) -> str:
    """Hash a password"""
    return pwd_context.hash(password)


def create_access_token(data: dict, expires_delta: Optional[timedelta] = None) -> str:
    """Create JWT access token"""
    to_encode = data.copy()
    
    if expires_delta:
        expire = datetime.now(timezone.utc) + expires_delta
    else:
        expire = datetime.now(timezone.utc) + timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    
    to_encode.update({"exp": expire, "type": "access"})
    encoded_jwt = jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)
    return encoded_jwt


def create_refresh_token(data: dict) -> str:
    """Create JWT refresh token"""
    to_encode = data.copy()
    expire = datetime.now(timezone.utc) + timedelta(days=REFRESH_TOKEN_EXPIRE_DAYS)
    to_encode.update({"exp": expire, "type": "refresh"})
    encoded_jwt = jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)
    return encoded_jwt


def decode_token(token: str) -> dict:
    """Decode and verify JWT token"""
    try:
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        return payload
    except JWTError:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Could not validate credentials",
            headers={"WWW-Authenticate": "Bearer"},
        )


async def get_current_user_id(credentials: HTTPAuthorizationCredentials = Depends(security)) -> str:
    """Extract user ID from JWT token"""
    token = credentials.credentials
    payload = decode_token(token)
    
    user_id: str = payload.get("sub")
    if user_id is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Could not validate credentials"
        )
    
    # Check token type
    token_type = payload.get("type")
    if token_type != "access":
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid token type"
        )
    
    return user_id


async def get_current_user(
    credentials: HTTPAuthorizationCredentials = Depends(security),
    db=None  # Will be injected
):
    """Get current user from database"""
    user_id = await get_current_user_id(credentials)
    
    if db is None:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Database connection required"
        )
    
    user = await db.users.find_one({"id": user_id}, {"_id": 0})
    
    if user is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="User not found"
        )
    
    if not user.get("is_active"):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="User account is inactive"
        )
    
    if user.get("is_banned"):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail=f"Account banned: {user.get('ban_reason', 'No reason provided')}"
        )
    
    return user


def require_verified_user(user: dict) -> dict:
    """Require user to be age-verified"""
    if not user.get("age_verified"):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Age verification required for this action"
        )
    return user


def require_paid_tier(user: dict) -> dict:
    """Require user to have a paid subscription"""
    tier = user.get("subscription", {}).get("tier", "free")
    if tier == "free":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Paid subscription required for this action"
        )
    return user


def require_moderator(user: dict) -> dict:
    """Require user to be a moderator"""
    # TODO: Add moderator role to user model
    if not user.get("is_moderator", False):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Moderator access required"
        )
    return user


def check_listing_limit(user: dict, current_active_listings: int) -> bool:
    """Check if user can create more listings"""
    tier = user.get("subscription", {}).get("tier", "free")
    credits = user.get("credits", {})
    
    # Check tier limits
    tier_limits = {
        "free": 2,
        "starter": 10,
        "standard": 30,
        "enterprise": 400
    }
    
    tier_limit = tier_limits.get(tier, 2)
    
    # Check if user has tier credits or top-up credits
    tier_credits = credits.get("tier_listing_credits", 0)
    topup_credits = credits.get("listing_credits", 0)
    
    total_available = tier_credits + topup_credits
    
    # User can post if they have credits OR within tier limit
    can_post = (current_active_listings < tier_limit) or (total_available > 0)
    
    return can_post


def deduct_listing_credit(credits: dict) -> dict:
    """Deduct one listing credit (tier credits first, then top-ups)"""
    # Use tier credits first (they expire)
    if credits.get("tier_listing_credits", 0) > 0:
        credits["tier_listing_credits"] -= 1
    elif credits.get("listing_credits", 0) > 0:
        credits["listing_credits"] -= 1
    else:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="No listing credits available"
        )
    
    return credits


def check_image_limit(user: dict) -> int:
    """Get maximum images allowed per listing based on tier"""
    tier = user.get("subscription", {}).get("tier", "free")
    
    image_limits = {
        "free": 1,
        "starter": 5,
        "standard": 5,
        "enterprise": 5
    }
    
    return image_limits.get(tier, 1)
