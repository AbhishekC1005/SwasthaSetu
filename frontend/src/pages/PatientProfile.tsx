import React, { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import api from '../api';
import { Loader2, Save } from 'lucide-react';
import { toast } from 'sonner';

export default function PatientProfile() {
  const { user, updateUser } = useAuth();
  const [form, setForm] = useState({ full_name: '', phone: '', age: '', gender: '', height: '', weight: '', medical_condition: '', medical_history: '', allergies: '' });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    api.get('/auth/me').then(r => {
      const d = r.data;
      setForm({
        full_name: d.full_name || '', phone: d.phone || '',
        age: d.age?.toString() || '', gender: d.gender || '',
        height: d.height?.toString() || '', weight: d.weight?.toString() || '',
        medical_condition: d.medical_condition || '', medical_history: d.medical_history || '',
        allergies: d.allergies || ''
      });
    }).catch(() => {}).finally(() => setLoading(false));
  }, []);

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = { ...form, age: parseInt(form.age) || 0, height: parseFloat(form.height) || 0, weight: parseFloat(form.weight) || 0 };
      await api.put('/auth/profile', payload);
      updateUser({ full_name: form.full_name });
      toast.success('Profile updated');
    } catch (err: any) {
      toast.error(err?.response?.data?.detail || 'Failed to update');
    }
    setSaving(false);
  };

  if (loading) return <div className="flex items-center justify-center h-64"><Loader2 className="w-6 h-6 animate-spin text-primary-400" /></div>;

  return (
    <div className="max-w-2xl animate-fade-in" data-testid="patient-profile-page">
      <h1 className="font-heading text-2xl font-bold mb-6">My Profile</h1>
      <div className="rounded-xl border border-surface-border bg-surface p-6">
        <div className="flex items-center gap-4 mb-6">
          <div className="w-16 h-16 rounded-xl bg-primary-100 flex items-center justify-center text-primary-700 font-bold text-xl">
            {user?.full_name?.charAt(0) || 'P'}
          </div>
          <div>
            <p className="font-heading font-semibold text-lg">{user?.full_name}</p>
            <p className="text-sm text-text-muted">{user?.email}</p>
          </div>
        </div>
        <form onSubmit={save} className="space-y-4">
          <div className="grid md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium mb-1">Full Name</label>
              <input value={form.full_name} onChange={e => setForm(p => ({ ...p, full_name: e.target.value }))} className="w-full h-10 px-4 rounded-lg border border-surface-border text-sm focus:outline-none focus:ring-2 focus:ring-primary-400" data-testid="profile-name-input" />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Phone</label>
              <input value={form.phone} onChange={e => setForm(p => ({ ...p, phone: e.target.value }))} className="w-full h-10 px-4 rounded-lg border border-surface-border text-sm focus:outline-none focus:ring-2 focus:ring-primary-400" data-testid="profile-phone-input" />
            </div>
          </div>
          <div className="grid grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium mb-1">Age</label>
              <input type="number" value={form.age} onChange={e => setForm(p => ({ ...p, age: e.target.value }))} className="w-full h-10 px-4 rounded-lg border border-surface-border text-sm focus:outline-none focus:ring-2 focus:ring-primary-400" data-testid="profile-age-input" />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Gender</label>
              <select value={form.gender} onChange={e => setForm(p => ({ ...p, gender: e.target.value }))} className="w-full h-10 px-4 rounded-lg border border-surface-border text-sm bg-surface focus:outline-none focus:ring-2 focus:ring-primary-400">
                <option value="">Select</option>
                <option value="male">Male</option>
                <option value="female">Female</option>
                <option value="other">Other</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Blood Group</label>
              <select value="" className="w-full h-10 px-4 rounded-lg border border-surface-border text-sm bg-surface focus:outline-none focus:ring-2 focus:ring-primary-400">
                <option value="">Select</option>
                {['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'].map(bg => <option key={bg} value={bg}>{bg}</option>)}
              </select>
            </div>
          </div>
          <div className="grid md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium mb-1">Height (cm)</label>
              <input type="number" value={form.height} onChange={e => setForm(p => ({ ...p, height: e.target.value }))} className="w-full h-10 px-4 rounded-lg border border-surface-border text-sm focus:outline-none focus:ring-2 focus:ring-primary-400" data-testid="profile-height-input" />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Weight (kg)</label>
              <input type="number" value={form.weight} onChange={e => setForm(p => ({ ...p, weight: e.target.value }))} className="w-full h-10 px-4 rounded-lg border border-surface-border text-sm focus:outline-none focus:ring-2 focus:ring-primary-400" data-testid="profile-weight-input" />
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Medical Condition</label>
            <input value={form.medical_condition} onChange={e => setForm(p => ({ ...p, medical_condition: e.target.value }))} placeholder="e.g., Type 2 Diabetes, Hypertension" className="w-full h-10 px-4 rounded-lg border border-surface-border text-sm focus:outline-none focus:ring-2 focus:ring-primary-400" data-testid="profile-condition-input" />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Medical History</label>
            <textarea value={form.medical_history} onChange={e => setForm(p => ({ ...p, medical_history: e.target.value }))} className="w-full px-4 py-2 rounded-lg border border-surface-border text-sm focus:outline-none focus:ring-2 focus:ring-primary-400 resize-none" rows={3} placeholder="Past surgeries, conditions, etc." data-testid="profile-history-input" />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Allergies</label>
            <input value={form.allergies} onChange={e => setForm(p => ({ ...p, allergies: e.target.value }))} placeholder="e.g., Penicillin, Peanuts" className="w-full h-10 px-4 rounded-lg border border-surface-border text-sm focus:outline-none focus:ring-2 focus:ring-primary-400" data-testid="profile-allergies-input" />
          </div>
          <button type="submit" disabled={saving} className="inline-flex items-center gap-2 px-6 py-2.5 bg-primary-600 text-white rounded-lg text-sm font-medium hover:bg-primary-700 disabled:opacity-50 transition-colors" data-testid="save-profile-btn">
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />} Save Changes
          </button>
        </form>
      </div>
    </div>
  );
}
