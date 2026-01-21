
from pydantic import BaseModel, Field
from typing import List, Optional
from datetime import datetime
from bson import ObjectId

class MealItem(BaseModel):
    name: str # e.g., "Oats"
    quantity: str # e.g., "1 bowl"
    calories: Optional[float] = None

class Meal(BaseModel):
    time: str # e.g., "Breakfast"
    items: List[MealItem]
    notes: Optional[str] = None

class DietPlan(BaseModel):
    patient_id: str
    doctor_id: str
    meals: List[Meal]
    updated_at: datetime = Field(default_factory=datetime.utcnow)

class Medicine(BaseModel):
    name: str
    dosage: str # e.g., "500mg"
    frequency: str # e.g., "Morning, Night"
    instructions: Optional[str] = None # e.g., "After food"

class MedicinePlan(BaseModel):
    patient_id: str
    doctor_id: str
    medicines: List[Medicine]
    updated_at: datetime = Field(default_factory=datetime.utcnow)
