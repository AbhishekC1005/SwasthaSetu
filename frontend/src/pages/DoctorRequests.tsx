import React, { useEffect, useState } from 'react';
import api from '../api';
import { Loader2, Check, X, ClipboardList } from 'lucide-react';
import { toast } from 'sonner';

export default function DoctorRequests() {
  const [requests, setRequests] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    try {
      const res = await api.get('/consultation/requests');
      setRequests(Array.isArray(res.data) ? res.data : []);
    } catch {}
    setLoading(false);
  };

  useEffect(() => { load(); }, []);

  const handleAction = async (id: string, action: 'accept' | 'reject') => {
    try {
      await api.put(`/consultation/requests/${id}/${action}`);
      toast.success(`Request ${action}ed`);
      load();
    } catch (err: any) {
      toast.error(err?.response?.data?.detail || `Failed to ${action} request`);
    }
  };

  if (loading) return <div className="flex items-center justify-center h-64"><Loader2 className="w-6 h-6 animate-spin text-primary-400" /></div>;

  return (
    <div className="space-y-6 animate-fade-in" data-testid="doctor-requests-page">
      <div>
        <h1 className="font-heading text-2xl font-bold">Consultation Requests</h1>
        <p className="text-text-secondary text-sm mt-1">Review and manage incoming patient requests</p>
      </div>

      <div className="space-y-4">
        {requests.map((r: any) => (
          <div key={r.id || r._id} className="rounded-xl border border-surface-border bg-surface p-5" data-testid={`request-${r.id || r._id}`}>
            <div className="flex items-start gap-4">
              <div className="w-12 h-12 rounded-xl bg-accent-50 flex items-center justify-center text-accent-500 font-bold text-base shrink-0">
                {r.patient_name?.charAt(0) || '?'}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <h3 className="font-heading font-semibold">{r.patient_name}</h3>
                  <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${
                    r.status === 'pending' ? 'bg-warning/10 text-warning' :
                    r.status === 'accepted' ? 'bg-success/10 text-success' :
                    'bg-danger/10 text-danger'
                  }`}>{r.status}</span>
                </div>
                <p className="text-sm text-text-secondary mt-1">{r.reason || 'No reason provided'}</p>
                {r.message && <p className="text-xs text-text-muted mt-2 italic">"{r.message}"</p>}
              </div>
              {r.status === 'pending' && (
                <div className="flex gap-2 shrink-0">
                  <button onClick={() => handleAction(r.id || r._id, 'accept')} className="p-2 rounded-lg bg-success/10 text-success hover:bg-success/20 transition-colors" data-testid={`accept-request-${r.id || r._id}`}>
                    <Check className="w-4 h-4" />
                  </button>
                  <button onClick={() => handleAction(r.id || r._id, 'reject')} className="p-2 rounded-lg bg-danger/10 text-danger hover:bg-danger/20 transition-colors" data-testid={`reject-request-${r.id || r._id}`}>
                    <X className="w-4 h-4" />
                  </button>
                </div>
              )}
            </div>
          </div>
        ))}

        {requests.length === 0 && (
          <div className="text-center py-16">
            <ClipboardList className="w-12 h-12 mx-auto text-text-muted mb-3" />
            <p className="text-text-secondary font-medium">No consultation requests</p>
          </div>
        )}
      </div>
    </div>
  );
}
