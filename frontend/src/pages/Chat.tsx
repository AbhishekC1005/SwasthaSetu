import React, { useState, useEffect, useRef } from 'react';
import { useAuth } from '../context/AuthContext';
import api from '../api';
import { Send, Mic, MicOff, Loader2, MessageSquare, ArrowLeft } from 'lucide-react';
import { toast } from 'sonner';

export default function Chat() {
  const { user } = useAuth();
  const [conversations, setConversations] = useState<any[]>([]);
  const [activeContact, setActiveContact] = useState<any>(null);
  const [messages, setMessages] = useState<any[]>([]);
  const [newMsg, setNewMsg] = useState('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const pollRef = useRef<number | null>(null);

  const loadConversations = async () => {
    try {
      const res = await api.get('/chat/conversations');
      setConversations(res.data);
    } catch {}
    setLoading(false);
  };

  const loadMessages = async (contactId: string) => {
    try {
      const res = await api.get(`/chat/messages/${contactId}`);
      setMessages(res.data);
      setTimeout(() => messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' }), 100);
    } catch {}
  };

  useEffect(() => {
    loadConversations();
    return () => { if (pollRef.current) clearInterval(pollRef.current); };
  }, []);

  useEffect(() => {
    if (activeContact) {
      loadMessages(activeContact.contact_id);
      if (pollRef.current) clearInterval(pollRef.current);
      pollRef.current = window.setInterval(() => loadMessages(activeContact.contact_id), 5000);
    }
    return () => { if (pollRef.current) clearInterval(pollRef.current); };
  }, [activeContact]);

  const sendMessage = async () => {
    if (!newMsg.trim() || !activeContact) return;
    setSending(true);
    try {
      await api.post('/chat/send', { receiver_id: activeContact.contact_id, message: newMsg.trim() });
      setNewMsg('');
      loadMessages(activeContact.contact_id);
      loadConversations();
    } catch {
      toast.error('Failed to send message');
    }
    setSending(false);
  };

  const toggleVoice = () => {
    if (!('webkitSpeechRecognition' in window) && !('SpeechRecognition' in window)) {
      toast.error('Voice input not supported. Use Chrome.');
      return;
    }
    if (isListening) { setIsListening(false); return; }
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    const recognition = new SpeechRecognition();
    recognition.continuous = false;
    recognition.interimResults = false;
    recognition.lang = 'en-US';
    recognition.onresult = (event: any) => {
      setNewMsg(event.results[0][0].transcript);
      setIsListening(false);
    };
    recognition.onerror = () => setIsListening(false);
    recognition.onend = () => setIsListening(false);
    recognition.start();
    setIsListening(true);
  };

  if (loading) return <div className="flex items-center justify-center h-64"><Loader2 className="w-6 h-6 animate-spin text-primary-400" /></div>;

  return (
    <div className="h-[calc(100vh-7.5rem)] flex rounded-xl border border-surface-border bg-surface overflow-hidden" data-testid="chat-page">
      {/* Conversations List */}
      <div className={`w-full sm:w-80 border-r border-surface-border flex flex-col shrink-0 ${activeContact ? 'hidden sm:flex' : 'flex'}`}>
        <div className="p-4 border-b border-surface-border">
          <h2 className="font-heading font-semibold">Messages</h2>
        </div>
        <div className="flex-1 overflow-y-auto">
          {conversations.map((c: any) => (
            <button
              key={c.contact_id}
              onClick={() => setActiveContact(c)}
              className={`w-full flex items-center gap-3 px-4 py-3 border-b border-surface-border hover:bg-surface-dim transition-colors text-left ${activeContact?.contact_id === c.contact_id ? 'bg-primary-50' : ''}`}
              data-testid={`conversation-${c.contact_id}`}
            >
              <div className="w-10 h-10 rounded-full bg-primary-100 flex items-center justify-center text-primary-700 font-semibold text-sm shrink-0">
                {c.contact_name?.charAt(0) || '?'}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between">
                  <p className="text-sm font-medium truncate">{c.contact_name}</p>
                  {c.unread_count > 0 && <span className="w-5 h-5 bg-primary-600 text-white text-xs rounded-full flex items-center justify-center">{c.unread_count}</span>}
                </div>
                <p className="text-xs text-text-muted truncate">{c.last_message}</p>
              </div>
            </button>
          ))}
          {conversations.length === 0 && (
            <div className="text-center py-12 px-4">
              <MessageSquare className="w-10 h-10 mx-auto text-text-muted mb-3" />
              <p className="text-sm text-text-muted">No conversations yet</p>
              <p className="text-xs text-text-muted mt-1">Start a conversation with your {user?.role === 'doctor' ? 'patients' : 'doctor'}</p>
            </div>
          )}
        </div>
      </div>

      {/* Messages Area */}
      <div className={`flex-1 flex flex-col ${!activeContact ? 'hidden sm:flex' : 'flex'}`}>
        {activeContact ? (
          <>
            <div className="flex items-center gap-3 px-4 py-3 border-b border-surface-border">
              <button className="sm:hidden p-1 rounded-md hover:bg-surface-container" onClick={() => setActiveContact(null)}>
                <ArrowLeft className="w-5 h-5" />
              </button>
              <div className="w-9 h-9 rounded-full bg-primary-100 flex items-center justify-center text-primary-700 font-semibold text-sm">
                {activeContact.contact_name?.charAt(0)}
              </div>
              <div>
                <p className="text-sm font-medium">{activeContact.contact_name}</p>
                <p className="text-xs text-text-muted capitalize">{activeContact.contact_role}</p>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-3">
              {messages.map((m: any) => (
                <div key={m.id} className={`flex ${m.sender_id === user?.id ? 'justify-end' : 'justify-start'}`} data-testid={`message-${m.id}`}>
                  <div className={`max-w-[70%] px-4 py-2.5 rounded-2xl text-sm ${m.sender_id === user?.id ? 'bg-primary-600 text-white rounded-br-md' : 'bg-surface-container text-text rounded-bl-md'}`}>
                    <p>{m.message}</p>
                    <p className={`text-[10px] mt-1 ${m.sender_id === user?.id ? 'text-primary-200' : 'text-text-muted'}`}>
                      {new Date(m.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </p>
                  </div>
                </div>
              ))}
              <div ref={messagesEndRef} />
            </div>

            <div className="border-t border-surface-border p-3">
              <div className="flex gap-2">
                <button onClick={toggleVoice} className={`h-10 w-10 rounded-lg flex items-center justify-center border shrink-0 transition-colors ${isListening ? 'bg-danger text-white border-danger' : 'border-surface-border text-text-secondary hover:bg-surface-container'}`} data-testid="chat-voice-btn">
                  {isListening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
                </button>
                <input
                  value={newMsg}
                  onChange={e => setNewMsg(e.target.value)}
                  onKeyDown={e => e.key === 'Enter' && !e.shiftKey && sendMessage()}
                  placeholder="Type a message..."
                  className="flex-1 h-10 px-4 rounded-lg border border-surface-border text-sm focus:outline-none focus:ring-2 focus:ring-primary-400"
                  data-testid="chat-input"
                />
                <button onClick={sendMessage} disabled={sending || !newMsg.trim()} className="h-10 w-10 bg-primary-600 text-white rounded-lg flex items-center justify-center hover:bg-primary-700 disabled:opacity-50 transition-colors" data-testid="chat-send-btn">
                  {sending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                </button>
              </div>
            </div>
          </>
        ) : (
          <div className="flex-1 flex items-center justify-center text-center p-8">
            <div>
              <MessageSquare className="w-12 h-12 mx-auto text-text-muted mb-3" />
              <p className="text-text-secondary font-medium">Select a conversation</p>
              <p className="text-sm text-text-muted mt-1">Choose from your existing conversations to start messaging</p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
