import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api';
import { Search, Loader2, ArrowRight, Users } from 'lucide-react';

export default function DoctorPatients() {
  const navigate = useNavigate();
  const [patients, setPatients] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  useEffect(() => {
    api.get('/doctor/patients').then(r => setPatients(Array.isArray(r.data) ? r.data : [])).catch(() => {}).finally(() => setLoading(false));
  }, []);

  const filtered = patients.filter(p => p.full_name?.toLowerCase().includes(search.toLowerCase()) || p.email?.toLowerCase().includes(search.toLowerCase()));

  if (loading) return <div className="flex items-center justify-center h-64"><Loader2 className="w-6 h-6 animate-spin text-primary-400" /></div>;

  return (
    <div className="space-y-6 animate-fade-in" data-testid="doctor-patients-page">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-heading text-2xl font-bold">My Patients</h1>
          <p className="text-text-secondary text-sm mt-1">{patients.length} patients under your care</p>
        </div>
      </div>

      <div className="relative max-w-md">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-text-muted" />
        <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search patients..." className="w-full h-10 pl-10 pr-4 rounded-lg border border-surface-border text-sm focus:outline-none focus:ring-2 focus:ring-primary-400" data-testid="patients-search-input" />
      </div>

      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filtered.map((p: any) => (
          <button key={p.id || p._id} onClick={() => navigate(`/doctor/patients/${p.id || p._id}`)} className="text-left group rounded-xl border border-surface-border bg-surface p-5 hover:shadow-md hover:border-primary-200 transition-all" data-testid={`patient-card-${p.id || p._id}`}>
            <div className="flex items-start gap-4">
              <div className="w-12 h-12 rounded-xl bg-primary-100 flex items-center justify-center text-primary-700 font-bold text-base shrink-0">
                {p.full_name?.charAt(0) || '?'}
              </div>
              <div className="flex-1 min-w-0">
                <h3 className="font-heading font-semibold truncate">{p.full_name}</h3>
                <p className="text-xs text-text-muted">{p.email}</p>
                <div className="flex items-center gap-3 mt-2">
                  {p.age && <span className="text-xs text-text-secondary">{p.age} yrs</span>}
                  {p.gender && <span className="text-xs text-text-secondary capitalize">{p.gender}</span>}
                </div>
                {p.medical_condition && (
                  <div className="mt-2">
                    <span className="inline-block px-2 py-0.5 rounded-full bg-accent-50 text-accent-600 text-xs font-medium">{p.medical_condition}</span>
                  </div>
                )}
              </div>
              <ArrowRight className="w-4 h-4 text-text-muted shrink-0 group-hover:text-primary-600 transition-colors" />
            </div>
          </button>
        ))}
      </div>

      {filtered.length === 0 && (
        <div className="text-center py-16">
          <Users className="w-12 h-12 mx-auto text-text-muted mb-3" />
          <p className="text-text-secondary font-medium">No patients found</p>
        </div>
      )}
    </div>
  );
}
