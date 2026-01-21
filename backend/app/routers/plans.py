
from fastapi import APIRouter, Depends, HTTPException
from motor.motor_asyncio import AsyncIOMotorDatabase
from app.core.database import get_database
from app.models.user import UserResponse, UserRole
from app.models.plans import DietPlan, MedicinePlan
from app.core.deps import get_current_user

router = APIRouter()

# --- DIET PLANS ---

@router.post("/diet", response_model=DietPlan)
async def upsert_diet_plan(
    plan: DietPlan,
    current_user: UserResponse = Depends(get_current_user),
    db: AsyncIOMotorDatabase = Depends(get_database)
):
    if current_user.role != UserRole.DOCTOR:
        raise HTTPException(status_code=403, detail="Only doctors can create plans")
    
    # Check if patient exists
    patient = await db.users.find_one({"_id": plan.patient_id}) # Expecting ObjectId? No, storing as string for now
    # Note: user _id is ObjectId, need to handle conversion if plan.patient_id is str
    
    # Simple upsert
    plan_dict = plan.dict()
    plan_dict["doctor_id"] = current_user.id
    
    await db.diet_plans.update_one(
        {"patient_id": plan.patient_id},
        {"$set": plan_dict},
        upsert=True
    )
    return plan

@router.get("/diet/me", response_model=DietPlan)
async def get_my_diet_plan(
    current_user: UserResponse = Depends(get_current_user),
    db: AsyncIOMotorDatabase = Depends(get_database)
):
    plan = await db.diet_plans.find_one({"patient_id": current_user.id})
    if not plan:
        raise HTTPException(status_code=404, detail="No diet plan found")
    return plan

@router.get("/diet/{patient_id}", response_model=DietPlan)
async def get_patient_diet_plan(
    patient_id: str,
    current_user: UserResponse = Depends(get_current_user),
    db: AsyncIOMotorDatabase = Depends(get_database)
):
    # Only doctor assigned or the patient themselves (if logic needed)
    if current_user.role != UserRole.DOCTOR:
         raise HTTPException(status_code=403, detail="Not authorized")
         
    plan = await db.diet_plans.find_one({"patient_id": patient_id})
    if not plan:
        raise HTTPException(status_code=404, detail="No diet plan found")
    return plan

# --- MEDICINE PLANS ---

@router.post("/medicine", response_model=MedicinePlan)
async def upsert_medicine_plan(
    plan: MedicinePlan,
    current_user: UserResponse = Depends(get_current_user),
    db: AsyncIOMotorDatabase = Depends(get_database)
):
    if current_user.role != UserRole.DOCTOR:
        raise HTTPException(status_code=403, detail="Only doctors can create plans")
        
    plan_dict = plan.dict()
    plan_dict["doctor_id"] = current_user.id
    
    await db.medicine_plans.update_one(
        {"patient_id": plan.patient_id},
        {"$set": plan_dict},
        upsert=True
    )
    return plan

@router.get("/medicine/me", response_model=MedicinePlan)
async def get_my_medicine_plan(
    current_user: UserResponse = Depends(get_current_user),
    db: AsyncIOMotorDatabase = Depends(get_database)
):
    plan = await db.medicine_plans.find_one({"patient_id": current_user.id})
    if not plan:
        raise HTTPException(status_code=404, detail="No medicine plan found")
    return plan

@router.get("/medicine/{patient_id}", response_model=MedicinePlan)
async def get_patient_medicine_plan(
    patient_id: str,
    current_user: UserResponse = Depends(get_current_user),
    db: AsyncIOMotorDatabase = Depends(get_database)
):
    if current_user.role != UserRole.DOCTOR:
         raise HTTPException(status_code=403, detail="Not authorized")
         
    plan = await db.medicine_plans.find_one({"patient_id": patient_id})
    if not plan:
        raise HTTPException(status_code=404, detail="No medicine plan found")
    return plan
