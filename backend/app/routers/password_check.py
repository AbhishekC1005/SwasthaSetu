"""
Additional password strength check endpoint for frontend.
"""
from fastapi import APIRouter
from pydantic import BaseModel
from app.core.password_validator import PasswordValidator

router = APIRouter()

class PasswordCheckRequest(BaseModel):
    password: str

class PasswordCheckResponse(BaseModel):
    is_valid: bool
    error: str = None
    strength: dict = None

@router.post("/auth/check-password", response_model=PasswordCheckResponse)
async def check_password_strength(request: PasswordCheckRequest):
    """
    Check password strength without registering.
    
    Returns validation status and strength score for frontend display.
    """
    is_valid, error = PasswordValidator.validate(request.password)
    strength = PasswordValidator.get_strength(request.password)
    
    return PasswordCheckResponse(
        is_valid=is_valid,
        error=error,
        strength=strength
    )
