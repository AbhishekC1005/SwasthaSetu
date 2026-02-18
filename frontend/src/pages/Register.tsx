import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Heart, Eye, EyeOff, ArrowRight, Loader2 } from 'lucide-react';
import { toast } from 'sonner';

export default function Register() {
  const navigate = useNavigate();
  const { register, user } = useAuth();
  const [form, setForm] = useState({
    full_name: '', email: '', password: '', confirm_password: '',
    role: 'patient', specialization: '', phone: '', age: '', gender: ''
  });
  const [showPw, setShowPw] = useState(false);
  const [loading, setLoading] = useState(false);

  React.useEffect(() => {
    if (user) navigate(user.role === 'doctor' ? '/doctor' : '/patient');
  }, [user, navigate]);

  const update = (k: string, v: string) => setForm(p => ({ ...p, [k]: v }));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (form.password !== form.confirm_password) { toast.error('Passwords do not match'); return; }
    if (form.password.length < 8) { toast.error('Password must be at least 8 characters'); return; }
    setLoading(true);
    try {
      const payload: any = {
        full_name: form.full_name, email: form.email,
        password: form.password, role: form.role, phone: form.phone
      };
      if (form.role === 'doctor') payload.specialization = form.specialization;
      if (form.role === 'patient') { payload.age = parseInt(form.age) || 0; payload.gender = form.gender; }
      await register(payload);
      toast.success('Account created successfully!');
    } catch (err: any) {
      toast.error(err?.response?.data?.detail || 'Registration failed');
    }
    setLoading(false);
  };

  return (
    <div className="min-h-screen flex" data-testid="register-page">
      <div className="hidden lg:flex lg:w-1/2 relative items-center justify-center p-12">
        <div className="absolute inset-0">
          <img src="https://images.pexels.com/photos/7108324/pexels-photo-7108324.jpeg?auto=compress&cs=tinysrgb&dpr=2&h=650&w=940" alt="" className="w-full h-full object-cover" />
          <div className="absolute inset-0 bg-primary-900/80" />
        </div>
        <div className="relative z-10 max-w-md">
          <div className="flex items-center gap-3 mb-8">
            <div className="w-10 h-10 rounded-xl bg-white/10 flex items-center justify-center">
              <Heart className="w-5 h-5 text-white" />
            </div>
            <span className="font-heading text-2xl font-bold text-white">SwasthaSetu</span>
          </div>
          <h2 className="font-heading text-3xl font-bold text-white mb-4">Join SwasthaSetu Today</h2>
          <p className="text-primary-200 text-lg leading-relaxed">Whether you're a healthcare provider or a patient seeking quality care, SwasthaSetu connects you to a better health experience.</p>
        </div>
      </div>

      <div className="flex-1 flex items-center justify-center p-6 md:p-12 overflow-y-auto">
        <div className="w-full max-w-md">
          <div className="lg:hidden flex items-center gap-2 mb-6">
            <Heart className="w-6 h-6 text-primary-600" />
            <span className="font-heading text-xl font-bold">SwasthaSetu</span>
          </div>

          <h1 className="font-heading text-2xl font-bold mb-2">Create your account</h1>
          <p className="text-text-secondary mb-6">Fill in your details to get started</p>

          {/* Role toggle */}
          <div className="flex rounded-lg border border-surface-border p-1 mb-6 bg-surface-dim">
            {['patient', 'doctor'].map(r => (
              <button key={r} onClick={() => update('role', r)} className={`flex-1 py-2 rounded-md text-sm font-medium capitalize transition-colors ${form.role === r ? 'bg-primary-600 text-white shadow-sm' : 'text-text-secondary hover:text-text'}`} data-testid={`role-${r}-btn`}>
                {r === 'patient' ? 'Patient' : 'Doctor'}
              </button>
            ))}
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium mb-1.5">Full Name</label>
              <input type="text" value={form.full_name} onChange={e => update('full_name', e.target.value)} placeholder="Dr. John Doe" className="w-full h-10 px-4 rounded-lg border border-surface-border bg-surface text-sm focus:outline-none focus:ring-2 focus:ring-primary-400 transition-shadow" required data-testid="register-name-input" />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1.5">Email</label>
              <input type="email" value={form.email} onChange={e => update('email', e.target.value)} placeholder="you@example.com" className="w-full h-10 px-4 rounded-lg border border-surface-border bg-surface text-sm focus:outline-none focus:ring-2 focus:ring-primary-400 transition-shadow" required data-testid="register-email-input" />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1.5">Phone</label>
              <input type="tel" value={form.phone} onChange={e => update('phone', e.target.value)} placeholder="+91 9876543210" className="w-full h-10 px-4 rounded-lg border border-surface-border bg-surface text-sm focus:outline-none focus:ring-2 focus:ring-primary-400 transition-shadow" data-testid="register-phone-input" />
            </div>

            {form.role === 'doctor' && (
              <div>
                <label className="block text-sm font-medium mb-1.5">Specialization</label>
                <select value={form.specialization} onChange={e => update('specialization', e.target.value)} className="w-full h-10 px-4 rounded-lg border border-surface-border bg-surface text-sm focus:outline-none focus:ring-2 focus:ring-primary-400 transition-shadow" data-testid="register-specialization-select">
                  <option value="">Select specialization</option>
                  {['General Medicine', 'Cardiology', 'Dermatology', 'Orthopedics', 'Pediatrics', 'Neurology', 'Psychiatry', 'Gynecology', 'ENT', 'Ophthalmology', 'Endocrinology', 'Pulmonology', 'Gastroenterology', 'Urology', 'Oncology'].map(s => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
              </div>
            )}

            {form.role === 'patient' && (
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium mb-1.5">Age</label>
                  <input type="number" value={form.age} onChange={e => update('age', e.target.value)} placeholder="25" className="w-full h-10 px-4 rounded-lg border border-surface-border bg-surface text-sm focus:outline-none focus:ring-2 focus:ring-primary-400 transition-shadow" data-testid="register-age-input" />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1.5">Gender</label>
                  <select value={form.gender} onChange={e => update('gender', e.target.value)} className="w-full h-10 px-4 rounded-lg border border-surface-border bg-surface text-sm focus:outline-none focus:ring-2 focus:ring-primary-400 transition-shadow" data-testid="register-gender-select">
                    <option value="">Select</option>
                    <option value="male">Male</option>
                    <option value="female">Female</option>
                    <option value="other">Other</option>
                  </select>
                </div>
              </div>
            )}

            <div>
              <label className="block text-sm font-medium mb-1.5">Password</label>
              <div className="relative">
                <input type={showPw ? 'text' : 'password'} value={form.password} onChange={e => update('password', e.target.value)} placeholder="Min 8 characters" className="w-full h-10 px-4 pr-10 rounded-lg border border-surface-border bg-surface text-sm focus:outline-none focus:ring-2 focus:ring-primary-400 transition-shadow" required data-testid="register-password-input" />
                <button type="button" onClick={() => setShowPw(!showPw)} className="absolute right-3 top-1/2 -translate-y-1/2 text-text-muted hover:text-text">
                  {showPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium mb-1.5">Confirm Password</label>
              <input type="password" value={form.confirm_password} onChange={e => update('confirm_password', e.target.value)} placeholder="Re-enter password" className="w-full h-10 px-4 rounded-lg border border-surface-border bg-surface text-sm focus:outline-none focus:ring-2 focus:ring-primary-400 transition-shadow" required data-testid="register-confirm-password-input" />
            </div>

            <button type="submit" disabled={loading} className="w-full h-11 bg-primary-600 text-white rounded-lg font-medium hover:bg-primary-700 disabled:opacity-60 transition-colors flex items-center justify-center gap-2 mt-2" data-testid="register-submit-btn">
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <><span>Create Account</span><ArrowRight className="w-4 h-4" /></>}
            </button>
          </form>

          <p className="mt-6 text-center text-sm text-text-secondary">
            Already have an account?{' '}
            <Link to="/login" className="text-primary-600 font-medium hover:underline" data-testid="login-link">Sign in</Link>
          </p>
        </div>
      </div>
    </div>
  );
}
