import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../api';
import { ArrowLeft, Loader2, User, Activity, Pill, UtensilsCrossed, FileText, MessageSquare, Plus, Save, X } from 'lucide-react';
import { toast } from 'sonner';

export default function PatientDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [patient, setPatient] = useState<any>(null);
  const [dietPlan, setDietPlan] = useState<any>(null);
  const [medPlan, setMedPlan] = useState<any>(null);
  const [tracking, setTracking] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('overview');

  // Diet plan form
  const [showDietForm, setShowDietForm] = useState(false);
  const [dietMeals, setDietMeals] = useState<any[]>([{ time: 'Breakfast', items: [{ name: '', quantity: '' }] }]);
  const [savingDiet, setSavingDiet] = useState(false);

  // Medicine plan form
  const [showMedForm, setShowMedForm] = useState(false);
  const [medicines, setMedicines] = useState<any[]>([{ name: '', dosage: '', frequency: 'QD' }]);
  const [savingMed, setSavingMed] = useState(false);

  useEffect(() => {
    const load = async () => {
      try {
        const [pRes, dRes, mRes, tRes] = await Promise.all([
          api.get(`/doctor/patients/${id}`).catch(() => ({ data: null })),
          api.get(`/plans/diet/${id}`).catch(() => ({ data: null })),
          api.get(`/plans/medicine/${id}`).catch(() => ({ data: null })),
          api.get(`/tracking/patient/${id}`).catch(() => ({ data: null })),
        ]);
        setPatient(pRes.data);
        setDietPlan(dRes.data);
        setMedPlan(mRes.data);
        setTracking(tRes.data);
      } catch {}
      setLoading(false);
    };
    load();
  }, [id]);

  const saveDietPlan = async () => {
    setSavingDiet(true);
    try {
      await api.post(`/plans/diet/${id}`, { meals: dietMeals });
      toast.success('Diet plan saved!');
      setShowDietForm(false);
      const res = await api.get(`/plans/diet/${id}`).catch(() => ({ data: null }));
      setDietPlan(res.data);
    } catch (err: any) {
      toast.error(err?.response?.data?.detail || 'Failed to save diet plan');
    }
    setSavingDiet(false);
  };

  const saveMedPlan = async () => {
    setSavingMed(true);
    try {
      await api.post(`/plans/medicine/${id}`, { medicines });
      toast.success('Medicine plan saved!');
      setShowMedForm(false);
      const res = await api.get(`/plans/medicine/${id}`).catch(() => ({ data: null }));
      setMedPlan(res.data);
    } catch (err: any) {
      toast.error(err?.response?.data?.detail || 'Failed to save medicine plan');
    }
    setSavingMed(false);
  };

  const startChat = () => {
    navigate('/doctor/chat');
  };

  if (loading) return <div className="flex items-center justify-center h-64"><Loader2 className="w-6 h-6 animate-spin text-primary-400" /></div>;
  if (!patient) return <div className="text-center py-16"><p className="text-text-secondary">Patient not found</p></div>;

  const tabs = [
    { id: 'overview', label: 'Overview', icon: User },
    { id: 'diet', label: 'Diet Plan', icon: UtensilsCrossed },
    { id: 'medicine', label: 'Medicine', icon: Pill },
    { id: 'tracking', label: 'Tracking', icon: Activity },
  ];

  return (
    <div className="space-y-6 animate-fade-in" data-testid="patient-detail-page">
      {/* Header */}
      <div className="flex items-center gap-4">
        <button onClick={() => navigate('/doctor/patients')} className="p-2 rounded-lg hover:bg-surface-container transition-colors" data-testid="back-btn">
          <ArrowLeft className="w-5 h-5" />
        </button>
        <div className="flex-1">
          <h1 className="font-heading text-2xl font-bold">{patient.full_name}</h1>
          <p className="text-text-secondary text-sm">{patient.email}</p>
        </div>
        <button onClick={startChat} className="inline-flex items-center gap-2 px-4 py-2 bg-primary-600 text-white rounded-lg text-sm font-medium hover:bg-primary-700 transition-colors" data-testid="message-patient-btn">
          <MessageSquare className="w-4 h-4" /> Message
        </button>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 border-b border-surface-border">
        {tabs.map(tab => (
          <button key={tab.id} onClick={() => setActiveTab(tab.id)} className={`flex items-center gap-2 px-4 py-2.5 text-sm font-medium border-b-2 transition-colors ${activeTab === tab.id ? 'border-primary-600 text-primary-600' : 'border-transparent text-text-secondary hover:text-text'}`} data-testid={`tab-${tab.id}`}>
            <tab.icon className="w-4 h-4" /> {tab.label}
          </button>
        ))}
      </div>

      {/* Overview */}
      {activeTab === 'overview' && (
        <div className="grid md:grid-cols-2 gap-6">
          <div className="rounded-xl border border-surface-border bg-surface p-6 space-y-4">
            <h2 className="font-heading font-semibold">Patient Information</h2>
            <div className="space-y-3">
              {[
                ['Age', patient.age ? `${patient.age} years` : 'N/A'],
                ['Gender', patient.gender || 'N/A'],
                ['Height', patient.height ? `${patient.height} cm` : 'N/A'],
                ['Weight', patient.weight ? `${patient.weight} kg` : 'N/A'],
                ['BMI', patient.height && patient.weight ? (patient.weight / ((patient.height / 100) ** 2)).toFixed(1) : 'N/A'],
                ['Phone', patient.phone || 'N/A'],
              ].map(([label, value]) => (
                <div key={label} className="flex justify-between text-sm">
                  <span className="text-text-muted">{label}</span>
                  <span className="font-medium">{value}</span>
                </div>
              ))}
            </div>
          </div>
          <div className="rounded-xl border border-surface-border bg-surface p-6 space-y-4">
            <h2 className="font-heading font-semibold">Medical Info</h2>
            <div className="space-y-3">
              <div>
                <p className="text-xs text-text-muted uppercase font-medium mb-1">Condition</p>
                <p className="text-sm">{patient.medical_condition || 'Not specified'}</p>
              </div>
              <div>
                <p className="text-xs text-text-muted uppercase font-medium mb-1">History</p>
                <p className="text-sm">{patient.medical_history || 'No history recorded'}</p>
              </div>
              <div>
                <p className="text-xs text-text-muted uppercase font-medium mb-1">Allergies</p>
                <p className="text-sm">{patient.allergies || 'None reported'}</p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Diet Plan Tab */}
      {activeTab === 'diet' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-heading font-semibold">Diet Plan</h2>
            <button onClick={() => setShowDietForm(true)} className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-primary-600 text-white rounded-lg text-xs font-medium hover:bg-primary-700 transition-colors" data-testid="create-diet-btn">
              <Plus className="w-3 h-3" /> {dietPlan ? 'Edit' : 'Create'} Plan
            </button>
          </div>

          {dietPlan?.meals?.map((meal: any, i: number) => (
            <div key={i} className="rounded-xl border border-surface-border bg-surface p-5">
              <h3 className="font-semibold text-sm mb-2">{meal.time || `Meal ${i + 1}`}</h3>
              <div className="space-y-1">
                {meal.items?.map((item: any, j: number) => (
                  <p key={j} className="text-sm text-text-secondary">{item.name} {item.quantity ? `(${item.quantity})` : ''}</p>
                ))}
              </div>
            </div>
          ))}
          {!dietPlan && <p className="text-center py-8 text-sm text-text-muted">No diet plan created yet</p>}

          {/* Diet Form Modal */}
          {showDietForm && (
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
              <div className="fixed inset-0 bg-black/30" onClick={() => setShowDietForm(false)} />
              <div className="relative bg-surface rounded-2xl shadow-2xl border border-surface-border p-6 w-full max-w-lg max-h-[80vh] overflow-y-auto">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="font-heading text-lg font-bold">Diet Plan</h3>
                  <button onClick={() => setShowDietForm(false)}><X className="w-5 h-5" /></button>
                </div>
                {dietMeals.map((meal, mi) => (
                  <div key={mi} className="mb-4 p-4 rounded-lg border border-surface-border">
                    <input value={meal.time} onChange={e => { const m = [...dietMeals]; m[mi].time = e.target.value; setDietMeals(m); }} placeholder="Meal time (e.g., Breakfast)" className="w-full h-9 px-3 rounded-md border border-surface-border text-sm mb-2 focus:outline-none focus:ring-2 focus:ring-primary-400" />
                    {meal.items.map((item: any, ii: number) => (
                      <div key={ii} className="flex gap-2 mb-2">
                        <input value={item.name} onChange={e => { const m = [...dietMeals]; m[mi].items[ii].name = e.target.value; setDietMeals(m); }} placeholder="Food item" className="flex-1 h-9 px-3 rounded-md border border-surface-border text-sm focus:outline-none focus:ring-2 focus:ring-primary-400" />
                        <input value={item.quantity} onChange={e => { const m = [...dietMeals]; m[mi].items[ii].quantity = e.target.value; setDietMeals(m); }} placeholder="Qty" className="w-24 h-9 px-3 rounded-md border border-surface-border text-sm focus:outline-none focus:ring-2 focus:ring-primary-400" />
                      </div>
                    ))}
                    <button onClick={() => { const m = [...dietMeals]; m[mi].items.push({ name: '', quantity: '' }); setDietMeals(m); }} className="text-xs text-primary-600 font-medium">+ Add item</button>
                  </div>
                ))}
                <button onClick={() => setDietMeals([...dietMeals, { time: '', items: [{ name: '', quantity: '' }] }])} className="text-xs text-primary-600 font-medium mb-4">+ Add meal</button>
                <button onClick={saveDietPlan} disabled={savingDiet} className="w-full h-10 bg-primary-600 text-white rounded-lg text-sm font-medium flex items-center justify-center gap-2">
                  {savingDiet ? <Loader2 className="w-4 h-4 animate-spin" /> : <><Save className="w-4 h-4" /> Save Diet Plan</>}
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Medicine Tab */}
      {activeTab === 'medicine' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-heading font-semibold">Medicine Plan</h2>
            <button onClick={() => setShowMedForm(true)} className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-primary-600 text-white rounded-lg text-xs font-medium hover:bg-primary-700 transition-colors" data-testid="create-medicine-btn">
              <Plus className="w-3 h-3" /> {medPlan ? 'Edit' : 'Create'} Plan
            </button>
          </div>

          {medPlan?.medicines?.map((med: any, i: number) => (
            <div key={i} className="rounded-xl border border-surface-border bg-surface p-5 flex items-center gap-4">
              <div className="w-10 h-10 rounded-lg bg-purple-50 flex items-center justify-center text-purple-500 font-bold text-xs">Rx</div>
              <div>
                <p className="font-semibold text-sm">{med.name}</p>
                <p className="text-xs text-text-muted">{med.dosage} - {med.frequency}</p>
              </div>
            </div>
          ))}
          {!medPlan && <p className="text-center py-8 text-sm text-text-muted">No medicine plan created yet</p>}

          {showMedForm && (
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
              <div className="fixed inset-0 bg-black/30" onClick={() => setShowMedForm(false)} />
              <div className="relative bg-surface rounded-2xl shadow-2xl border border-surface-border p-6 w-full max-w-lg max-h-[80vh] overflow-y-auto">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="font-heading text-lg font-bold">Medicine Plan</h3>
                  <button onClick={() => setShowMedForm(false)}><X className="w-5 h-5" /></button>
                </div>
                {medicines.map((med, i) => (
                  <div key={i} className="flex gap-2 mb-3">
                    <input value={med.name} onChange={e => { const m = [...medicines]; m[i].name = e.target.value; setMedicines(m); }} placeholder="Medicine name" className="flex-1 h-9 px-3 rounded-md border border-surface-border text-sm focus:outline-none focus:ring-2 focus:ring-primary-400" />
                    <input value={med.dosage} onChange={e => { const m = [...medicines]; m[i].dosage = e.target.value; setMedicines(m); }} placeholder="Dosage" className="w-24 h-9 px-3 rounded-md border border-surface-border text-sm focus:outline-none focus:ring-2 focus:ring-primary-400" />
                    <select value={med.frequency} onChange={e => { const m = [...medicines]; m[i].frequency = e.target.value; setMedicines(m); }} className="w-24 h-9 px-2 rounded-md border border-surface-border text-sm bg-surface focus:outline-none focus:ring-2 focus:ring-primary-400">
                      <option value="QD">QD</option>
                      <option value="BID">BID</option>
                      <option value="TID">TID</option>
                      <option value="PRN">PRN</option>
                    </select>
                  </div>
                ))}
                <button onClick={() => setMedicines([...medicines, { name: '', dosage: '', frequency: 'QD' }])} className="text-xs text-primary-600 font-medium mb-4">+ Add medicine</button>
                <button onClick={saveMedPlan} disabled={savingMed} className="w-full h-10 bg-primary-600 text-white rounded-lg text-sm font-medium flex items-center justify-center gap-2">
                  {savingMed ? <Loader2 className="w-4 h-4 animate-spin" /> : <><Save className="w-4 h-4" /> Save Medicine Plan</>}
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Tracking Tab */}
      {activeTab === 'tracking' && (
        <div className="space-y-4">
          <h2 className="font-heading font-semibold">Patient Tracking Data</h2>
          {tracking ? (
            <div className="grid md:grid-cols-2 gap-4">
              <div className="rounded-xl border border-surface-border bg-surface p-5">
                <p className="text-sm font-medium mb-2">Water Intake</p>
                <p className="font-heading text-2xl font-bold text-blue-500">{tracking.water_ml || 0}ml</p>
              </div>
              <div className="rounded-xl border border-surface-border bg-surface p-5">
                <p className="text-sm font-medium mb-2">Tasks Completed</p>
                <p className="font-heading text-2xl font-bold text-primary-600">
                  {tracking.items?.filter((i: any) => i.status === 'completed').length || 0}/{tracking.items?.length || 0}
                </p>
              </div>
            </div>
          ) : (
            <p className="text-center py-8 text-sm text-text-muted">No tracking data available</p>
          )}
        </div>
      )}
    </div>
  );
}
