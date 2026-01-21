"""
WebSocket Manager for Real-Time Chat

Manages Socket.IO connections, rooms, and real-time messaging.
"""
import socketio
from typing import Dict, Set
from loguru import logger

# Create Socket.IO server
sio = socketio.AsyncServer(
    async_mode='asgi',
    cors_allowed_origins='*',  # Configure based on CORS settings
    logger=True,
    engineio_logger=True
)

# Track active connections
# Format: {user_id: sid}
active_connections: Dict[str, str] = {}

# Track user rooms (doctor-patient pairs)
# Format: {room_id: set(user_id1, user_id2)}
chat_rooms: Dict[str, Set[str]] = {}


async def connect_user(user_id: str, sid: str):
    """Register a user connection"""
    active_connections[user_id] = sid
    logger.info(f"User {user_id} connected with session {sid}")
    
    # Broadcast online status to relevant users
    await broadcast_status(user_id, 'online')


async def disconnect_user(user_id: str):
    """Remove a user connection"""
    if user_id in active_connections:
        del active_connections[user_id]
        logger.info(f"User {user_id} disconnected")
        
        # Broadcast offline status
        await broadcast_status(user_id, 'offline')


async def join_chat_room(user_id: str, other_user_id: str, sid: str):
    """Join a chat room with another user"""
    # Create room ID (consistent ordering)
    room_id = get_room_id(user_id, other_user_id)
    
    # Add to Socket.IO room
    await sio.enter_room(sid, room_id)
    
    # Track room membership
    if room_id not in chat_rooms:
        chat_rooms[room_id] = set()
    chat_rooms[room_id].add(user_id)
    
    logger.info(f"User {user_id} joined room {room_id}")


async def send_message(sender_id: str, receiver_id: str, message_data: dict):
    """Send a message to a specific user"""
    room_id = get_room_id(sender_id, receiver_id)
    
    # Broadcast to the room
    await sio.emit('new_message', message_data, room=room_id)
    logger.info(f"Message sent in room {room_id}")


async def broadcast_typing(user_id: str, other_user_id: str, is_typing: bool):
    """Broadcast typing indicator"""
    room_id = get_room_id(user_id, other_user_id)
    
    await sio.emit('typing', {
        'user_id': user_id,
        'is_typing': is_typing
    }, room=room_id, skip_sid=active_connections.get(user_id))


async def broadcast_status(user_id: str, status: str):
    """Broadcast user online/offline status to all connected users in their rooms"""
    # Find all rooms this user is part of
    user_rooms = [room_id for room_id, members in chat_rooms.items() if user_id in members]
    
    for room_id in user_rooms:
        await sio.emit('user_status', {
            'user_id': user_id,
            'status': status
        }, room=room_id)


async def mark_message_read(sender_id: str, receiver_id: str, message_id: str):
    """Send read receipt"""
    room_id = get_room_id(sender_id, receiver_id)
    
    await sio.emit('message_read', {
        'message_id': message_id,
        'read_by': receiver_id
    }, room=room_id)


def get_room_id(user_id1: str, user_id2: str) -> str:
    """Generate consistent room ID for two users"""
    return '_'.join(sorted([user_id1, user_id2]))


def is_user_online(user_id: str) -> bool:
    """Check if a user is currently online"""
    return user_id in active_connections


def get_online_users() -> Set[str]:
    """Get all currently online users"""
    return set(active_connections.keys())
