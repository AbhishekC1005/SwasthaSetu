/**
 * Custom React Hook for Socket.IO WebSocket Connection
 * 
 * Manages real-time communication including:
 * - Connection/disconnection
 * - Message sending/receiving
 * - Typing indicators
 * - Online status
 */
import { useEffect, useRef, useState } from 'react';
import { io, Socket } from 'socket.io-client';
import { useAuth } from '../context/AuthContext';

const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || 'http://localhost:8000';

interface Message {
    id: string;
    sender_id: string;
    receiver_id: string;
    content: string;
    timestamp: string;
    read: boolean;
}

interface UseSocketReturn {
    socket: Socket | null;
    isConnected: boolean;
    sendMessage: (receiverId: string, content: string) => void;
    sendTypingIndicator: (receiverId: string, isTyping: boolean) => void;
    markRead: (senderId: string, messageId: string) => void;
    joinRoom: (otherUserId: string) => void;
    onlineUsers: Set<string>;
}

export const useSocket = (): UseSocketReturn => {
    const { user } = useAuth();
    const [socket, setSocket] = useState<Socket | null>(null);
    const [isConnected, setIsConnected] = useState(false);
    const [onlineUsers, setOnlineUsers] = useState<Set<string>>(new Set());
    const socketRef = useRef<Socket | null>(null);

    useEffect(() => {
        if (!user?.id) return;

        // Get JWT token from localStorage
        const token = localStorage.getItem('token');
        if (!token) return;

        // Initialize Socket.IO connection
        const newSocket = io(SOCKET_URL, {
            auth: {
                token: token,
                user_id: user.id
            },
            transports: ['websocket', 'polling'],
            reconnection: true,
            reconnectionDelay: 1000,
            reconnectionAttempts: 5
        });

        // Connection event handlers
        newSocket.on('connect', () => {
            console.log('✅ Socket.IO connected');
            setIsConnected(true);
        });

        newSocket.on('disconnect', () => {
            console.log('❌ Socket.IO disconnected');
            setIsConnected(false);
        });

        newSocket.on('connect_error', (error) => {
            console.error('Socket.IO connection error:', error);
            setIsConnected(false);
        });

        // User status updates
        newSocket.on('user_status', (data: { user_id: string; status: string }) => {
            setOnlineUsers(prev => {
                const updated = new Set(prev);
                if (data.status === 'online') {
                    updated.add(data.user_id);
                } else {
                    updated.delete(data.user_id);
                }
                return updated;
            });
        });

        socketRef.current = newSocket;
        setSocket(newSocket);

        // Cleanup on unmount
        return () => {
            newSocket.close();
        };
    }, [user?.id]);

    const sendMessage = (receiverId: string, content: string) => {
        if (!socket || !user?.id) return;

        socket.emit('send_chat_message', {
            sender_id: user.id,
            receiver_id: receiverId,
            content
        });
    };

    const sendTypingIndicator = (receiverId: string, isTyping: boolean) => {
        if (!socket || !user?.id) return;

        socket.emit('typing_indicator', {
            user_id: user.id,
            other_user_id: receiverId,
            is_typing: isTyping
        });
    };

    const markRead = (senderId: string, messageId: string) => {
        if (!socket || !user?.id) return;

        socket.emit('mark_read', {
            sender_id: senderId,
            receiver_id: user.id,
            message_id: messageId
        });
    };

    const joinRoom = (otherUserId: string) => {
        if (!socket || !user?.id) return;

        socket.emit('join_room', {
            user_id: user.id,
            other_user_id: otherUserId
        });
    };

    return {
        socket,
        isConnected,
        sendMessage,
        sendTypingIndicator,
        markRead,
        joinRoom,
        onlineUsers
    };
};
