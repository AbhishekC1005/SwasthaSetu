"""
Chat Router - REST API for doctor-patient messaging
"""
from fastapi import APIRouter, Depends, HTTPException
from motor.motor_asyncio import AsyncIOMotorDatabase
from app.core.database import get_database
from app.models.user import UserResponse
from app.core.deps import get_current_user
from pydantic import BaseModel
from typing import Optional, List
from datetime import datetime
from bson import ObjectId


router = APIRouter(prefix="/chat", tags=["chat"])


class SendMessageRequest(BaseModel):
    receiver_id: str
    message: str
    message_type: str = "text"


class MessageResponse(BaseModel):
    id: str
    sender_id: str
    sender_name: str
    receiver_id: str
    receiver_name: str
    message: str
    message_type: str
    read: bool
    created_at: str


class ConversationResponse(BaseModel):
    contact_id: str
    contact_name: str
    contact_role: str
    contact_avatar: Optional[str] = None
    last_message: str
    last_message_time: str
    unread_count: int


def serialize_message(msg: dict) -> dict:
    return {
        "id": str(msg["_id"]),
        "sender_id": str(msg.get("sender_id", "")),
        "sender_name": msg.get("sender_name", "Unknown"),
        "receiver_id": str(msg.get("receiver_id", "")),
        "receiver_name": msg.get("receiver_name", "Unknown"),
        "message": msg.get("message", ""),
        "message_type": msg.get("message_type", "text"),
        "read": msg.get("read", False),
        "created_at": msg.get("created_at", datetime.utcnow()).isoformat() if isinstance(msg.get("created_at"), datetime) else str(msg.get("created_at", ""))
    }


@router.post("/send")
async def send_message(
    req: SendMessageRequest,
    current_user: UserResponse = Depends(get_current_user),
    db: AsyncIOMotorDatabase = Depends(get_database)
):
    """Send a message to another user"""
    receiver = await db.users.find_one({"_id": ObjectId(req.receiver_id)})
    if not receiver:
        raise HTTPException(status_code=404, detail="Receiver not found")

    msg_doc = {
        "sender_id": current_user.id,
        "sender_name": current_user.full_name,
        "receiver_id": req.receiver_id,
        "receiver_name": receiver.get("full_name", "Unknown"),
        "message": req.message,
        "message_type": req.message_type,
        "read": False,
        "created_at": datetime.utcnow()
    }

    result = await db.messages.insert_one(msg_doc)
    msg_doc["_id"] = result.inserted_id

    return serialize_message(msg_doc)


@router.get("/conversations")
async def get_conversations(
    current_user: UserResponse = Depends(get_current_user),
    db: AsyncIOMotorDatabase = Depends(get_database)
):
    """Get all conversations for the current user"""
    pipeline = [
        {
            "$match": {
                "$or": [
                    {"sender_id": current_user.id},
                    {"receiver_id": current_user.id}
                ]
            }
        },
        {"$sort": {"created_at": -1}},
        {
            "$group": {
                "_id": {
                    "$cond": [
                        {"$eq": ["$sender_id", current_user.id]},
                        "$receiver_id",
                        "$sender_id"
                    ]
                },
                "last_message": {"$first": "$message"},
                "last_message_time": {"$first": "$created_at"},
                "contact_name": {
                    "$first": {
                        "$cond": [
                            {"$eq": ["$sender_id", current_user.id]},
                            "$receiver_name",
                            "$sender_name"
                        ]
                    }
                },
                "unread_count": {
                    "$sum": {
                        "$cond": [
                            {
                                "$and": [
                                    {"$eq": ["$receiver_id", current_user.id]},
                                    {"$eq": ["$read", False]}
                                ]
                            },
                            1,
                            0
                        ]
                    }
                }
            }
        },
        {"$sort": {"last_message_time": -1}}
    ]

    conversations = await db.messages.aggregate(pipeline).to_list(length=50)

    result = []
    for conv in conversations:
        contact_id = conv["_id"]
        contact = await db.users.find_one({"_id": ObjectId(contact_id)})
        result.append({
            "contact_id": contact_id,
            "contact_name": conv.get("contact_name", "Unknown"),
            "contact_role": contact.get("role", "unknown") if contact else "unknown",
            "contact_avatar": contact.get("profile_picture", None) if contact else None,
            "last_message": conv.get("last_message", ""),
            "last_message_time": conv["last_message_time"].isoformat() if isinstance(conv.get("last_message_time"), datetime) else str(conv.get("last_message_time", "")),
            "unread_count": conv.get("unread_count", 0)
        })

    return result


@router.get("/messages/{contact_id}")
async def get_messages(
    contact_id: str,
    current_user: UserResponse = Depends(get_current_user),
    db: AsyncIOMotorDatabase = Depends(get_database)
):
    """Get messages between current user and a contact"""
    messages = await db.messages.find({
        "$or": [
            {"sender_id": current_user.id, "receiver_id": contact_id},
            {"sender_id": contact_id, "receiver_id": current_user.id}
        ]
    }).sort("created_at", 1).to_list(length=200)

    # Mark as read
    await db.messages.update_many(
        {"sender_id": contact_id, "receiver_id": current_user.id, "read": False},
        {"$set": {"read": True}}
    )

    return [serialize_message(m) for m in messages]


@router.get("/unread-count")
async def get_unread_count(
    current_user: UserResponse = Depends(get_current_user),
    db: AsyncIOMotorDatabase = Depends(get_database)
):
    """Get total unread message count"""
    count = await db.messages.count_documents({
        "receiver_id": current_user.id,
        "read": False
    })
    return {"unread_count": count}
