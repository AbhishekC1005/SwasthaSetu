import React, { useEffect, useState } from 'react';
import api from '../api';
import { useAuth } from '../context/AuthContext';
import { Activity, Droplets, Loader2, Plus, Check } from 'lucide-react';
import { toast } from 'sonner';

export default function PatientTracking() {
  const { user } = useAuth();
  const [tracking, setTracking] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [waterAmount, setWaterAmount] = useState(250);

  const load = async () => {
    try {
      const res = await api.get('/tracking/daily');
      setTracking(res.data);
    } catch {}
    setLoading(false);
  };

  useEffect(() => { load(); }, []);

  const addWater = async () => {
    try {
      await api.post('/tracking/water', { amount_ml: waterAmount });
      toast.success(`+${waterAmount}ml water logged`);
      load();
    } catch (err: any) {
      toast.error(err?.response?.data?.detail || 'Failed to log water');
    }
  };

  const toggleItem = async (itemIndex: number) => {
    try {
      await api.put(`/tracking/item/${itemIndex}/toggle`);
      load();
    } catch (err: any) {
      toast.error(err?.response?.data?.detail || 'Failed to update');
    }
  };

  const waterMl = tracking?.water_ml || 0;
  const waterGoal = 2500;
  const waterPct = Math.min((waterMl / waterGoal) * 100, 100);

  if (loading) return <div className="flex items-center justify-center h-64"><Loader2 className="w-6 h-6 animate-spin text-primary-400" /></div>;

  return (
    <div className="space-y-6 animate-fade-in" data-testid="patient-tracking-page">
      <div>
        <h1 className="font-heading text-2xl font-bold">Health Tracking</h1>
        <p className="text-text-secondary text-sm mt-1">Monitor your daily health metrics</p>
      </div>

      {/* Water Tracking */}
      <div className="rounded-xl border border-surface-border bg-surface p-6">
        <div className="flex items-center gap-3 mb-4">
          <div className="w-10 h-10 rounded-lg bg-blue-50 flex items-center justify-center">
            <Droplets className="w-5 h-5 text-blue-500" />
          </div>
          <div>
            <h2 className="font-heading font-semibold">Water Intake</h2>
            <p className="text-xs text-text-muted">{waterMl}ml / {waterGoal}ml goal</p>
          </div>
        </div>
        <div className="h-3 bg-surface-container rounded-full overflow-hidden mb-4">
          <div className="h-full bg-blue-500 rounded-full transition-all duration-500" style={{ width: `${waterPct}%` }} />
        </div>
        <div className="flex items-center gap-3">
          <div className="flex gap-2">
            {[100, 250, 500].map(amt => (
              <button key={amt} onClick={() => setWaterAmount(amt)} className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${waterAmount === amt ? 'bg-blue-500 text-white' : 'bg-surface-container text-text-secondary hover:bg-surface-border'}`} data-testid={`water-${amt}`}>
                {amt}ml
              </button>
            ))}
          </div>
          <button onClick={addWater} className="inline-flex items-center gap-1.5 px-4 py-1.5 bg-blue-500 text-white rounded-lg text-xs font-medium hover:bg-blue-600 transition-colors" data-testid="add-water-btn">
            <Plus className="w-3 h-3" /> Add
          </button>
        </div>
      </div>

      {/* Daily Tasks */}
      <div className="rounded-xl border border-surface-border bg-surface">
        <div className="p-5 border-b border-surface-border">
          <h2 className="font-heading font-semibold flex items-center gap-2">
            <Activity className="w-4 h-4 text-primary-600" /> Daily Tasks
          </h2>
        </div>
        <div className="divide-y divide-surface-border">
          {tracking?.items?.map((item: any, i: number) => (
            <button key={i} onClick={() => toggleItem(i)} className="w-full flex items-center gap-3 px-5 py-3 hover:bg-surface-dim transition-colors text-left" data-testid={`task-${i}`}>
              <div className={`w-6 h-6 rounded-md border-2 flex items-center justify-center transition-colors ${item.status === 'completed' ? 'bg-success border-success text-white' : 'border-surface-border'}`}>
                {item.status === 'completed' && <Check className="w-3 h-3" />}
              </div>
              <div className="flex-1">
                <p className={`text-sm font-medium ${item.status === 'completed' ? 'line-through text-text-muted' : ''}`}>{item.name || item.title}</p>
                {item.time && <p className="text-xs text-text-muted">{item.time}</p>}
              </div>
              {item.type && <span className="px-2 py-0.5 rounded-full bg-surface-container text-xs text-text-muted">{item.type}</span>}
            </button>
          ))}
          {(!tracking?.items || tracking.items.length === 0) && (
            <p className="px-5 py-8 text-center text-sm text-text-muted">No tasks for today. Ask your doctor to set up a tracking plan.</p>
          )}
        </div>
      </div>
    </div>
  );
}
