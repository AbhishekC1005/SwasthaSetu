import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import api from '../api';
import { Users, CalendarCheck, MessageSquare, ClipboardList, Bot, Send, Loader2, X, ArrowRight } from 'lucide-react';

export default function DoctorDashboard() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [patients, setPatients] = useState<any[]>([]);
  const [requests, setRequests] = useState<any[]>([]);
  const [appointments, setAppointments] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [aiOpen, setAiOpen] = useState(false);
  const [aiMsg, setAiMsg] = useState('');
  const [aiChat, setAiChat] = useState<{role: string; content: string}[]>([]);
  const [aiLoading, setAiLoading] = useState(false);

  useEffect(() => {
    const loadData = async () => {
      try {
        const [pRes, rRes, aRes] = await Promise.all([
          api.get('/doctor/patients').catch(() => ({ data: [] })),
          api.get('/consultation/requests').catch(() => ({ data: [] })),
          api.get('/appointments/').catch(() => ({ data: [] })),
        ]);
        setPatients(Array.isArray(pRes.data) ? pRes.data : []);
        setRequests(Array.isArray(rRes.data) ? rRes.data : []);
        setAppointments(Array.isArray(aRes.data) ? aRes.data : []);
      } catch {}
      setLoading(false);
    };
    loadData();
  }, []);

  const sendAi = async () => {
    if (!aiMsg.trim()) return;
    const msg = aiMsg.trim();
    setAiChat(p => [...p, { role: 'user', content: msg }]);
    setAiMsg('');
    setAiLoading(true);
    try {
      const res = await api.post('/ai/chat', { message: msg });
      setAiChat(p => [...p, { role: 'assistant', content: res.data.response }]);
      if (res.data.action === 'navigate_patient' && res.data.action_data?.patient_id) {
        setTimeout(() => navigate(`/doctor/patients/${res.data.action_data.patient_id}`), 1500);
      }
    } catch {
      setAiChat(p => [...p, { role: 'assistant', content: 'Sorry, I could not process that. Please try again.' }]);
    }
    setAiLoading(false);
  };

  const stats = [
    { label: 'Total Patients', value: patients.length, icon: Users, color: 'bg-primary-50 text-primary-600', action: () => navigate('/doctor/patients') },
    { label: 'Pending Requests', value: requests.filter(r => r.status === 'pending').length, icon: ClipboardList, color: 'bg-accent-50 text-accent-500', action: () => navigate('/doctor/requests') },
    { label: 'Appointments', value: appointments.length, icon: CalendarCheck, color: 'bg-blue-50 text-blue-600', action: () => navigate('/doctor/appointments') },
    { label: 'Messages', value: 0, icon: MessageSquare, color: 'bg-emerald-50 text-emerald-600', action: () => navigate('/doctor/chat') },
  ];

  if (loading) return <div className="flex items-center justify-center h-64"><Loader2 className="w-6 h-6 animate-spin text-primary-400" /></div>;

  return (
    <div className="space-y-6 animate-fade-in" data-testid="doctor-dashboard">
      <div>
        <h1 className="font-heading text-2xl font-bold">Welcome, Dr. {user?.full_name?.split(' ').pop()}</h1>
        <p className="text-text-secondary text-sm mt-1">Here's your practice overview for today</p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map((s, i) => (
          <button key={i} onClick={s.action} className="group p-5 rounded-xl border border-surface-border bg-surface hover:shadow-md hover:border-primary-200 transition-all text-left" data-testid={`stat-${s.label.toLowerCase().replace(/\s+/g, '-')}`}>
            <div className={`w-10 h-10 rounded-lg ${s.color} flex items-center justify-center mb-3`}>
              <s.icon className="w-5 h-5" />
            </div>
            <p className="font-heading text-2xl font-bold">{s.value}</p>
            <p className="text-xs text-text-muted mt-1">{s.label}</p>
          </button>
        ))}
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        {/* Recent Patients */}
        <div className="rounded-xl border border-surface-border bg-surface">
          <div className="flex items-center justify-between p-5 border-b border-surface-border">
            <h2 className="font-heading font-semibold">Recent Patients</h2>
            <button onClick={() => navigate('/doctor/patients')} className="text-xs text-primary-600 font-medium hover:underline flex items-center gap-1">View All <ArrowRight className="w-3 h-3" /></button>
          </div>
          <div className="divide-y divide-surface-border">
            {patients.slice(0, 5).map((p: any) => (
              <button key={p.id || p._id} onClick={() => navigate(`/doctor/patients/${p.id || p._id}`)} className="w-full flex items-center gap-3 px-5 py-3 hover:bg-surface-dim transition-colors text-left" data-testid={`patient-row-${p.id || p._id}`}>
                <div className="w-9 h-9 rounded-full bg-primary-100 flex items-center justify-center text-primary-700 font-semibold text-sm shrink-0">
                  {p.full_name?.charAt(0) || '?'}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium truncate">{p.full_name}</p>
                  <p className="text-xs text-text-muted truncate">{p.medical_condition || 'No condition specified'}</p>
                </div>
                <ArrowRight className="w-4 h-4 text-text-muted shrink-0" />
              </button>
            ))}
            {patients.length === 0 && <p className="px-5 py-8 text-center text-sm text-text-muted">No patients yet</p>}
          </div>
        </div>

        {/* Pending Requests */}
        <div className="rounded-xl border border-surface-border bg-surface">
          <div className="flex items-center justify-between p-5 border-b border-surface-border">
            <h2 className="font-heading font-semibold">Pending Requests</h2>
            <button onClick={() => navigate('/doctor/requests')} className="text-xs text-primary-600 font-medium hover:underline flex items-center gap-1">View All <ArrowRight className="w-3 h-3" /></button>
          </div>
          <div className="divide-y divide-surface-border">
            {requests.filter(r => r.status === 'pending').slice(0, 5).map((r: any) => (
              <div key={r.id || r._id} className="px-5 py-3 flex items-center gap-3">
                <div className="w-9 h-9 rounded-full bg-accent-50 flex items-center justify-center text-accent-500 font-semibold text-sm shrink-0">
                  {r.patient_name?.charAt(0) || '?'}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium truncate">{r.patient_name}</p>
                  <p className="text-xs text-text-muted truncate">{r.reason || 'Consultation request'}</p>
                </div>
                <span className="px-2 py-0.5 rounded-full bg-warning/10 text-warning text-xs font-medium">Pending</span>
              </div>
            ))}
            {requests.filter(r => r.status === 'pending').length === 0 && <p className="px-5 py-8 text-center text-sm text-text-muted">No pending requests</p>}
          </div>
        </div>
      </div>

      {/* AI Assistant FAB */}
      <button onClick={() => setAiOpen(true)} className="fixed bottom-6 right-6 w-14 h-14 bg-primary-600 text-white rounded-full shadow-lg hover:bg-primary-700 transition-colors flex items-center justify-center z-50 hover:scale-105" data-testid="ai-assistant-fab">
        <Bot className="w-6 h-6" />
      </button>

      {/* AI Assistant Modal */}
      {aiOpen && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-4">
          <div className="fixed inset-0 bg-black/30" onClick={() => setAiOpen(false)} />
          <div className="relative w-full max-w-lg bg-surface rounded-2xl shadow-2xl border border-surface-border flex flex-col max-h-[80vh]" data-testid="ai-assistant-modal">
            <div className="flex items-center justify-between px-5 py-4 border-b border-surface-border">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-lg bg-primary-100 flex items-center justify-center">
                  <Bot className="w-4 h-4 text-primary-600" />
                </div>
                <div>
                  <h3 className="font-heading font-semibold text-sm">SwasthaSetu AI</h3>
                  <p className="text-xs text-text-muted">Ask about your patients & dashboard</p>
                </div>
              </div>
              <button onClick={() => setAiOpen(false)} className="p-1.5 rounded-md hover:bg-surface-container">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-5 space-y-4 min-h-[200px]">
              {aiChat.length === 0 && (
                <div className="text-center py-8">
                  <Bot className="w-10 h-10 mx-auto text-primary-300 mb-3" />
                  <p className="text-sm text-text-muted">Ask me anything about your patients</p>
                  <div className="flex flex-wrap justify-center gap-2 mt-4">
                    {['Show my patient list', 'Any pending appointments?', 'Open patient dashboard'].map(q => (
                      <button key={q} onClick={() => { setAiMsg(q); }} className="px-3 py-1.5 rounded-full border border-surface-border text-xs text-text-secondary hover:bg-surface-container transition-colors">{q}</button>
                    ))}
                  </div>
                </div>
              )}
              {aiChat.map((m, i) => (
                <div key={i} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                  <div className={`max-w-[80%] px-4 py-2.5 rounded-2xl text-sm ${m.role === 'user' ? 'bg-primary-600 text-white rounded-br-md' : 'bg-surface-container text-text rounded-bl-md'}`}>
                    {m.content}
                  </div>
                </div>
              ))}
              {aiLoading && (
                <div className="flex justify-start"><div className="px-4 py-2.5 rounded-2xl rounded-bl-md bg-surface-container"><Loader2 className="w-4 h-4 animate-spin text-primary-400" /></div></div>
              )}
            </div>
            <div className="border-t border-surface-border p-4">
              <div className="flex gap-2">
                <input
                  value={aiMsg}
                  onChange={e => setAiMsg(e.target.value)}
                  onKeyDown={e => e.key === 'Enter' && sendAi()}
                  placeholder="Ask about a patient..."
                  className="flex-1 h-10 px-4 rounded-lg border border-surface-border text-sm focus:outline-none focus:ring-2 focus:ring-primary-400"
                  data-testid="ai-chat-input"
                />
                <button onClick={sendAi} disabled={aiLoading || !aiMsg.trim()} className="h-10 w-10 bg-primary-600 text-white rounded-lg flex items-center justify-center hover:bg-primary-700 disabled:opacity-50 transition-colors" data-testid="ai-chat-send-btn">
                  <Send className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
