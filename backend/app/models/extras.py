
from pydantic import BaseModel, Field
from typing import List, Optional
from datetime import datetime

class Message(BaseModel):
    sender_id: str
    receiver_id: str
    content: str
    timestamp: datetime = Field(default_factory=datetime.utcnow)

class MessageCreate(BaseModel):
    receiver_id: str
    content: str

class Recipe(BaseModel):
    id: Optional[str] = Field(None, alias="_id")
    doctor_id: str
    title: str
    ingredients: List[str]
    instructions: str
    image_url: Optional[str] = None

class RecipeCreate(BaseModel):
    title: str
    ingredients: List[str]
    instructions: str
    image_url: Optional[str] = None
