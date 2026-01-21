import React, { useState, useEffect, useRef } from 'react';
import api from '../api';
import { useAuth } from '../context/AuthContext';
import { useParams } from 'react-router-dom';
import { Send, MoreVertical, Search, Paperclip, Smile, Mic, MessageSquare } from 'lucide-react';
import type { Message, ChatContact } from '../types';
import { useSocket } from '../hooks/useSocket';

const Chat: React.FC = () => {
    const { user } = useAuth();
    const { otherUserId } = useParams<{ otherUserId: string }>();
    const [messages, setMessages] = useState<Message[]>([]);
    const [newMessage, setNewMessage] = useState('');
    const messagesEndRef = useRef<HTMLDivElement>(null);
    const [targetId, setTargetId] = useState<string | null>(otherUserId || null);
    const [contacts, setContacts] = useState<ChatContact[]>([]);
    const [selectedContact, setSelectedContact] = useState<ChatContact | null>(null);
    const [isTyping, setIsTyping] = useState(false);
    const typingTimeoutRef = useRef<number | null>(null);

    // WebSocket connection
    const { socket, isConnected, sendMessage, sendTypingIndicator, joinRoom, onlineUsers } = useSocket();

    // Fetch chat contacts
    useEffect(() => {
        const fetchContacts = async () => {
            try {
                const res = await api.get('/chat/contacts');
                setContacts(res.data);

                // If no targetId set and user is patient with assigned doctor, set it
                if (!targetId && user?.role === 'patient') {
                    const doctorId = user.doctor_id;
                    if (doctorId) {
                        setTargetId(doctorId);
                        // Find doctor in contacts or create placeholder
                        const doctorContact = res.data.find((c: ChatContact) => c.user_id === doctorId);
                        if (doctorContact) setSelectedContact(doctorContact);
                    }
                }
            } catch (err) {
                console.error("Failed to fetch contacts", err);
            }
        };
        fetchContacts();
    }, [user]);

    useEffect(() => {
        if (otherUserId) {
            setTargetId(otherUserId);
            // Find contact info
            const contact = contacts.find(c => c.user_id === otherUserId);
            if (contact) setSelectedContact(contact);
        } else if (user?.role === 'patient') {
            const doctorId = user.doctor_id;
            if (doctorId) setTargetId(doctorId);
        }
    }, [user, otherUserId, contacts]);

    // Join WebSocket room when target user changes
    useEffect(() => {
        if (targetId && socket) {
            joinRoom(targetId);
        }
    }, [targetId, socket, joinRoom]);

    // Load initial messages via REST API
    useEffect(() => {
        if (!targetId) return;

        const fetchMessages = async () => {
            try {
                const res = await api.get(`/chat/${targetId}`);
                setMessages(res.data);
            } catch (err) {
                console.error(err);
            }
        };

        fetchMessages();
    }, [targetId]);

    // Listen for real-time messages via WebSocket
    useEffect(() => {
        if (!socket) return;

        const handleNewMessage = (message: Message) => {
            // Only add if it's for the current conversation
            if (message.sender_id === targetId || message.receiver_id === targetId) {
                setMessages(prev => [...prev, message]);
            }
        };

        const handleTyping = (data: { user_id: string; is_typing: boolean }) => {
            if (data.user_id === targetId) {
                setIsTyping(data.is_typing);
            }
        };

        const handleMessageRead = (data: { message_id: string }) => {
            setMessages(prev =>
                prev.map(msg =>
                    msg.id === data.message_id ? { ...msg, read: true } : msg
                )
            );
        };

        socket.on('new_message', handleNewMessage);
        socket.on('typing', handleTyping);
        socket.on('message_read', handleMessageRead);

        return () => {
            socket.off('new_message', handleNewMessage);
            socket.off('typing', handleTyping);
            socket.off('message_read', handleMessageRead);
        };
    }, [socket, targetId]);

    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [messages]);

    const handleSend = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!newMessage.trim() || !targetId) return;

        // Send via WebSocket
        if (socket && isConnected) {
            sendMessage(targetId, newMessage.trim());
            setNewMessage('');
        } else {
            // Fallback to REST API if WebSocket not connected
            try {
                await api.post('/chat/send', {
                    receiver_id: targetId,
                    content: newMessage
                });
                setNewMessage('');
                // Refresh messages
                const res = await api.get(`/chat/${targetId}`);
                setMessages(res.data);
            } catch (err) {
                console.error(err);
            }
        }
    };

    const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        setNewMessage(e.target.value);

        // Send typing indicator
        if (targetId && socket) {
            sendTypingIndicator(targetId, true);

            // Clear previous timeout
            if (typingTimeoutRef.current) {
                clearTimeout(typingTimeoutRef.current);
            }

            // Stop typing indicator after 2 seconds of inactivity
            typingTimeoutRef.current = setTimeout(() => {
                sendTypingIndicator(targetId, false);
            }, 2000);
        }
    };

    const isOnline = (userId: string) => onlineUsers.has(userId);

    return (
        <div className="flex h-full bg-white overflow-hidden shadow-sm border-t border-slate-200 md:border-t-0">
            {/* Sidebar */}
            <div className="hidden md:flex flex-col w-80 border-r border-slate-200 bg-white">
                <div className="p-4 border-b border-slate-100 bg-slate-50/50">
                    <div className="flex justify-between items-center mb-4">
                        <h2 className="text-xl font-bold text-slate-800">Messages</h2>
                        <div className="flex items-center gap-2">
                            {isConnected ? (
                                <span className="text-xs text-green-600 font-medium">● Online</span>
                            ) : (
                                <span className="text-xs text-gray-400 font-medium">○ Offline</span>
                            )}
                            <button className="p-2 text-slate-400 hover:bg-slate-100 rounded-full"><MoreVertical className="w-5 h-5" /></button>
                        </div>
                    </div>
                    <div className="relative">
                        <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                        <input
                            placeholder="Search chats..."
                            className="w-full pl-9 pr-4 py-2 bg-white border border-slate-200 rounded-lg text-sm focus:ring-1 focus:ring-primary focus:border-primary outline-none"
                        />
                    </div>
                </div>

                <div className="flex-1 overflow-y-auto">
                    {contacts.length === 0 ? (
                        <div className="p-8 text-center text-slate-400">
                            <p className="text-sm">No conversations yet</p>
                            <p className="text-xs mt-2">Start chatting with your doctor</p>
                        </div>
                    ) : (
                        contacts.map(contact => (
                            <div
                                key={contact.user_id}
                                onClick={() => {
                                    setTargetId(contact.user_id);
                                    setSelectedContact(contact);
                                }}
                                className={`flex items-center gap-3 p-4 cursor-pointer hover:bg-slate-50 transition-colors ${targetId === contact.user_id ? 'bg-primary/5 border-l-4 border-primary' : ''}`}
                            >
                                <div className="relative">
                                    <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center text-primary border-2 border-white shadow-sm">
                                        <span className="font-bold text-lg">{contact.role === 'doctor' ? 'Dr' : contact.full_name.charAt(0)}</span>
                                    </div>
                                    <span className={`absolute bottom-0 right-0 w-3 h-3 border-2 border-white rounded-full ${isOnline(contact.user_id) ? 'bg-green-500' : 'bg-gray-300'}`}></span>
                                </div>
                                <div className="flex-1 min-w-0">
                                    <div className="flex justify-between items-baseline">
                                        <h3 className="font-semibold text-slate-900 truncate">{contact.full_name}</h3>
                                        <span className="text-xs text-slate-500">
                                            {contact.last_message_time ? new Date(contact.last_message_time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : ''}
                                        </span>
                                    </div>
                                    <p className="text-sm text-slate-500 truncate">
                                        {contact.last_message || "Start a conversation..."}
                                    </p>
                                </div>
                            </div>
                        ))
                    )}
                </div>
            </div>

            {/* Main Chat Area */}
            <div className="flex-1 flex flex-col bg-[#efeae2] relative h-full">
                {!targetId ? (
                    <div className="flex flex-col items-center justify-center h-full text-slate-400">
                        <div className="w-24 h-24 bg-slate-200 rounded-full flex items-center justify-center mb-4">
                            <MessageSquare className="w-12 h-12 text-slate-400" />
                        </div>
                        <h3 className="text-xl font-medium text-slate-700">Select a conversation</h3>
                        <p className="max-w-xs text-center mt-2 text-sm">Choose a contact from the sidebar to start chatting</p>
                    </div>
                ) : (
                    <>
                        {/* Chat Background Pattern */}
                        <div className="absolute inset-0 opacity-5 pointer-events-none" style={{ backgroundImage: 'radial-gradient(#4b5563 1px, transparent 1px)', backgroundSize: '20px 20px' }}></div>

                        {/* Header */}
                        <header className="bg-white border-b border-slate-200 px-6 py-3 flex items-center justify-between shadow-sm z-10">
                            <div className="flex items-center gap-4">
                                <div className="relative">
                                    <div className="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center text-primary font-bold">
                                        Dr
                                    </div>
                                    <span className={`absolute bottom-0 right-0 w-2.5 h-2.5 border-2 border-white rounded-full ${selectedContact && isOnline(selectedContact.user_id) ? 'bg-green-500' : 'bg-gray-300'}`}></span>
                                </div>
                                <div>
                                    <h2 className="font-bold text-slate-800 text-sm md:text-base leading-tight">{selectedContact?.full_name || "Select a contact"}</h2>
                                    <p className="text-xs text-slate-500">
                                        {isTyping ? 'typing...' : selectedContact && isOnline(selectedContact.user_id) ? 'Online' : 'Offline'}
                                    </p>
                                </div>
                            </div>
                            <div className="flex gap-1 md:gap-3">
                                <button className="p-2 text-slate-500 hover:bg-slate-100 rounded-full transition"><MoreVertical className="w-5 h-5" /></button>
                            </div>
                        </header>

                        {/* Messages List */}
                        <div className="flex-1 overflow-y-auto p-4 md:p-8 space-y-4 z-0">
                            {messages.length === 0 && (
                                <div className="flex justify-center my-8">
                                    <div className="bg-yellow-50 text-yellow-800 text-xs px-3 py-1 rounded shadow-sm border border-yellow-100">
                                        Messages are end-to-end encrypted. No one outside of this chat can read them.
                                    </div>
                                </div>
                            )}

                            {messages.map((msg, idx) => {
                                const isMe = msg.sender_id === user?.id;
                                return (
                                    <div key={idx} className={`flex ${isMe ? 'justify-end' : 'justify-start'} group`}>
                                        <div
                                            className={`relative max-w-[85%] md:max-w-[65%] px-4 py-2 rounded-lg shadow-sm text-sm ${isMe
                                                ? 'bg-[#dcf8c6] text-slate-900 rounded-tr-none'
                                                : 'bg-white text-slate-900 rounded-tl-none'
                                                }`}
                                        >
                                            <p className="leading-relaxed whitespace-pre-wrap">{msg.content}</p>
                                            <div className={`text-[10px] mt-1 flex items-center justify-end gap-1 ${isMe ? 'text-green-800/60' : 'text-slate-400'}`}>
                                                {new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                                {isMe && <span className="text-blue-500">{msg.read ? '✓✓' : '✓'}</span>}
                                            </div>
                                        </div>
                                    </div>
                                );
                            })}
                            <div ref={messagesEndRef} />
                        </div>

                        {/* Input Area */}
                        <div className="p-3 bg-slate-100 border-t border-slate-200 z-10">
                            <form onSubmit={handleSend} className="flex gap-2 items-center max-w-5xl mx-auto">
                                <button type="button" className="p-2 text-slate-500 hover:bg-slate-200 rounded-full transition"><Smile className="w-6 h-6" /></button>
                                <button type="button" className="p-2 text-slate-500 hover:bg-slate-200 rounded-full transition"><Paperclip className="w-5 h-5" /></button>

                                <div className="flex-1 bg-white rounded-lg border border-slate-200 flex items-center overflow-hidden focus-within:ring-1 focus-within:ring-primary focus-within:border-primary transition-all">
                                    <input
                                        value={newMessage}
                                        onChange={handleInputChange}
                                        placeholder="Type a message"
                                        className="flex-1 px-4 py-3 bg-transparent outline-none text-slate-800 placeholder:text-slate-400"
                                    />
                                </div>

                                {newMessage.trim() ? (
                                    <button type="submit" className="p-3 bg-primary text-white rounded-full hover:bg-primary-dark transition-all shadow-sm">
                                        <Send className="h-5 w-5 pl-0.5" />
                                    </button>
                                ) : (
                                    <button type="button" className="p-3 text-slate-500 hover:bg-slate-200 rounded-full transition">
                                        <Mic className="h-6 w-6" />
                                    </button>
                                )}
                            </form>
                        </div>
                    </>
                )}
            </div>
        </div>
    );
};

export default Chat;
