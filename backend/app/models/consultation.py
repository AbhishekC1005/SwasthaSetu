
from pydantic import BaseModel, Field, BeforeValidator
from typing import Optional, Annotated
from datetime import datetime
from enum import Enum

# Helper for MongoDB ObjectId
PyObjectId = Annotated[str, BeforeValidator(str)]

class ConsultationStatus(str, Enum):
    PENDING = "pending"
    ACCEPTED = "accepted"
    REJECTED = "rejected"

class ConsultationRequestCreate(BaseModel):
    doctor_id: str
    patient_message: Optional[str] = None

class ConsultationRequest(BaseModel):
    id: Optional[PyObjectId] = Field(None, alias="_id")
    patient_id: str
    doctor_id: str
    status: ConsultationStatus = ConsultationStatus.PENDING
    patient_message: Optional[str] = None
    requested_at: datetime
    responded_at: Optional[datetime] = None
    
    class Config:
        populate_by_name = True
        arbitrary_types_allowed = True
