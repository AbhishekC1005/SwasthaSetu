"""
Appointment and Availability Models

Pydantic models for appointment scheduling and doctor availability management.
"""
from pydantic import BaseModel, Field
from typing import Optional, List
from datetime import datetime
from enum import Enum


class AppointmentStatus(str, Enum):
    """Appointment status enumeration"""
    PENDING = "pending"
    CONFIRMED = "confirmed"
    COMPLETED = "completed"
    CANCELLED = "cancelled"
    NO_SHOW = "no_show"


class AppointmentType(str, Enum):
    """Appointment type enumeration"""
    CONSULTATION = "consultation"
    FOLLOW_UP = "follow_up"
    EMERGENCY = "emergency"
    CHECKUP = "checkup"


class DayOfWeek(int, Enum):
    """Day of week enumeration (0=Monday, 6=Sunday)"""
    MONDAY = 0
    TUESDAY = 1
    WEDNESDAY = 2
    THURSDAY = 3
    FRIDAY = 4
    SATURDAY = 5
    SUNDAY = 6


# Doctor Availability Models

class DoctorAvailabilityCreate(BaseModel):
    """Schema for creating doctor availability"""
    day_of_week: int = Field(..., ge=0, le=6, description="Day of week (0=Monday, 6=Sunday)")
    start_time: str = Field(..., pattern=r"^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$", description="Start time in HH:MM format")
    end_time: str = Field(..., pattern=r"^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$", description="End time in HH:MM format")
    slot_duration: int = Field(default=30, ge=15, le=120, description="Slot duration in minutes")
    is_available: bool = Field(default=True, description="Whether this time slot is available")


class DoctorAvailabilityUpdate(BaseModel):
    """Schema for updating doctor availability"""
    start_time: Optional[str] = Field(None, pattern=r"^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$")
    end_time: Optional[str] = Field(None, pattern=r"^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$")
    slot_duration: Optional[int] = Field(None, ge=15, le=120)
    is_available: Optional[bool] = None


class DoctorAvailabilityResponse(BaseModel):
    """Schema for doctor availability response"""
    id: str
    doctor_id: str
    day_of_week: int
    start_time: str
    end_time: str
    slot_duration: int
    is_available: bool
    created_at: datetime
    updated_at: datetime


# Appointment Models

class AppointmentCreate(BaseModel):
    """Schema for creating an appointment"""
    doctor_id: str = Field(..., description="ID of the doctor")
    appointment_date: datetime = Field(..., description="Date and time of appointment")
    appointment_type: AppointmentType = Field(default=AppointmentType.CONSULTATION)
    duration_minutes: int = Field(default=30, ge=15, le=120, description="Duration in minutes")
    reason: Optional[str] = Field(None, max_length=500, description="Reason for appointment")
    notes: Optional[str] = Field(None, max_length=1000, description="Additional notes")


class AppointmentUpdate(BaseModel):
    """Schema for updating an appointment"""
    appointment_date: Optional[datetime] = None
    status: Optional[AppointmentStatus] = None
    notes: Optional[str] = Field(None, max_length=1000)


class AppointmentResponse(BaseModel):
    """Schema for appointment response"""
    id: str
    patient_id: str
    patient_name: str
    doctor_id: str
    doctor_name: str
    appointment_type: AppointmentType
    status: AppointmentStatus
    appointment_date: datetime
    duration_minutes: int
    reason: Optional[str] = None
    notes: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class AvailableSlot(BaseModel):
    """Schema for available time slot"""
    start_time: datetime
    end_time: datetime
    is_available: bool


class AvailableSlotsResponse(BaseModel):
    """Schema for available slots response"""
    date: str
    slots: List[AvailableSlot]
