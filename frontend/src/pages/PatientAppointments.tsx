import React, { useEffect, useState } from 'react';
import api from '../api';
import { Loader2, CalendarCheck, Clock, Plus } from 'lucide-react';
import { toast } from 'sonner';

export default function PatientAppointments() {
  const [appointments, setAppointments] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showBooking, setShowBooking] = useState(false);
  const [form, setForm] = useState({ date: '', time: '', type: 'checkup', notes: '' });
  const [booking, setBooking] = useState(false);

  const load = async () => {
    try {
      const res = await api.get('/appointments/');
      setAppointments(Array.isArray(res.data) ? res.data : []);
    } catch {}
    setLoading(false);
  };

  useEffect(() => { load(); }, []);

  const bookAppointment = async (e: React.FormEvent) => {
    e.preventDefault();
    setBooking(true);
    try {
      await api.post('/appointments/', form);
      toast.success('Appointment booked!');
      setShowBooking(false);
      setForm({ date: '', time: '', type: 'checkup', notes: '' });
      load();
    } catch (err: any) {
      toast.error(err?.response?.data?.detail || 'Failed to book appointment');
    }
    setBooking(false);
  };

  if (loading) return <div className="flex items-center justify-center h-64"><Loader2 className="w-6 h-6 animate-spin text-primary-400" /></div>;

  return (
    <div className="space-y-6 animate-fade-in" data-testid="patient-appointments-page">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-heading text-2xl font-bold">My Appointments</h1>
          <p className="text-text-secondary text-sm mt-1">View and manage your appointments</p>
        </div>
        <button onClick={() => setShowBooking(true)} className="inline-flex items-center gap-2 px-4 py-2 bg-primary-600 text-white rounded-lg text-sm font-medium hover:bg-primary-700 transition-colors" data-testid="book-appointment-btn">
          <Plus className="w-4 h-4" /> Book Appointment
        </button>
      </div>

      {/* Booking Modal */}
      {showBooking && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-black/30" onClick={() => setShowBooking(false)} />
          <div className="relative bg-surface rounded-2xl shadow-2xl border border-surface-border p-6 w-full max-w-md" data-testid="booking-modal">
            <h2 className="font-heading text-lg font-bold mb-4">Book an Appointment</h2>
            <form onSubmit={bookAppointment} className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-1">Date</label>
                <input type="date" value={form.date} onChange={e => setForm(p => ({ ...p, date: e.target.value }))} className="w-full h-10 px-4 rounded-lg border border-surface-border text-sm focus:outline-none focus:ring-2 focus:ring-primary-400" required data-testid="appointment-date" />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Time</label>
                <input type="time" value={form.time} onChange={e => setForm(p => ({ ...p, time: e.target.value }))} className="w-full h-10 px-4 rounded-lg border border-surface-border text-sm focus:outline-none focus:ring-2 focus:ring-primary-400" required data-testid="appointment-time" />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Type</label>
                <select value={form.type} onChange={e => setForm(p => ({ ...p, type: e.target.value }))} className="w-full h-10 px-4 rounded-lg border border-surface-border text-sm bg-surface focus:outline-none focus:ring-2 focus:ring-primary-400" data-testid="appointment-type">
                  <option value="checkup">Checkup</option>
                  <option value="follow-up">Follow-up</option>
                  <option value="consultation">Consultation</option>
                  <option value="lab-test">Lab Test</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Notes</label>
                <textarea value={form.notes} onChange={e => setForm(p => ({ ...p, notes: e.target.value }))} className="w-full px-4 py-2 rounded-lg border border-surface-border text-sm focus:outline-none focus:ring-2 focus:ring-primary-400 resize-none" rows={3} placeholder="Any specific concerns..." data-testid="appointment-notes" />
              </div>
              <div className="flex gap-3">
                <button type="button" onClick={() => setShowBooking(false)} className="flex-1 h-10 rounded-lg border border-surface-border text-sm font-medium hover:bg-surface-container transition-colors">Cancel</button>
                <button type="submit" disabled={booking} className="flex-1 h-10 bg-primary-600 text-white rounded-lg text-sm font-medium hover:bg-primary-700 disabled:opacity-50 transition-colors" data-testid="submit-appointment-btn">
                  {booking ? <Loader2 className="w-4 h-4 animate-spin mx-auto" /> : 'Book'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <div className="space-y-4">
        {appointments.map((a: any) => (
          <div key={a.id || a._id} className="rounded-xl border border-surface-border bg-surface p-5" data-testid={`appointment-${a.id || a._id}`}>
            <div className="flex items-start gap-4">
              <div className="w-12 h-12 rounded-xl bg-blue-50 flex items-center justify-center text-blue-600 shrink-0">
                <CalendarCheck className="w-5 h-5" />
              </div>
              <div className="flex-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <h3 className="font-heading font-semibold capitalize">{a.type || 'Appointment'}</h3>
                  <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${
                    a.status === 'scheduled' ? 'bg-blue-50 text-blue-600' :
                    a.status === 'completed' ? 'bg-success/10 text-success' :
                    'bg-danger/10 text-danger'
                  }`}>{a.status || 'pending'}</span>
                </div>
                <div className="flex items-center gap-4 mt-2 text-xs text-text-muted">
                  <span className="flex items-center gap-1"><Clock className="w-3 h-3" /> {a.date} at {a.time}</span>
                  {a.doctor_name && <span>Dr. {a.doctor_name}</span>}
                </div>
                {a.notes && <p className="text-sm text-text-secondary mt-2">{a.notes}</p>}
              </div>
            </div>
          </div>
        ))}

        {appointments.length === 0 && (
          <div className="text-center py-16">
            <CalendarCheck className="w-12 h-12 mx-auto text-text-muted mb-3" />
            <p className="text-text-secondary font-medium">No appointments yet</p>
            <p className="text-sm text-text-muted mt-1">Book your first appointment to get started</p>
          </div>
        )}
      </div>
    </div>
  );
}
