import React, { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import api from '../api';
import { Activity, Pill, UtensilsCrossed, Droplets, Bot, Send, Loader2, X, Mic, MicOff, Calendar } from 'lucide-react';

export default function PatientDashboard() {
  const { user } = useAuth();
  const [tracking, setTracking] = useState<any>(null);
  const [dietPlan, setDietPlan] = useState<any>(null);
  const [medPlan, setMedPlan] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [aiOpen, setAiOpen] = useState(false);
  const [aiMsg, setAiMsg] = useState('');
  const [aiChat, setAiChat] = useState<{role: string; content: string}[]>([]);
  const [aiLoading, setAiLoading] = useState(false);
  const [isListening, setIsListening] = useState(false);

  useEffect(() => {
    const load = async () => {
      try {
        const [tRes, dRes, mRes] = await Promise.all([
          api.get('/tracking/daily').catch(() => ({ data: null })),
          api.get('/plans/diet').catch(() => ({ data: null })),
          api.get('/plans/medicine').catch(() => ({ data: null })),
        ]);
        setTracking(tRes.data);
        setDietPlan(dRes.data);
        setMedPlan(mRes.data);
      } catch {}
      setLoading(false);
    };
    load();
  }, []);

  const sendAi = async () => {
    if (!aiMsg.trim()) return;
    const msg = aiMsg.trim();
    setAiChat(p => [...p, { role: 'user', content: msg }]);
    setAiMsg('');
    setAiLoading(true);
    try {
      const res = await api.post('/ai/patient-chat', { message: msg });
      setAiChat(p => [...p, { role: 'assistant', content: res.data.response }]);
    } catch {
      setAiChat(p => [...p, { role: 'assistant', content: 'Sorry, I could not process that request.' }]);
    }
    setAiLoading(false);
  };

  const toggleVoice = () => {
    if (!('webkitSpeechRecognition' in window) && !('SpeechRecognition' in window)) {
      alert('Voice input is not supported in your browser. Please use Chrome.');
      return;
    }
    if (isListening) { setIsListening(false); return; }
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    const recognition = new SpeechRecognition();
    recognition.continuous = false;
    recognition.interimResults = false;
    recognition.lang = 'en-US';
    recognition.onresult = (event: any) => {
      const transcript = event.results[0][0].transcript;
      setAiMsg(transcript);
      setIsListening(false);
    };
    recognition.onerror = () => setIsListening(false);
    recognition.onend = () => setIsListening(false);
    recognition.start();
    setIsListening(true);
  };

  const waterMl = tracking?.water_ml || 0;
  const waterGoal = 2500;
  const waterPct = Math.min((waterMl / waterGoal) * 100, 100);
  const completedItems = tracking?.items?.filter((i: any) => i.status === 'completed').length || 0;
  const totalItems = tracking?.items?.length || 0;

  if (loading) return <div className="flex items-center justify-center h-64"><Loader2 className="w-6 h-6 animate-spin text-primary-400" /></div>;

  return (
    <div className="space-y-6 animate-fade-in" data-testid="patient-dashboard">
      <div>
        <h1 className="font-heading text-2xl font-bold">Hello, {user?.full_name?.split(' ')[0]}</h1>
        <p className="text-text-secondary text-sm mt-1">Let's check your health status today</p>
      </div>

      {/* Quick Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-5 rounded-xl border border-surface-border bg-surface">
          <div className="w-10 h-10 rounded-lg bg-blue-50 flex items-center justify-center mb-3">
            <Droplets className="w-5 h-5 text-blue-500" />
          </div>
          <p className="font-heading text-2xl font-bold">{waterMl}ml</p>
          <p className="text-xs text-text-muted mt-1">Water Intake</p>
          <div className="mt-2 h-1.5 bg-surface-container rounded-full overflow-hidden">
            <div className="h-full bg-blue-500 rounded-full transition-all" style={{ width: `${waterPct}%` }} />
          </div>
        </div>
        <div className="p-5 rounded-xl border border-surface-border bg-surface">
          <div className="w-10 h-10 rounded-lg bg-primary-50 flex items-center justify-center mb-3">
            <Activity className="w-5 h-5 text-primary-600" />
          </div>
          <p className="font-heading text-2xl font-bold">{completedItems}/{totalItems}</p>
          <p className="text-xs text-text-muted mt-1">Tasks Completed</p>
        </div>
        <div className="p-5 rounded-xl border border-surface-border bg-surface">
          <div className="w-10 h-10 rounded-lg bg-accent-50 flex items-center justify-center mb-3">
            <UtensilsCrossed className="w-5 h-5 text-accent-500" />
          </div>
          <p className="font-heading text-2xl font-bold">{dietPlan?.meals?.length || 0}</p>
          <p className="text-xs text-text-muted mt-1">Diet Meals</p>
        </div>
        <div className="p-5 rounded-xl border border-surface-border bg-surface">
          <div className="w-10 h-10 rounded-lg bg-purple-50 flex items-center justify-center mb-3">
            <Pill className="w-5 h-5 text-purple-500" />
          </div>
          <p className="font-heading text-2xl font-bold">{medPlan?.medicines?.length || 0}</p>
          <p className="text-xs text-text-muted mt-1">Medications</p>
        </div>
      </div>

      {/* Today's Plan */}
      <div className="grid lg:grid-cols-2 gap-6">
        {/* Diet Plan */}
        <div className="rounded-xl border border-surface-border bg-surface">
          <div className="p-5 border-b border-surface-border">
            <h2 className="font-heading font-semibold flex items-center gap-2"><UtensilsCrossed className="w-4 h-4 text-primary-600" /> Today's Diet Plan</h2>
          </div>
          <div className="divide-y divide-surface-border">
            {dietPlan?.meals?.map((meal: any, i: number) => (
              <div key={i} className="px-5 py-3">
                <div className="flex items-center justify-between mb-1">
                  <p className="text-sm font-medium">{meal.time || meal.name || `Meal ${i + 1}`}</p>
                  <span className="text-xs text-text-muted">{meal.calories || ''} {meal.calories ? 'kcal' : ''}</span>
                </div>
                <p className="text-xs text-text-secondary">{meal.items?.map((it: any) => `${it.name} (${it.quantity || ''})`).join(', ') || 'No items'}</p>
              </div>
            )) || <p className="px-5 py-8 text-center text-sm text-text-muted">No diet plan assigned yet. Ask your doctor to create one.</p>}
          </div>
        </div>

        {/* Medicine Plan */}
        <div className="rounded-xl border border-surface-border bg-surface">
          <div className="p-5 border-b border-surface-border">
            <h2 className="font-heading font-semibold flex items-center gap-2"><Pill className="w-4 h-4 text-purple-500" /> Medications</h2>
          </div>
          <div className="divide-y divide-surface-border">
            {medPlan?.medicines?.map((med: any, i: number) => (
              <div key={i} className="px-5 py-3 flex items-center gap-3">
                <div className="w-8 h-8 rounded-lg bg-purple-50 flex items-center justify-center text-purple-500 text-xs font-bold shrink-0">Rx</div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium">{med.name}</p>
                  <p className="text-xs text-text-muted">{med.dosage} - {med.frequency}</p>
                </div>
              </div>
            )) || <p className="px-5 py-8 text-center text-sm text-text-muted">No medications prescribed yet.</p>}
          </div>
        </div>
      </div>

      {/* Medical Terms Quick Reference */}
      <div className="rounded-xl border border-surface-border bg-surface p-5">
        <h2 className="font-heading font-semibold mb-4">Medical Terms Reference</h2>
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
          {[
            { term: 'BMI', desc: 'Body Mass Index - weight to height ratio' },
            { term: 'BP', desc: 'Blood Pressure (systolic/diastolic)' },
            { term: 'SpO2', desc: 'Blood oxygen saturation level' },
            { term: 'Hb1Ac', desc: 'Diabetes monitoring test' },
            { term: 'CBC', desc: 'Complete Blood Count' },
            { term: 'PRN', desc: 'Take medication as needed' },
            { term: 'BID', desc: 'Twice daily medication' },
            { term: 'QD', desc: 'Once daily medication' },
          ].map(t => (
            <div key={t.term} className="p-3 rounded-lg bg-surface-dim border border-surface-border">
              <p className="text-sm font-bold text-primary-700">{t.term}</p>
              <p className="text-xs text-text-muted mt-0.5">{t.desc}</p>
            </div>
          ))}
        </div>
      </div>

      {/* AI Assistant FAB */}
      <button onClick={() => setAiOpen(true)} className="fixed bottom-6 right-6 w-14 h-14 bg-primary-600 text-white rounded-full shadow-lg hover:bg-primary-700 transition-colors flex items-center justify-center z-50 hover:scale-105" data-testid="patient-ai-fab">
        <Bot className="w-6 h-6" />
      </button>

      {aiOpen && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-4">
          <div className="fixed inset-0 bg-black/30" onClick={() => setAiOpen(false)} />
          <div className="relative w-full max-w-lg bg-surface rounded-2xl shadow-2xl border border-surface-border flex flex-col max-h-[80vh]" data-testid="patient-ai-modal">
            <div className="flex items-center justify-between px-5 py-4 border-b border-surface-border">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-lg bg-primary-100 flex items-center justify-center"><Bot className="w-4 h-4 text-primary-600" /></div>
                <div>
                  <h3 className="font-heading font-semibold text-sm">Health Assistant</h3>
                  <p className="text-xs text-text-muted">Ask any health question</p>
                </div>
              </div>
              <button onClick={() => setAiOpen(false)} className="p-1.5 rounded-md hover:bg-surface-container"><X className="w-4 h-4" /></button>
            </div>
            <div className="flex-1 overflow-y-auto p-5 space-y-4 min-h-[200px]">
              {aiChat.length === 0 && (
                <div className="text-center py-8">
                  <Bot className="w-10 h-10 mx-auto text-primary-300 mb-3" />
                  <p className="text-sm text-text-muted">Ask me about medications, conditions, or health tips</p>
                  <div className="flex flex-wrap justify-center gap-2 mt-4">
                    {['What is hypertension?', 'Explain my medication', 'Healthy diet tips'].map(q => (
                      <button key={q} onClick={() => setAiMsg(q)} className="px-3 py-1.5 rounded-full border border-surface-border text-xs text-text-secondary hover:bg-surface-container transition-colors">{q}</button>
                    ))}
                  </div>
                </div>
              )}
              {aiChat.map((m, i) => (
                <div key={i} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                  <div className={`max-w-[80%] px-4 py-2.5 rounded-2xl text-sm whitespace-pre-wrap ${m.role === 'user' ? 'bg-primary-600 text-white rounded-br-md' : 'bg-surface-container text-text rounded-bl-md'}`}>
                    {m.content}
                  </div>
                </div>
              ))}
              {aiLoading && <div className="flex justify-start"><div className="px-4 py-2.5 rounded-2xl rounded-bl-md bg-surface-container"><Loader2 className="w-4 h-4 animate-spin text-primary-400" /></div></div>}
            </div>
            <div className="border-t border-surface-border p-4">
              <div className="flex gap-2">
                <button onClick={toggleVoice} className={`h-10 w-10 rounded-lg flex items-center justify-center border transition-colors shrink-0 ${isListening ? 'bg-danger text-white border-danger animate-pulse' : 'border-surface-border text-text-secondary hover:bg-surface-container'}`} data-testid="voice-input-btn">
                  {isListening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
                </button>
                <input value={aiMsg} onChange={e => setAiMsg(e.target.value)} onKeyDown={e => e.key === 'Enter' && sendAi()} placeholder="Type or speak..." className="flex-1 h-10 px-4 rounded-lg border border-surface-border text-sm focus:outline-none focus:ring-2 focus:ring-primary-400" data-testid="patient-ai-input" />
                <button onClick={sendAi} disabled={aiLoading || !aiMsg.trim()} className="h-10 w-10 bg-primary-600 text-white rounded-lg flex items-center justify-center hover:bg-primary-700 disabled:opacity-50 transition-colors" data-testid="patient-ai-send-btn">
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
