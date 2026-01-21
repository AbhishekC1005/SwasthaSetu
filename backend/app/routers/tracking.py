
import httpx
from typing import List
from fastapi import APIRouter, Depends, HTTPException, Query
from motor.motor_asyncio import AsyncIOMotorDatabase
from app.core.database import get_database
from app.models.user import UserResponse, UserRole
from app.models.tracking import DailyLog, DailyLogItem
from app.core.deps import get_current_user
from datetime import datetime

router = APIRouter()

# --- TRACKING ---

@router.post("/tracking/log", response_model=DailyLog)
async def log_daily_activity(
    log_item: DailyLogItem,
    current_user: UserResponse = Depends(get_current_user),
    db: AsyncIOMotorDatabase = Depends(get_database)
):
    today = datetime.utcnow().strftime("%Y-%m-%d")
    
    # Upsert daily log
    await db.daily_logs.update_one(
        {"patient_id": str(current_user.id), "date": today},
        {"$push": {"items": log_item.dict()}},
        upsert=True
    )
    
    log = await db.daily_logs.find_one({"patient_id": str(current_user.id), "date": today})
    return DailyLog(**log)

@router.get("/tracking/history/{patient_id}", response_model=List[DailyLog])
async def get_tracking_history(
    patient_id: str,
    current_user: UserResponse = Depends(get_current_user),
    db: AsyncIOMotorDatabase = Depends(get_database)
):
    if current_user.role != UserRole.DOCTOR and current_user.id != patient_id:
        raise HTTPException(status_code=403, detail="Not authorized")
        
    logs = await db.daily_logs.find({"patient_id": patient_id}).sort("date", -1).to_list(length=30)
    return [DailyLog(**l) for l in logs]

# --- FOOD BARCODE SEARCH ---

@router.get("/food/search")
async def search_food(
    barcode: str = Query(..., description="Barcode number"),
    current_user: UserResponse = Depends(get_current_user)
):
    # Call OpenFoodFacts API
    url = f"https://world.openfoodfacts.org/api/v0/product/{barcode}.json"
    async with httpx.AsyncClient() as client:
        resp = await client.get(url)
        if resp.status_code != 200:
             raise HTTPException(status_code=404, detail="Product not found upstream")
        
        data = resp.json()
        if data.get("status") != 1:
             raise HTTPException(status_code=404, detail="Product not found")
        
        product = data["product"]
        return {
            "name": product.get("product_name", "Unknown"),
            "brand": product.get("brands", "Unknown"),
            "image_url": product.get("image_url"),
            "calories": product.get("nutriments", {}).get("energy-kcal_100g", 0),
            "protein": product.get("nutriments", {}).get("proteins_100g", 0),
            "carbs": product.get("nutriments", {}).get("carbohydrates_100g", 0),
            "fat": product.get("nutriments", {}).get("fat_100g", 0),
            "fiber": product.get("nutriments", {}).get("fiber_100g", 0),
            "sugar": product.get("nutriments", {}).get("sugars_100g", 0),
            "serving_size": product.get("serving_size", "100g")
        }
