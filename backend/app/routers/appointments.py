"""
Appointment Scheduling Router

Endpoints for managing appointments and doctor availability.
"""
from fastapi import APIRouter, Depends, HTTPException, status
from typing import List
from datetime import datetime, timedelta, time as dt_time
from bson import ObjectId

from app.models.appointment import (
    DoctorAvailabilityCreate,
    DoctorAvailabilityUpdate,
    DoctorAvailabilityResponse,
    AppointmentCreate,
    AppointmentUpdate,
    AppointmentResponse,
    AvailableSlot,
    AvailableSlotsResponse,
    AppointmentStatus
)
from app.models.user import UserResponse
from app.core.deps import get_current_user
from app.core.database import get_database
from app.core.logger import logger

router = APIRouter(prefix="/appointments", tags=["appointments"])


# ==================== Doctor Availability Endpoints ====================

@router.post(
    "/availability",
    response_model=DoctorAvailabilityResponse,
    summary="Set doctor availability",
    description="Doctor sets their weekly availability schedule"
)
async def create_availability(
    availability: DoctorAvailabilityCreate,
    current_user: UserResponse = Depends(get_current_user)
):
    """Create or update doctor availability for a specific day"""
    if current_user.role != "doctor":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only doctors can set availability"
        )
    
    db = await get_database()
    
    # Check if availability already exists for this day
    existing = await db.doctor_availability.find_one({
        "doctor_id": current_user.id,
        "day_of_week": availability.day_of_week
    })
    
    if existing:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Availability already exists for this day. Use PUT to update."
        )
    
    # Create new availability
    availability_data = {
        "doctor_id": current_user.id,
        **availability.dict(),
        "created_at": datetime.utcnow(),
        "updated_at": datetime.utcnow()
    }
    
    result = await db.doctor_availability.insert_one(availability_data)
    availability_data["id"] = str(result.inserted_id)
    availability_data["_id"] = str(result.inserted_id)
    
    logger.info(f"Doctor {current_user.id} set availability for day {availability.day_of_week}")
    
    return DoctorAvailabilityResponse(**availability_data)


@router.get(
    "/availability",
    response_model=List[DoctorAvailabilityResponse],
    summary="Get doctor availability",
    description="Get all availability slots for the current doctor"
)
async def get_my_availability(current_user: UserResponse = Depends(get_current_user)):
    """Get doctor's own availability schedule"""
    if current_user.role != "doctor":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only doctors can view their availability"
        )
    
    db = await get_database()
    
    availabilities = await db.doctor_availability.find({
        "doctor_id": current_user.id
    }).to_list(length=None)
    
    for avail in availabilities:
        avail["id"] = str(avail["_id"])
    
    return [DoctorAvailabilityResponse(**avail) for avail in availabilities]


@router.put(
    "/availability/{availability_id}",
    response_model=DoctorAvailabilityResponse,
    summary="Update availability",
    description="Update an existing availability slot"
)
async def update_availability(
    availability_id: str,
    update_data: DoctorAvailabilityUpdate,
    current_user: UserResponse = Depends(get_current_user)
):
    """Update doctor availability"""
    if current_user.role != "doctor":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only doctors can update availability"
        )
    
    db = await get_database()
    
    # Verify ownership
    availability = await db.doctor_availability.find_one({
        "_id": ObjectId(availability_id),
        "doctor_id": current_user.id
    })
    
    if not availability:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Availability not found"
        )
    
    # Update
    update_dict = {k: v for k, v in update_data.dict().items() if v is not None}
    update_dict["updated_at"] = datetime.utcnow()
    
    await db.doctor_availability.update_one(
        {"_id": ObjectId(availability_id)},
        {"$set": update_dict}
    )
    
    updated = await db.doctor_availability.find_one({"_id": ObjectId(availability_id)})
    updated["id"] = str(updated["_id"])
    
    logger.info(f"Doctor {current_user.id} updated availability {availability_id}")
    
    return DoctorAvailabilityResponse(**updated)


@router.delete(
    "/availability/{availability_id}",
    summary="Delete availability",
    description="Delete an availability slot"
)
async def delete_availability(
    availability_id: str,
    current_user: UserResponse = Depends(get_current_user)
):
    """Delete doctor availability"""
    if current_user.role != "doctor":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only doctors can delete availability"
        )
    
    db = await get_database()
    
    result = await db.doctor_availability.delete_one({
        "_id": ObjectId(availability_id),
        "doctor_id": current_user.id
    })
    
    if result.deleted_count == 0:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Availability not found"
        )
    
    logger.info(f"Doctor {current_user.id} deleted availability {availability_id}")
    
    return {"status": "success", "message": "Availability deleted"}


# ==================== Available Slots Endpoints ====================

@router.get(
    "/doctor/{doctor_id}/slots",
    response_model=List[AvailableSlotsResponse],
    summary="Get available slots",
    description="Get available appointment slots for a specific doctor"
)
async def get_available_slots(
    doctor_id: str,
    start_date: str,
    end_date: str
):
    """Get available time slots for a doctor within a date range"""
    db = await get_database()
    
    # Parse dates
    try:
        start = datetime.fromisoformat(start_date)
        end = datetime.fromisoformat(end_date)
    except ValueError:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid date format. Use ISO format (YYYY-MM-DD)"
        )
    
    # Get doctor availability
    availabilities = await db.doctor_availability.find({
        "doctor_id": doctor_id,
        "is_available": True
    }).to_list(length=None)
    
    if not availabilities:
        return []
    
    # Get existing appointments
    existing_appointments = await db.appointments.find({
        "doctor_id": doctor_id,
        "appointment_date": {"$gte": start, "$lte": end},
        "status": {"$in": ["pending", "confirmed"]}
    }).to_list(length=None)
    
    # Generate slots for each day
    slots_by_date = []
    current_date = start.date()
    
    while current_date <= end.date():
        day_of_week = current_date.weekday()
        
        # Find availability for this day
        day_availability = [a for a in availabilities if a["day_of_week"] == day_of_week]
        
        if day_availability:
            day_slots = []
            
            for avail in day_availability:
                # Parse time strings
                start_time_parts = avail["start_time"].split(":")
                end_time_parts = avail["end_time"].split(":")
                
                slot_start = datetime.combine(current_date, dt_time(int(start_time_parts[0]), int(start_time_parts[1])))
                slot_end = datetime.combine(current_date, dt_time(int(end_time_parts[0]), int(end_time_parts[1])))
                
                # Generate slots
                current_slot = slot_start
                while current_slot < slot_end:
                    next_slot = current_slot + timedelta(minutes=avail["slot_duration"])
                    
                    # Check if slot is booked
                    is_booked = any(
                        apt["appointment_date"] == current_slot
                        for apt in existing_appointments
                    )
                    
                    day_slots.append(AvailableSlot(
                        start_time=current_slot,
                        end_time=next_slot,
                        is_available=not is_booked
                    ))
                    
                    current_slot = next_slot
            
            slots_by_date.append(AvailableSlotsResponse(
                date=current_date.isoformat(),
                slots=day_slots
            ))
        
        current_date += timedelta(days=1)
    
    return slots_by_date


# ==================== Appointment Endpoints ====================

@router.post(
    "/book",
    response_model=AppointmentResponse,
    summary="Book appointment",
    description="Patient books an appointment with a doctor"
)
async def book_appointment(
    appointment: AppointmentCreate,
    current_user: UserResponse = Depends(get_current_user)
):
    """Create a new appointment"""
    if current_user.role != "patient":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only patients can book appointments"
        )
    
    db = await get_database()
    
    # Check if slot is available
    existing = await db.appointments.find_one({
        "doctor_id": appointment.doctor_id,
        "appointment_date": appointment.appointment_date,
        "status": {"$in": ["pending", "confirmed"]}
    })
    
    if existing:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="This time slot is already booked"
        )
    
    # Get doctor and patient info
    doctor = await db.users.find_one({"_id": ObjectId(appointment.doctor_id)})
    if not doctor or doctor.get("role") != "doctor":
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Doctor not found"
        )
    
    # Create appointment
    appointment_data = {
        "patient_id": current_user.id,
        "patient_name": current_user.full_name,
        "doctor_id": appointment.doctor_id,
        "doctor_name": doctor.get("full_name", "Doctor"),
        **appointment.dict(),
        "status": AppointmentStatus.PENDING,
        "created_at": datetime.utcnow(),
        "updated_at": datetime.utcnow()
    }
    
    result = await db.appointments.insert_one(appointment_data)
    appointment_data["id"] = str(result.inserted_id)
    
    logger.info(f"Patient {current_user.id} booked appointment with doctor {appointment.doctor_id}")
    
    return AppointmentResponse(**appointment_data)


@router.get(
    "/patient",
    response_model=List[AppointmentResponse],
    summary="Get patient appointments",
    description="Get all appointments for current patient"
)
async def get_patient_appointments(current_user: UserResponse = Depends(get_current_user)):
    """Get patient's appointments"""
    if current_user.role != "patient":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only patients can view patient appointments"
        )
    
    db = await get_database()
    
    appointments = await db.appointments.find({
        "patient_id": current_user.id
    }).sort("appointment_date", -1).to_list(length=None)
    
    for apt in appointments:
        apt["id"] = str(apt["_id"])
    
    return [AppointmentResponse(**apt) for apt in appointments]


@router.get(
    "/doctor",
    response_model=List[AppointmentResponse],
    summary="Get doctor appointments",
    description="Get all appointments for current doctor"
)
async def get_doctor_appointments(current_user: UserResponse = Depends(get_current_user)):
    """Get doctor's appointments"""
    if current_user.role != "doctor":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only doctors can view doctor appointments"
        )
    
    db = await get_database()
    
    appointments = await db.appointments.find({
        "doctor_id": current_user.id
    }).sort("appointment_date", -1).to_list(length=None)
    
    for apt in appointments:
        apt["id"] = str(apt["_id"])
    
    return [AppointmentResponse(**apt) for apt in appointments]


@router.put(
    "/{appointment_id}",
    response_model=AppointmentResponse,
    summary="Update appointment",
    description="Update appointment status or details"
)
async def update_appointment(
    appointment_id: str,
    update_data: AppointmentUpdate,
    current_user: UserResponse = Depends(get_current_user)
):
    """Update an appointment"""
    db = await get_database()
    
    # Get appointment
    appointment = await db.appointments.find_one({"_id": ObjectId(appointment_id)})
    if not appointment:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Appointment not found"
        )
    
    # Check permissions
    is_patient = current_user.id == appointment["patient_id"]
    is_doctor = current_user.id == appointment["doctor_id"]
    
    if not (is_patient or is_doctor):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Not authorized to update this appointment"
        )
    
    # Update
    update_dict = {k: v for k, v in update_data.dict().items() if v is not None}
    update_dict["updated_at"] = datetime.utcnow()
    
    await db.appointments.update_one(
        {"_id": ObjectId(appointment_id)},
        {"$set": update_dict}
    )
    
    updated = await db.appointments.find_one({"_id": ObjectId(appointment_id)})
    updated["id"] = str(updated["_id"])
    
    logger.info(f"Appointment {appointment_id} updated by {current_user.id}")
    
    return AppointmentResponse(**updated)


@router.delete(
    "/{appointment_id}",
    summary="Cancel appointment",
    description="Cancel an appointment"
)
async def cancel_appointment(
    appointment_id: str,
    current_user: UserResponse = Depends(get_current_user)
):
    """Cancel an appointment"""
    db = await get_database()
    
    # Get appointment
    appointment = await db.appointments.find_one({"_id": ObjectId(appointment_id)})
    if not appointment:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Appointment not found"
        )
    
    # Check permissions
    is_patient = current_user.id == appointment["patient_id"]
    is_doctor = current_user.id == appointment["doctor_id"]
    
    if not (is_patient or is_doctor):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Not authorized to cancel this appointment"
        )
    
    # Update status to cancelled
    await db.appointments.update_one(
        {"_id": ObjectId(appointment_id)},
        {"$set": {"status": AppointmentStatus.CANCELLED, "updated_at": datetime.utcnow()}}
    )
    
    logger.info(f"Appointment {appointment_id} cancelled by {current_user.id}")
    
    return {"status": "success", "message": "Appointment cancelled"}
