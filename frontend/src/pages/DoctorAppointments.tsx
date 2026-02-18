import React, { useEffect, useState } from 'react';
import api from '../api';
import { Loader2, CalendarCheck, Clock, User } from 'lucide-react';
import { toast } from 'sonner';

export default function DoctorAppointments() {
  const [appointments, setAppointments] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    try {
      const res = await api.get('/appointments/');
      setAppointments(Array.isArray(res.data) ? res.data : []);
    } catch {}
    setLoading(false);
  };

  useEffect(() => { load(); }, []);

  const updateStatus = async (id: string, status: string) => {
    try {
      await api.put(`/appointments/${id}`, { status });
      toast.success(`Appointment ${status}`);
      load();
    } catch (err: any) {
      toast.error(err?.response?.data?.detail || 'Failed to update');
    }
  };

  if (loading) return <div className="flex items-center justify-center h-64"><Loader2 className="w-6 h-6 animate-spin text-primary-400" /></div>;

  return (
    <div className="space-y-6 animate-fade-in" data-testid="doctor-appointments-page">
      <div>
        <h1 className="font-heading text-2xl font-bold">Appointments</h1>
        <p className="text-text-secondary text-sm mt-1">Manage your upcoming appointments</p>
      </div>

      <div className="space-y-4">
        {appointments.map((a: any) => (
          <div key={a.id || a._id} className="rounded-xl border border-surface-border bg-surface p-5" data-testid={`appointment-${a.id || a._id}`}>
            <div className="flex items-start gap-4">
              <div className="w-12 h-12 rounded-xl bg-blue-50 flex items-center justify-center text-blue-600 shrink-0">
                <CalendarCheck className="w-5 h-5" />
              </div>
              <div className="flex-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <h3 className="font-heading font-semibold">{a.patient_name || 'Patient'}</h3>
                  <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${
                    a.status === 'scheduled' ? 'bg-blue-50 text-blue-600' :
                    a.status === 'completed' ? 'bg-success/10 text-success' :
                    a.status === 'cancelled' ? 'bg-danger/10 text-danger' :
                    'bg-warning/10 text-warning'
                  }`}>{a.status || 'pending'}</span>
                </div>
                <div className="flex flex-wrap items-center gap-4 mt-2 text-xs text-text-muted">
                  <span className="flex items-center gap-1"><Clock className="w-3 h-3" /> {a.date} {a.time}</span>
                  {a.type && <span className="capitalize">{a.type}</span>}
                </div>
                {a.notes && <p className="text-sm text-text-secondary mt-2">{a.notes}</p>}
              </div>
              {a.status === 'scheduled' && (
                <div className="flex gap-2 shrink-0">
                  <button onClick={() => updateStatus(a.id || a._id, 'completed')} className="px-3 py-1.5 rounded-lg bg-success/10 text-success text-xs font-medium hover:bg-success/20 transition-colors">Complete</button>
                  <button onClick={() => updateStatus(a.id || a._id, 'cancelled')} className="px-3 py-1.5 rounded-lg bg-danger/10 text-danger text-xs font-medium hover:bg-danger/20 transition-colors">Cancel</button>
                </div>
              )}
            </div>
          </div>
        ))}

        {appointments.length === 0 && (
          <div className="text-center py-16">
            <CalendarCheck className="w-12 h-12 mx-auto text-text-muted mb-3" />
            <p className="text-text-secondary font-medium">No appointments scheduled</p>
          </div>
        )}
      </div>
    </div>
  );
}
