import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../api';
import { ArrowLeft, Loader2, Stethoscope, Star, Clock, MapPin } from 'lucide-react';
import { toast } from 'sonner';

export default function DoctorPublicProfile() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [doctor, setDoctor] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [requesting, setRequesting] = useState(false);
  const [reason, setReason] = useState('');

  useEffect(() => {
    api.get(`/doctor/${id}`).then(r => setDoctor(r.data)).catch(() => {}).finally(() => setLoading(false));
  }, [id]);

  const sendRequest = async () => {
    setRequesting(true);
    try {
      await api.post('/consultation/request', { doctor_id: id, reason });
      toast.success('Consultation request sent!');
      setReason('');
    } catch (err: any) {
      toast.error(err?.response?.data?.detail || 'Failed to send request');
    }
    setRequesting(false);
  };

  if (loading) return <div className="flex items-center justify-center min-h-screen"><Loader2 className="w-6 h-6 animate-spin text-primary-400" /></div>;
  if (!doctor) return <div className="flex items-center justify-center min-h-screen"><p className="text-text-secondary">Doctor not found</p></div>;

  return (
    <div className="min-h-screen bg-surface-dim" data-testid="doctor-public-profile">
      <div className="max-w-3xl mx-auto p-6 py-10 animate-fade-in">
        <button onClick={() => navigate(-1)} className="flex items-center gap-2 text-sm text-text-secondary hover:text-text mb-6" data-testid="back-btn">
          <ArrowLeft className="w-4 h-4" /> Back
        </button>
        <div className="rounded-2xl border border-surface-border bg-surface overflow-hidden">
          <div className="h-32 bg-gradient-to-br from-primary-600 to-primary-800" />
          <div className="px-8 pb-8">
            <div className="flex items-end gap-5 -mt-10 mb-6">
              <div className="w-20 h-20 rounded-2xl bg-primary-100 border-4 border-surface flex items-center justify-center text-primary-700 font-bold text-2xl shadow-lg">
                {doctor.full_name?.charAt(0) || 'D'}
              </div>
              <div className="pb-1">
                <h1 className="font-heading text-2xl font-bold">{doctor.full_name}</h1>
                <p className="text-primary-600 font-medium text-sm">{doctor.specialization || 'General'}</p>
              </div>
            </div>
            <div className="flex flex-wrap gap-4 mb-6 text-sm text-text-secondary">
              {doctor.experience_years && <span className="flex items-center gap-1.5"><Clock className="w-4 h-4" /> {doctor.experience_years} years exp.</span>}
              <span className="flex items-center gap-1.5"><Star className="w-4 h-4 text-warning fill-warning" /> {doctor.rating || '4.5'} rating</span>
              <span className="flex items-center gap-1.5"><MapPin className="w-4 h-4" /> India</span>
            </div>
            {doctor.bio && <p className="text-text-secondary mb-6">{doctor.bio}</p>}

            <div className="border-t border-surface-border pt-6">
              <h2 className="font-heading font-semibold mb-3">Request Consultation</h2>
              <textarea value={reason} onChange={e => setReason(e.target.value)} placeholder="Briefly describe your health concern..." className="w-full px-4 py-3 rounded-lg border border-surface-border text-sm focus:outline-none focus:ring-2 focus:ring-primary-400 resize-none mb-3" rows={3} data-testid="consultation-reason" />
              <button onClick={sendRequest} disabled={requesting || !reason.trim()} className="inline-flex items-center gap-2 px-6 py-2.5 bg-primary-600 text-white rounded-lg text-sm font-medium hover:bg-primary-700 disabled:opacity-50 transition-colors" data-testid="send-request-btn">
                {requesting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Stethoscope className="w-4 h-4" />} Send Request
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
