
from datetime import timedelta
from typing import Annotated
from fastapi import APIRouter, Depends, HTTPException, status, Request
from fastapi.security import OAuth2PasswordRequestForm
from motor.motor_asyncio import AsyncIOMotorDatabase
from slowapi import Limiter
from slowapi.util import get_remote_address

from app.core.database import get_database
from app.models.user import UserCreate, UserResponse, UserInDB
from app.core.security import get_password_hash, verify_password, create_access_token
from app.core.config import settings
from app.core.logger import logger
from app.core.password_validator import validate_password
from app.core.sanitizer import InputSanitizer
from app.core.deps import get_current_user
from pydantic import BaseModel

router = APIRouter()
limiter = Limiter(key_func=get_remote_address)

@router.post("/register", response_model=UserResponse)
async def register(user: UserCreate, db: AsyncIOMotorDatabase = Depends(get_database)):
    """
    Register a new user (doctor or patient).
    
    Password requirements:
    - Minimum 8 characters
    - At least one uppercase letter
    - At least one lowercase letter
    - At least one number
    """
    logger.info(f"Registration attempt for email: {user.email}")
    
    # Validate password strength
    try:
        validate_password(user.password)
    except ValueError as e:
        logger.warning(f"Registration failed for {user.email}: Weak password - {str(e)}")
        raise HTTPException(status_code=400, detail=str(e))
    
    # Sanitize email
    try:
        sanitized_email = InputSanitizer.sanitize_email(user.email)
    except ValueError as e:
        logger.warning(f"Registration failed: Invalid email format - {user.email}")
        raise HTTPException(status_code=400, detail="Invalid email format")
    
    # Check if email already exists
    existing_user = await db.users.find_one({"email": sanitized_email})
    if existing_user:
        logger.warning(f"Registration failed: Email {sanitized_email} already registered")
        raise HTTPException(status_code=400, detail="Email already registered")
    
    # Sanitize other fields
    user_dict = user.dict()
    user_dict["email"] = sanitized_email
    if "full_name" in user_dict:
        user_dict["full_name"] = InputSanitizer.sanitize_string(user_dict["full_name"], max_length=100)
    
    # Hash password and create user
    hashed_password = get_password_hash(user.password)
    user_dict["hashed_password"] = hashed_password
    del user_dict["password"]  # Remove plain password
    
    new_user = await db.users.insert_one(user_dict)
    created_user = await db.users.find_one({"_id": new_user.inserted_id})
    logger.success(f"User registered successfully: {sanitized_email} (role: {user.role})")
    
    # Generate access token
    access_token_expires = timedelta(minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES)
    token_data = {
        "sub": sanitized_email,
        "role": user.role,
        "id": str(new_user.inserted_id),
        "full_name": user_dict.get("full_name", "")
    }
    access_token = create_access_token(data=token_data, expires_delta=access_token_expires)
    
    user_response = UserResponse(**created_user)
    return {"access_token": access_token, "token_type": "bearer", "user": user_response.dict(by_alias=True)}

@router.post("/token")
@limiter.limit("5/15minutes")  # Max 5 login attempts per 15 minutes
async def login_for_access_token(
    request: Request,
    form_data: Annotated[OAuth2PasswordRequestForm, Depends()],
    db: AsyncIOMotorDatabase = Depends(get_database)
):
    """
    Login endpoint with rate limiting.
    
    Limited to 5 attempts per 15 minutes to prevent brute force attacks.
    """
    logger.info(f"Login attempt for email: {form_data.username}")
    user = await db.users.find_one({"email": form_data.username})
    if not user or not verify_password(form_data.password, user["hashed_password"]):
        logger.warning(f"Login failed for email: {form_data.username} - Incorrect credentials")
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect username or password",
            headers={"WWW-Authenticate": "Bearer"},
        )
    
    access_token_expires = timedelta(minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES)
    token_data = {
        "sub": user["email"],
        "role": user["role"],
        "id": str(user["_id"]),
        "full_name": user.get("full_name", "")
    }
    if "doctor_id" in user:
        token_data["doctor_id"] = str(user["doctor_id"])
        
    access_token = create_access_token(
        data=token_data, expires_delta=access_token_expires
    )
    
    logger.success(f"Login successful for: {form_data.username} (role: {user['role']})")
    return {"access_token": access_token, "token_type": "bearer"}


class LoginRequest(BaseModel):
    email: str
    password: str


@router.post("/login")
async def login(req: LoginRequest, db: AsyncIOMotorDatabase = Depends(get_database)):
    """JSON-based login endpoint."""
    user = await db.users.find_one({"email": req.email})
    if not user or not verify_password(req.password, user["hashed_password"]):
        raise HTTPException(status_code=401, detail="Incorrect email or password")
    
    access_token_expires = timedelta(minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES)
    token_data = {
        "sub": user["email"],
        "role": user["role"],
        "id": str(user["_id"]),
        "full_name": user.get("full_name", "")
    }
    if "doctor_id" in user:
        token_data["doctor_id"] = str(user["doctor_id"])
    
    access_token = create_access_token(data=token_data, expires_delta=access_token_expires)
    user_response = UserResponse(**user)
    return {"access_token": access_token, "token_type": "bearer", "user": user_response.dict(by_alias=True)}


@router.get("/me")
async def get_current_user_profile(
    current_user: UserResponse = Depends(get_current_user),
    db: AsyncIOMotorDatabase = Depends(get_database)
):
    """Get current user profile."""
    from bson import ObjectId
    user = await db.users.find_one({"_id": ObjectId(current_user.id)})
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    resp = UserResponse(**user)
    return resp.dict(by_alias=True)


@router.put("/profile")
async def update_profile(
    updates: dict,
    current_user: UserResponse = Depends(get_current_user),
    db: AsyncIOMotorDatabase = Depends(get_database)
):
    """Update user profile."""
    from bson import ObjectId
    # Remove protected fields
    protected = {"email", "role", "hashed_password", "_id", "id", "password"}
    clean_updates = {k: v for k, v in updates.items() if k not in protected}
    
    if not clean_updates:
        raise HTTPException(status_code=400, detail="No valid fields to update")
    
    await db.users.update_one(
        {"_id": ObjectId(current_user.id)},
        {"$set": clean_updates}
    )
    return {"detail": "Profile updated successfully"}
