

from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query
from motor.motor_asyncio import AsyncIOMotorDatabase
from app.core.database import get_database
from app.models.user import UserResponse, UserRole
from app.models.extras import Message, MessageCreate, Recipe, RecipeCreate
from app.core.deps import get_current_user
from datetime import datetime
from pydantic import BaseModel
from bson import ObjectId

router = APIRouter()

class ChatContact(BaseModel):
    user_id: str
    full_name: str
    role: str
    last_message: Optional[str] = None
    last_message_time: Optional[datetime] = None
    unread_count: int = 0

# --- CHAT ---

@router.get("/chat/contacts", response_model=List[ChatContact])
async def get_chat_contacts(
    current_user: UserResponse = Depends(get_current_user),
    db: AsyncIOMotorDatabase = Depends(get_database)
):
    """Get list of users the current user has chatted with"""
    # Find all messages where current user is sender or receiver
    messages = await db.messages.find({
        "$or": [
            {"sender_id": current_user.id},
            {"receiver_id": current_user.id}
        ]
    }).sort("timestamp", -1).to_list(length=1000)
    
    # Extract unique contact IDs
    contact_ids = set()
    for msg in messages:
        if msg["sender_id"] != current_user.id:
            contact_ids.add(msg["sender_id"])
        if msg["receiver_id"] != current_user.id:
            contact_ids.add(msg["receiver_id"])
    
    # Fetch user details and last message for each contact
    contacts = []
    for contact_id in contact_ids:
        user = await db.users.find_one({"_id": ObjectId(contact_id)})
        if not user:
            continue
            
        # Get last message with this contact
        last_msg = await db.messages.find_one(
            {
                "$or": [
                    {"sender_id": current_user.id, "receiver_id": contact_id},
                    {"sender_id": contact_id, "receiver_id": current_user.id}
                ]
            },
            sort=[("timestamp", -1)]
        )
        
        contacts.append(ChatContact(
            user_id=str(user["_id"]),
            full_name=user.get("full_name", "Unknown"),
            role=user.get("role", "patient"),
            last_message=last_msg.get("content", "") if last_msg else None,
            last_message_time=last_msg.get("timestamp") if last_msg else None,
            unread_count=0  # Can implement unread logic later
        ))
    
    # Sort by last message time
    contacts.sort(key=lambda x: x.last_message_time or datetime.min, reverse=True)
    
    return contacts

# --- CHAT ---

@router.post("/chat/send", response_model=Message)
async def send_message(
    msg: MessageCreate,
    current_user: UserResponse = Depends(get_current_user),
    db: AsyncIOMotorDatabase = Depends(get_database)
):
    # Check if users have accepted consultation
    consultation = await db.consultation_requests.find_one({
        "$or": [
            {"patient_id": str(current_user.id), "doctor_id": msg.receiver_id, "status": "accepted"},
            {"patient_id": msg.receiver_id, "doctor_id": str(current_user.id), "status": "accepted"}
        ]
    })
    
    if not consultation:
        raise HTTPException(status_code=403, detail="Cannot send message. Consultation request must be accepted first.")

    message_data = {
        "sender_id": str(current_user.id),
        "receiver_id": msg.receiver_id,
        "content": msg.content,
        "timestamp": datetime.utcnow()
    }
    await db.messages.insert_one(message_data)
    return message_data

@router.get("/chat/{other_user_id}", response_model=List[Message])
async def get_chat_history(
    other_user_id: str,
    current_user: UserResponse = Depends(get_current_user),
    db: AsyncIOMotorDatabase = Depends(get_database)
):
    # Get messages between current_user and other_user_id
    cursor = db.messages.find({
        "$or": [
            {"sender_id": str(current_user.id), "receiver_id": other_user_id},
            {"sender_id": other_user_id, "receiver_id": str(current_user.id)}
        ]
    }).sort("timestamp", 1)
    
    messages = await cursor.to_list(length=1000)
    return messages

# --- RECIPES ---

@router.post("/recipes", response_model=Recipe)
async def create_recipe(
    recipe: RecipeCreate,
    current_user: UserResponse = Depends(get_current_user),
    db: AsyncIOMotorDatabase = Depends(get_database)
):
    if current_user.role != UserRole.DOCTOR:
        raise HTTPException(status_code=403, detail="Only doctors can create recipes")
    
    recipe_dict = recipe.dict()
    recipe_dict["doctor_id"] = str(current_user.id)
    
    new_recipe = await db.recipes.insert_one(recipe_dict)
    recipe_dict["_id"] = str(new_recipe.inserted_id)
    return recipe_dict

@router.get("/recipes", response_model=List[Recipe])
async def get_recipes(
    db: AsyncIOMotorDatabase = Depends(get_database)
):
    # Return all recipes (public) or maybe filter?
    recipes = await db.recipes.find().to_list(length=100)
    # Convert _id to string
    for r in recipes:
        r["_id"] = str(r["_id"])
    return recipes
