
from pydantic import BaseModel, Field
from typing import List, Optional, Any
from datetime import datetime

class DailyLogItem(BaseModel):
    item_type: str # "meal" or "medicine"
    name: str
    status: str # "taken", "skipped"
    time: datetime = Field(default_factory=datetime.utcnow)
    calories: Optional[float] = 0.0

class DailyLog(BaseModel):
    patient_id: str
    date: str # YYYY-MM-DD
    items: List[DailyLogItem] = []
    water_ml: int = 0
    steps: int = 0

class FoodItem(BaseModel):
    name: str
    calories: Optional[float] = None
    image_url: Optional[str] = None
    brand: Optional[str] = None
