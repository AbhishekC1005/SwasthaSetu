
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File
from motor.motor_asyncio import AsyncIOMotorDatabase
from app.core.database import get_database
from app.models.user import UserResponse, UserRole
from app.core.deps import get_current_user
from datetime import datetime
from typing import List, Optional
from pydantic import BaseModel
from bson import ObjectId

router = APIRouter()

class DashboardStats(BaseModel):
    calories_consumed: int
    calories_goal: int = 2000
    water_ml: int
    water_goal: int = 2500
    steps: int
    steps_goal: int = 10000

class ScheduleItem(BaseModel):
    id: str # unique id for the item (e.g., "meal-0", "med-0")
    title: str
    subtitle: str
    time: str
    type: str # "meal" or "medicine"
    status: str # "pending", "completed", "skipped"
    calories: Optional[int] = 0

class DashboardResponse(BaseModel):
    stats: DashboardStats
    schedule: List[ScheduleItem]
    insight: Optional[str] = "Keep up the good work!"

@router.get("/overview", response_model=DashboardResponse)
async def get_patient_overview(
    current_user: UserResponse = Depends(get_current_user),
    db: AsyncIOMotorDatabase = Depends(get_database)
):
    today = datetime.utcnow().strftime("%Y-%m-%d")
    
    # 1. Fetch Plans
    diet_plan = await db.diet_plans.find_one({"patient_id": str(current_user.id)})
    med_plan = await db.medicine_plans.find_one({"patient_id": str(current_user.id)})
    
    # 2. Fetch Today's Logs
    daily_log = await db.daily_logs.find_one({"patient_id": str(current_user.id), "date": today})
    logged_items = daily_log.get("items", []) if daily_log else []
    water_ml = daily_log.get("water_ml", 0) if daily_log else 0
    steps = daily_log.get("steps", 0) if daily_log else 0
    
    # Helper to check status
    def get_log_entry(name, item_type):
        for item in logged_items:
            if item.get("name") == name and item.get("item_type") == item_type:
                return item
        return None

    schedule = []
    total_calories = 0
    processed_names = set()

    # 3. Process Diet Plan
    if diet_plan:
        for i, meal in enumerate(diet_plan.get("meals", [])):
            meal_name = meal.get("time", f"Meal {i+1}")
            processed_names.add(meal_name)
            
            # Calculate calories for this meal from Plan
            plan_cals = 0 
            for item in meal.get("items", []):
                 plan_cals += float(item.get("calories") or 0)
            
            log_entry = get_log_entry(meal_name, "meal")
            status = log_entry.get("status", "pending") if log_entry else "pending"
            
            # If completed, use calories from Plan (since we trust Plan) or Log if available
            if status == "completed":
                total_calories += plan_cals

            schedule.append({
                "id": f"meal-{i}",
                "title": meal_name,
                "subtitle": ", ".join([item["name"] for item in meal.get("items", [])]),
                "time": "Scheduled",
                "type": "meal",
                "status": status,
                "calories": int(plan_cals)
            })

    # 4. Process Medicine Plan
    if med_plan:
        for i, med in enumerate(med_plan.get("medicines", [])):
            med_name = med.get("name")
            processed_names.add(med_name)
            
            log_entry = get_log_entry(med_name, "medicine")
            status = log_entry.get("status", "pending") if log_entry else "pending"
            
            schedule.append({
                "id": f"med-{i}",
                "title": f"Medication - {med_name}",
                "subtitle": f"{med.get('dosage')} • {med.get('instructions') or 'Take as prescribed'}",
                "time": med.get("frequency", "Daily"),
                "type": "medicine",
                "status": status,
                "calories": 0
            })

    # 5. Process Ad-hoc Logged Items (e.g. from Food Search)
    for i, item in enumerate(logged_items):
        name = item.get("name")
        item_type = item.get("item_type")
        status = item.get("status")
        
        # If it's a meal and NOT in processed names (Plan), or just an extra 'meal' entry
        # Note: Name collision with Plan is handled above (we consumed it). 
        # But if FoodSearch added "Apple", and "Apple" is not a Plan Meal Name (usually "Breakfast"), it's distinct.
        if name not in processed_names and item_type == "meal":
             cals = item.get("calories", 0)
             if status == "completed":
                 total_calories += cals
                 
             schedule.append({
                "id": f"adhoc-{i}",
                "title": name,
                "subtitle": "Logged Food",
                "time": "Ad-hoc",
                "type": "meal",
                "status": status,
                "calories": int(cals)
            })

    return {
        "stats": {
            "calories_consumed": int(total_calories),
            "water_ml": water_ml,
            "steps": steps
        },
        "schedule": schedule
    }

@router.post("/action/water")
async def log_water(
    amount_ml: int = 250,
    current_user: UserResponse = Depends(get_current_user),
    db: AsyncIOMotorDatabase = Depends(get_database)
):
    today = datetime.utcnow().strftime("%Y-%m-%d")
    await db.daily_logs.update_one(
        {"patient_id": str(current_user.id), "date": today},
        {"$inc": {"water_ml": amount_ml}},
        upsert=True
    )
    return {"status": "ok", "message": f"Added {amount_ml}ml water"}

class ToggleItemRequest(BaseModel):
    item_type: str # "meal" or "medicine"
    name: str
    status: str = "completed"
    calories: Optional[float] = 0.0

@router.post("/action/toggle")
async def toggle_item(
    request: ToggleItemRequest,
    current_user: UserResponse = Depends(get_current_user),
    db: AsyncIOMotorDatabase = Depends(get_database)
):
    today = datetime.utcnow().strftime("%Y-%m-%d")
    
    # Remove existing entry for this item if any (to avoid duplicates/conflict status)
    await db.daily_logs.update_one(
        {"patient_id": str(current_user.id), "date": today},
        {"$pull": {"items": {"name": request.name, "item_type": request.item_type}}}
    )

    if request.status == "completed":
        await db.daily_logs.update_one(
            {"patient_id": str(current_user.id), "date": today},
            {"$push": {"items": {
                "item_type": request.item_type,
                "name": request.name,
                "status": request.status,
                "calories": request.calories,
                "time": datetime.utcnow()
            }}},
            upsert=True
        )
    
    return {"status": "ok", "message": f"Marked {request.name} as {request.status}"}

class ProfileUpdate(BaseModel):
    full_name: Optional[str] = None
    age: Optional[int] = None
    gender: Optional[str] = None
    height: Optional[float] = None
    weight: Optional[float] = None
    phone: Optional[str] = None

@router.put("/profile")
async def update_profile(
    profile_data: ProfileUpdate,
    current_user: UserResponse = Depends(get_current_user),
    db: AsyncIOMotorDatabase = Depends(get_database)
):
    update_data = {k: v for k, v in profile_data.dict().items() if v is not None}
    
    if not update_data:
         return current_user

    await db.users.update_one(
        {"_id": ObjectId(current_user.id)},
        {"$set": update_data}
    )
    
    # Return updated user
    updated_user = await db.users.find_one({"_id": ObjectId(current_user.id)})
    return UserResponse(**updated_user)

@router.get("/profile", response_model=UserResponse)
async def get_profile(
    current_user: UserResponse = Depends(get_current_user)
):
    return current_user

@router.get("/doctors/search", response_model=List[UserResponse])
async def search_doctors(
    query: str = "",
    db: AsyncIOMotorDatabase = Depends(get_database),
    current_user: UserResponse = Depends(get_current_user)
):
    # Case-insensitive search for doctors by name
    # Ensure to index usually, but for small scale this regex is fine
    filter_query = {
        "role": UserRole.DOCTOR,
        "full_name": {"$regex": query, "$options": "i"}
    }
    cursor = db.users.find(filter_query).limit(20)
    doctors = await cursor.to_list(length=20)
    return [UserResponse(**doc) for doc in doctors]

@router.get("/doctors/{doctor_id}", response_model=UserResponse)
async def get_doctor_public_profile(
    doctor_id: str,
    db: AsyncIOMotorDatabase = Depends(get_database),
    current_user: UserResponse = Depends(get_current_user)
):
    # Fetch doctor details
    try:
        doc_obj_id = ObjectId(doctor_id)
    except:
        raise HTTPException(status_code=400, detail="Invalid ID format")

    doctor = await db.users.find_one({"_id": doc_obj_id, "role": UserRole.DOCTOR})
    if not doctor:
        raise HTTPException(status_code=404, detail="Doctor not found")
    
    return UserResponse(**doctor)

@router.post("/action/upload")
async def upload_document(
    file: UploadFile = File(...),
    current_user: UserResponse = Depends(get_current_user),
    db: AsyncIOMotorDatabase = Depends(get_database)
):
    from app.utils.file_upload import upload_medical_document
    
    try:
        # Upload to Cloudinary
        upload_result = await upload_medical_document(
            file=file,
            patient_id=str(current_user.id),
            document_type="medical"
        )
        
        doc_entry = {
            "name": upload_result["original_filename"],
            "url": upload_result["url"],
            "public_id": upload_result["public_id"],
            "date": datetime.utcnow().strftime("%Y-%m-%d %H:%M:%S")
        }
        
        # Update user profile
        await db.users.update_one(
            {"_id": ObjectId(current_user.id)},
            {"$push": {"documents": doc_entry}}
        )
        
        return {"status": "ok", "document": doc_entry}
        
    except HTTPException as e:
        raise e
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Upload failed: {str(e)}")

@router.delete("/action/delete-document")
async def delete_document(
    public_id: str,
    current_user: UserResponse = Depends(get_current_user),
    db: AsyncIOMotorDatabase = Depends(get_database)
):
    from app.utils.file_upload import delete_file
    
    try:
        # Find the document in user's profile
        user = await db.users.find_one({"_id": ObjectId(current_user.id)})
        if not user:
            raise HTTPException(status_code=404, detail="User not found")
        
        documents = user.get("documents", [])
        doc_to_delete = None
        
        for doc in documents:
            if doc.get("public_id") == public_id:
                doc_to_delete = doc
                break
        
        if not doc_to_delete:
            raise HTTPException(status_code=404, detail="Document not found")
        
        # Determine resource type from public_id or doc metadata
        resource_type = "raw"  # Default for PDFs/documents
        if public_id and any(ext in public_id.lower() for ext in ['.jpg', '.jpeg', '.png', '.webp']):
            resource_type = "image"
        
        # Delete from Cloudinary
        await delete_file(public_id, resource_type=resource_type)
        
        # Remove from database
        await db.users.update_one(
            {"_id": ObjectId(current_user.id)},
            {"$pull": {"documents": {"public_id": public_id}}}
        )
        
        return {"status": "ok", "message": "Document deleted successfully"}
        
    except HTTPException as e:
        raise e
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Delete failed: {str(e)}")


