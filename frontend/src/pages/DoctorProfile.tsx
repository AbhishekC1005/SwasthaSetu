import React, { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import api from '../api';
import { Camera, Loader2, Save, User } from 'lucide-react';
import { toast } from 'sonner';

export default function DoctorProfile() {
  const { user, updateUser } = useAuth();
  const [form, setForm] = useState({ full_name: '', phone: '', specialization: '', bio: '', experience_years: '' });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    api.get('/auth/me').then(r => {
      const d = r.data;
      setForm({
        full_name: d.full_name || '', phone: d.phone || '',
        specialization: d.specialization || '', bio: d.bio || '',
        experience_years: d.experience_years?.toString() || ''
      });
    }).catch(() => {}).finally(() => setLoading(false));
  }, []);

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = { ...form, experience_years: parseInt(form.experience_years) || 0 };
      await api.put('/auth/profile', payload);
      updateUser({ full_name: form.full_name, specialization: form.specialization });
      toast.success('Profile updated');
    } catch (err: any) {
      toast.error(err?.response?.data?.detail || 'Failed to update');
    }
    setSaving(false);
  };

  if (loading) return <div className="flex items-center justify-center h-64"><Loader2 className="w-6 h-6 animate-spin text-primary-400" /></div>;

  return (
    <div className="max-w-2xl animate-fade-in" data-testid="doctor-profile-page">
      <h1 className="font-heading text-2xl font-bold mb-6">My Profile</h1>
      <div className="rounded-xl border border-surface-border bg-surface p-6">
        <div className="flex items-center gap-4 mb-6">
          <div className="w-16 h-16 rounded-xl bg-primary-100 flex items-center justify-center text-primary-700 font-bold text-xl">
            {user?.full_name?.charAt(0) || 'D'}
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
          <div className="grid md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium mb-1">Specialization</label>
              <input value={form.specialization} onChange={e => setForm(p => ({ ...p, specialization: e.target.value }))} className="w-full h-10 px-4 rounded-lg border border-surface-border text-sm focus:outline-none focus:ring-2 focus:ring-primary-400" data-testid="profile-specialization-input" />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Experience (Years)</label>
              <input type="number" value={form.experience_years} onChange={e => setForm(p => ({ ...p, experience_years: e.target.value }))} className="w-full h-10 px-4 rounded-lg border border-surface-border text-sm focus:outline-none focus:ring-2 focus:ring-primary-400" data-testid="profile-experience-input" />
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Bio</label>
            <textarea value={form.bio} onChange={e => setForm(p => ({ ...p, bio: e.target.value }))} className="w-full px-4 py-2 rounded-lg border border-surface-border text-sm focus:outline-none focus:ring-2 focus:ring-primary-400 resize-none" rows={4} placeholder="Write a brief bio..." data-testid="profile-bio-input" />
          </div>
          <button type="submit" disabled={saving} className="inline-flex items-center gap-2 px-6 py-2.5 bg-primary-600 text-white rounded-lg text-sm font-medium hover:bg-primary-700 disabled:opacity-50 transition-colors" data-testid="save-profile-btn">
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />} Save Changes
          </button>
        </form>
      </div>
    </div>
  );
}
