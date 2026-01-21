"""
Socket.IO Event Handlers for Real-Time Chat
"""
import socketio
from loguru import logger
from .manager import (
    sio, 
    connect_user, 
    disconnect_user, 
    join_chat_room,
    send_message,
    broadcast_typing,
    mark_message_read
)
from app.core.database import get_database
from bson import ObjectId
from datetime import datetime


@sio.event
async def connect(sid, environ, auth):
    """Handle client connection"""
    logger.info(f"Client connecting: {sid}")
    logger.info(f"Auth data received: {auth}")
    
    # Extract token from auth
    if not auth or 'token' not in auth:
        logger.warning(f"Unauthorized connection attempt: {sid} - No token provided")
        logger.warning(f"Auth keys: {list(auth.keys()) if auth else 'No auth'}")
        raise ConnectionRefusedError('Authentication required')
    
    try:
        # Verify JWT token
        from app.core.security import verify_token
        logger.info(f"Attempting to verify token for {sid}")
        token_data = verify_token(auth['token'])
        logger.info(f"Token decoded successfully: {token_data}")
        user_id = token_data.get('id')
        
        if not user_id:
            logger.warning(f"Invalid token: No user_id in token")
            raise ConnectionRefusedError('Invalid token')
        
        # Register connection
        await connect_user(user_id, sid)
        
        logger.info(f"Client {sid} authenticated as user {user_id}")
        return True
        
    except Exception as e:
        logger.error(f"WebSocket authentication failed: {type(e).__name__}: {str(e)}")
        raise ConnectionRefusedError('Authentication failed')


@sio.event
async def disconnect(sid):
    """Handle client disconnection"""
    logger.info(f"Client disconnected: {sid}")
    
    # Find user_id by sid
    from .manager import active_connections
    user_id = None
    for uid, session_id in active_connections.items():
        if session_id == sid:
            user_id = uid
            break
    
    if user_id:
        await disconnect_user(user_id)


@sio.event
async def join_room(sid, data):
    """Join a chat room with another user"""
    user_id = data.get('user_id')
    other_user_id = data.get('other_user_id')
    
    if not user_id or not other_user_id:
        return {'status': 'error', 'message': 'Missing user IDs'}
    
    await join_chat_room(user_id, other_user_id, sid)
    
    return {'status': 'success', 'message': f'Joined room with {other_user_id}'}


@sio.event
async def send_chat_message(sid, data):
    """Send a real-time chat message"""
    sender_id = data.get('sender_id')
    receiver_id = data.get('receiver_id')
    content = data.get('content')
    
    if not all([sender_id, receiver_id, content]):
        return {'status': 'error', 'message': 'Missing required fields'}
    
    # Save message to database
    db = await get_database()
    message = {
        'sender_id': sender_id,
        'receiver_id': receiver_id,
        'content': content,
        'timestamp': datetime.utcnow(),
        'read': False
    }
    
    result = await db.messages.insert_one(message)
    message['_id'] = str(result.inserted_id)
    message['id'] = str(result.inserted_id)
    message['timestamp'] = message['timestamp'].isoformat()
    
    # Broadcast via WebSocket
    await send_message(sender_id, receiver_id, message)
    
    logger.info(f"Message sent from {sender_id} to {receiver_id}")
    
    return {'status': 'success', 'message_id': str(result.inserted_id)}


@sio.event
async def typing_indicator(sid, data):
    """Handle typing indicator"""
    user_id = data.get('user_id')
    other_user_id = data.get('other_user_id')
    is_typing = data.get('is_typing', False)
    
    if not user_id or not other_user_id:
        return {'status': 'error'}
    
    await broadcast_typing(user_id, other_user_id, is_typing)
    
    return {'status': 'success'}


@sio.event
async def mark_read(sid, data):
    """Mark message as read"""
    sender_id = data.get('sender_id')
    receiver_id = data.get('receiver_id')
    message_id = data.get('message_id')
    
    if not all([sender_id, receiver_id, message_id]):
        return {'status': 'error'}
    
    # Update in database
    db = await get_database()
    await db.messages.update_one(
        {'_id': ObjectId(message_id)},
        {'$set': {'read': True}}
    )
    
    # Broadcast read receipt
    await mark_message_read(sender_id, receiver_id, message_id)
    
    return {'status': 'success'}


@sio.event
async def get_online_status(sid, data):
    """Get online status of specific users"""
    user_ids = data.get('user_ids', [])
    
    from .manager import is_user_online
    
    status = {
        user_id: is_user_online(user_id)
        for user_id in user_ids
    }
    
    return {' status': 'success', 'online_status': status}
