
from typing import List
from fastapi import APIRouter, Depends, HTTPException, status
from motor.motor_asyncio import AsyncIOMotorDatabase
from app.core.database import get_database
from app.models.user import UserCreate, UserResponse, UserInDB, UserRole
from app.core.security import get_password_hash
from app.core.deps import get_current_user
from pydantic import BaseModel
from typing import Optional
from bson import ObjectId

router = APIRouter()

@router.post("/patients", response_model=UserResponse)
async def add_patient(
    patient: UserCreate,
    current_user: UserResponse = Depends(get_current_user),
    db: AsyncIOMotorDatabase = Depends(get_database)
):
    if current_user.role != UserRole.DOCTOR:
        raise HTTPException(status_code=403, detail="Not authorized")
    
    existing_user = await db.users.find_one({"email": patient.email})
    if existing_user:
        raise HTTPException(status_code=400, detail="Email already registered")
    
    hashed_password = get_password_hash(patient.password)
    # Store doctor_id in the patient's document
    patient_data = patient.dict()
    patient_data.update({
        "role": UserRole.PATIENT,
        "hashed_password": hashed_password,
        "doctor_id": current_user.id
    })
    
    del patient_data["password"] # Remove plain password
    
    new_user = await db.users.insert_one(patient_data)
    created_user = await db.users.find_one({"_id": new_user.inserted_id})
    return UserResponse(**created_user)

@router.get("/patients", response_model=List[UserResponse])
async def get_my_patients(
    current_user: UserResponse = Depends(get_current_user),
    db: AsyncIOMotorDatabase = Depends(get_database)
):
    if current_user.role != UserRole.DOCTOR:
        raise HTTPException(status_code=403, detail="Not authorized")
    
    patients = await db.users.find({"doctor_id": current_user.id}).to_list(length=100)
    return [UserResponse(**p) for p in patients]

@router.get("/stats")
async def get_doctor_dashboard_stats(
    current_user: UserResponse = Depends(get_current_user),
    db: AsyncIOMotorDatabase = Depends(get_database)
):
    if current_user.role != UserRole.DOCTOR:
        raise HTTPException(status_code=403, detail="Not authorized")
    
    patients = await db.users.find({"doctor_id": current_user.id}).to_list(length=1000)
    
    total_patients = len(patients)
    male = sum(1 for p in patients if p.get("gender") == "Male")
    female = sum(1 for p in patients if p.get("gender") == "Female")
    
    return {
        "total_patients": total_patients,
        "gender_distribution": {
            "male": male,
            "female": female,
            "other": total_patients - male - female
        }
    }

class PatientUpdate(BaseModel):
    medical_condition: Optional[str] = None
    medical_history: Optional[str] = None

@router.put("/patients/{patient_id}")
async def update_patient_details(
    patient_id: str,
    update_data: PatientUpdate,
    current_user: UserResponse = Depends(get_current_user),
    db: AsyncIOMotorDatabase = Depends(get_database)
):
    if current_user.role != UserRole.DOCTOR:
        raise HTTPException(status_code=403, detail="Not authorized")

    # Verify patient belongs to doctor
    patient = await db.users.find_one({"_id": ObjectId(patient_id), "doctor_id": current_user.id})
    if not patient:
         raise HTTPException(status_code=404, detail="Patient not found")

    await db.users.update_one(
        {"_id": ObjectId(patient_id)},
        {"$set": {k: v for k, v in update_data.dict().items() if v is not None}}
    )
    
    return {"status": "ok", "message": "Patient details updated"}

class DoctorProfileUpdate(BaseModel):
    full_name: Optional[str] = None
    phone: Optional[str] = None
    specialization: Optional[str] = None
    experience_years: Optional[int] = None
    description: Optional[str] = None
    timings: Optional[str] = None
    hospital_name: Optional[str] = None
    address: Optional[str] = None

@router.put("/profile")
async def update_doctor_profile(
    update_data: DoctorProfileUpdate,
    current_user: UserResponse = Depends(get_current_user),
    db: AsyncIOMotorDatabase = Depends(get_database)
):
    if current_user.role != UserRole.DOCTOR:
        raise HTTPException(status_code=403, detail="Not authorized")
        
    await db.users.update_one(
        {"_id": ObjectId(current_user.id)},
        {"$set": {k: v for k, v in update_data.dict().items() if v is not None}}
    )

    return {"status": "ok", "message": "Profile updated successfully"}

@router.get("/patients/{patient_id}", response_model=UserResponse)
async def get_patient_by_id(
    patient_id: str,
    current_user: UserResponse = Depends(get_current_user),
    db: AsyncIOMotorDatabase = Depends(get_database)
):
    """Get patient details by ID (for doctors to view patient profiles)"""
    if current_user.role != UserRole.DOCTOR:
        raise HTTPException(status_code=403, detail="Only doctors can view patient profiles")
    
    try:
        patient_obj_id = ObjectId(patient_id)
    except:
        raise HTTPException(status_code=400, detail="Invalid patient ID format")
    
    patient = await db.users.find_one({"_id": patient_obj_id, "role": UserRole.PATIENT})
    if not patient:
        raise HTTPException(status_code=404, detail="Patient not found")
    
    return UserResponse(**patient)

@router.get("/", response_model=List[UserResponse])
async def get_all_doctors(
    specialization: Optional[str] = None,
    search: Optional[str] = None,
    db: AsyncIOMotorDatabase = Depends(get_database)
):
    query = {"role": UserRole.DOCTOR}
    
    if specialization:
        query["specialization"] = {"$regex": specialization, "$options": "i"}
        
    if search:
        query["$or"] = [
            {"full_name": {"$regex": search, "$options": "i"}},
            {"hospital_name": {"$regex": search, "$options": "i"}},
            {"specialization": {"$regex": search, "$options": "i"}}
        ]

    doctors = await db.users.find(query).to_list(length=50)
    return [UserResponse(**doc) for doc in doctors]


@router.get("/{doctor_id}", response_model=UserResponse)
async def get_doctor_by_id(
    doctor_id: str,
    db: AsyncIOMotorDatabase = Depends(get_database)
):
    """Get doctor's public profile"""
    try:
        doc = await db.users.find_one({"_id": ObjectId(doctor_id), "role": UserRole.DOCTOR})
    except:
        raise HTTPException(status_code=400, detail="Invalid doctor ID")
    if not doc:
        raise HTTPException(status_code=404, detail="Doctor not found")
    return UserResponse(**doc)
