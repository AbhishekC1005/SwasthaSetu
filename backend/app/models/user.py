
from pydantic import BaseModel, EmailStr, Field, BeforeValidator
from typing import Optional, Annotated, Any, List, Dict
from enum import Enum

# Helper for MongoDB ObjectId
PyObjectId = Annotated[str, BeforeValidator(str)]

class UserRole(str, Enum):
    DOCTOR = "doctor"
    PATIENT = "patient"

class UserBase(BaseModel):
    email: EmailStr
    full_name: str
    role: UserRole
    age: Optional[int] = None
    gender: Optional[str] = None
    height: Optional[float] = None # cm
    weight: Optional[float] = None # kg
    phone: Optional[str] = None
    specialization: Optional[str] = "General Physician"
    experience_years: Optional[int] = 0
    medical_condition: Optional[str] = None # e.g. "Diabetes Type 2"
    medical_history: Optional[str] = None # Long text
    profile_picture_url: Optional[str] = None
    documents: Optional[List[Dict[str, Any]]] = [] # List of {name, url, date}
    
    # Doctor-specific fields
    description: Optional[str] = None  # Doctor's bio/description
    timings: Optional[str] = None  # e.g. "Mon-Fri: 9AM-5PM"
    hospital_name: Optional[str] = None
    address: Optional[str] = None


class UserCreate(UserBase):
    password: str

class UserInDB(UserBase):
    hashed_password: str
    disabled: Optional[bool] = False

class UserResponse(UserBase):
    id: Optional[PyObjectId] = Field(None, alias="_id")
    
    class Config:
        populate_by_name = True
        arbitrary_types_allowed = True
