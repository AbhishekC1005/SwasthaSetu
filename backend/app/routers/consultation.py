
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException
from motor.motor_asyncio import AsyncIOMotorDatabase
from app.core.database import get_database
from app.models.user import UserResponse, UserRole
from app.models.consultation import ConsultationRequest, ConsultationRequestCreate, ConsultationStatus
from app.core.deps import get_current_user
from datetime import datetime
from bson import ObjectId

router = APIRouter()

@router.post("/consultation/request", response_model=ConsultationRequest)
async def create_consultation_request(
    request_data: ConsultationRequestCreate,
    current_user: UserResponse = Depends(get_current_user),
    db: AsyncIOMotorDatabase = Depends(get_database)
):
    """Patient sends consultation request to a doctor"""
    if current_user.role != UserRole.PATIENT:
        raise HTTPException(status_code=403, detail="Only patients can send consultation requests")
    
    # Verify doctor exists
    try:
        doctor = await db.users.find_one({"_id": ObjectId(request_data.doctor_id), "role": UserRole.DOCTOR})
    except:
        raise HTTPException(status_code=400, detail="Invalid doctor ID format")
    
    if not doctor:
        raise HTTPException(status_code=404, detail="Doctor not found")
    
    # Check for existing pending request
    existing = await db.consultation_requests.find_one({
        "patient_id": str(current_user.id),
        "doctor_id": request_data.doctor_id,
        "status": ConsultationStatus.PENDING
    })
    
    if existing:
        raise HTTPException(status_code=400, detail="You already have a pending request with this doctor")
    
    # Create consultation request
    consultation_data = {
        "patient_id": str(current_user.id),
        "doctor_id": request_data.doctor_id,
        "status": ConsultationStatus.PENDING,
        "patient_message": request_data.patient_message,
        "requested_at": datetime.utcnow(),
        "responded_at": None
    }
    
    result = await db.consultation_requests.insert_one(consultation_data)
    consultation_data["_id"] = str(result.inserted_id)
    
    return ConsultationRequest(**consultation_data)

@router.get("/consultation/requests", response_model=List[dict])
async def get_consultation_requests(
    status: Optional[str] = None,
    current_user: UserResponse = Depends(get_current_user),
    db: AsyncIOMotorDatabase = Depends(get_database)
):
    """Doctor views consultation requests"""
    if current_user.role != UserRole.DOCTOR:
        raise HTTPException(status_code=403, detail="Only doctors can view consultation requests")
    
    # Build query
    query = {"doctor_id": str(current_user.id)}
    if status:
        query["status"] = status
    
    # Fetch requests
    requests = await db.consultation_requests.find(query).sort("requested_at", -1).to_list(length=100)
    
    # Enrich with patient details
    enriched_requests = []
    for req in requests:
        patient = await db.users.find_one({"_id": ObjectId(req["patient_id"])})
        if patient:
            enriched_requests.append({
                "id": str(req["_id"]),
                "_id": str(req["_id"]),
                "patient_id": req["patient_id"],
                "doctor_id": req["doctor_id"],
                "status": req["status"],
                "patient_name": patient.get("full_name", "Unknown"),
                "reason": req.get("patient_message", ""),
                "message": req.get("patient_message", ""),
                "patient_message": req.get("patient_message"),
                "requested_at": req["requested_at"],
                "responded_at": req.get("responded_at"),
                "patient": {
                    "id": str(patient["_id"]),
                    "full_name": patient.get("full_name"),
                    "age": patient.get("age"),
                    "gender": patient.get("gender"),
                    "medical_condition": patient.get("medical_condition")
                }
            })
    
    return enriched_requests

@router.put("/consultation/request/{request_id}/accept")
async def accept_consultation_request(
    request_id: str,
    current_user: UserResponse = Depends(get_current_user),
    db: AsyncIOMotorDatabase = Depends(get_database)
):
    """Doctor accepts a consultation request"""
    if current_user.role != UserRole.DOCTOR:
        raise HTTPException(status_code=403, detail="Only doctors can accept requests")
    
    try:
        req_obj_id = ObjectId(request_id)
    except:
        raise HTTPException(status_code=400, detail="Invalid request ID format")
    
    # Verify request belongs to this doctor
    consultation = await db.consultation_requests.find_one({
        "_id": req_obj_id,
        "doctor_id": str(current_user.id)
    })
    
    if not consultation:
        raise HTTPException(status_code=404, detail="Consultation request not found")
    
    if consultation["status"] != ConsultationStatus.PENDING:
        raise HTTPException(status_code=400, detail="Request has already been processed")
    
    # Update consultation request
    await db.consultation_requests.update_one(
        {"_id": req_obj_id},
        {"$set": {
            "status": ConsultationStatus.ACCEPTED,
            "responded_at": datetime.utcnow()
        }}
    )
    
    # Assign doctor to patient for backward compatibility
    await db.users.update_one(
        {"_id": ObjectId(consultation["patient_id"])},
        {"$set": {"doctor_id": str(current_user.id)}}
    )
    
    return {"status": "ok", "message": "Consultation request accepted"}

@router.put("/consultation/request/{request_id}/reject")
async def reject_consultation_request(
    request_id: str,
    current_user: UserResponse = Depends(get_current_user),
    db: AsyncIOMotorDatabase = Depends(get_database)
):
    """Doctor rejects a consultation request"""
    if current_user.role != UserRole.DOCTOR:
        raise HTTPException(status_code=403, detail="Only doctors can reject requests")
    
    try:
        req_obj_id = ObjectId(request_id)
    except:
        raise HTTPException(status_code=400, detail="Invalid request ID format")
    
    # Verify request belongs to this doctor
    consultation = await db.consultation_requests.find_one({
        "_id": req_obj_id,
        "doctor_id": str(current_user.id)
    })
    
    if not consultation:
        raise HTTPException(status_code=404, detail="Consultation request not found")
    
    if consultation["status"] != ConsultationStatus.PENDING:
        raise HTTPException(status_code=400, detail="Request has already been processed")
    
    # Update consultation request
    await db.consultation_requests.update_one(
        {"_id": req_obj_id},
        {"$set": {
            "status": ConsultationStatus.REJECTED,
            "responded_at": datetime.utcnow()
        }}
    )
    
    return {"status": "ok", "message": "Consultation request rejected"}

@router.get("/consultation/status/{doctor_id}")
async def get_consultation_status(
    doctor_id: str,
    current_user: UserResponse = Depends(get_current_user),
    db: AsyncIOMotorDatabase = Depends(get_database)
):
    """Check if patient has accepted consultation with doctor"""
    # Find consultation between current user and specified doctor
    consultation = await db.consultation_requests.find_one({
        "patient_id": str(current_user.id),
        "doctor_id": doctor_id
    })
    
    if not consultation:
        return {"status": "none", "has_consultation": False}
    
    return {
        "status": consultation["status"],
        "has_consultation": consultation["status"] == ConsultationStatus.ACCEPTED,
        "request_id": str(consultation["_id"]),
        "requested_at": consultation["requested_at"]
    }
