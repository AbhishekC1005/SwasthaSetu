import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Heart, Shield, Activity, MessageSquare, ChevronRight, Stethoscope, Brain, Pill, ArrowRight } from 'lucide-react';

const features = [
  { icon: Stethoscope, title: 'Smart Consultations', desc: 'Connect with verified doctors through secure video and chat consultations.' },
  { icon: Activity, title: 'Health Tracking', desc: 'Monitor vitals, medications, and daily health metrics in real-time.' },
  { icon: Brain, title: 'AI Health Assistant', desc: 'Get instant answers to medical queries powered by advanced AI.' },
  { icon: MessageSquare, title: 'Secure Messaging', desc: 'HIPAA-compliant messaging with voice support between doctor and patient.' },
  { icon: Pill, title: 'Medicine & Diet Plans', desc: 'Personalized treatment plans with medication reminders and diet tracking.' },
  { icon: Shield, title: 'Data Privacy', desc: 'End-to-end encrypted health records with bank-level security.' },
];

const stats = [
  { value: '10K+', label: 'Active Patients' },
  { value: '500+', label: 'Verified Doctors' },
  { value: '50K+', label: 'Consultations' },
  { value: '99.9%', label: 'Uptime' },
];

export default function Landing() {
  const navigate = useNavigate();
  const { user } = useAuth();

  React.useEffect(() => {
    if (user) navigate(user.role === 'doctor' ? '/doctor' : '/patient');
  }, [user, navigate]);

  return (
    <div className="min-h-screen bg-surface" data-testid="landing-page">
      {/* Nav */}
      <nav className="fixed top-0 left-0 right-0 z-50 bg-surface/80 backdrop-blur-xl border-b border-surface-border">
        <div className="max-w-7xl mx-auto px-4 md:px-8 flex items-center justify-between h-16">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-primary-600 flex items-center justify-center">
              <Heart className="w-4 h-4 text-white" />
            </div>
            <span className="font-heading text-xl font-bold">SwasthaSetu</span>
          </div>
          <div className="flex items-center gap-3">
            <button onClick={() => navigate('/login')} className="px-4 py-2 text-sm font-medium text-text-secondary hover:text-text transition-colors" data-testid="nav-login-btn">
              Sign In
            </button>
            <button onClick={() => navigate('/register')} className="px-5 py-2 text-sm font-medium bg-primary-600 text-white rounded-full hover:bg-primary-700 transition-colors shadow-sm" data-testid="nav-register-btn">
              Get Started
            </button>
          </div>
        </div>
      </nav>

      {/* Hero */}
      <section className="pt-32 pb-20 px-4 md:px-8 relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-primary-50/60 via-transparent to-accent-50/30" />
        <div className="max-w-7xl mx-auto relative">
          <div className="grid lg:grid-cols-2 gap-12 lg:gap-16 items-center">
            <div className="animate-fade-in-up">
              <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-primary-100 text-primary-700 text-xs font-semibold mb-6 tracking-wide uppercase">
                <Activity className="w-3.5 h-3.5" />
                Healthcare Reimagined
              </div>
              <h1 className="font-heading text-4xl md:text-5xl lg:text-6xl font-bold text-text leading-tight mb-6">
                Your Health,{' '}
                <span className="text-primary-600">Connected</span>
              </h1>
              <p className="text-lg text-text-secondary leading-relaxed mb-8 max-w-lg">
                SwasthaSetu bridges the gap between doctors and patients with AI-powered health management, real-time tracking, and secure communication.
              </p>
              <div className="flex flex-wrap gap-4">
                <button onClick={() => navigate('/register')} className="inline-flex items-center gap-2 px-6 py-3 bg-primary-600 text-white rounded-full font-medium hover:bg-primary-700 transition-colors shadow-lg shadow-primary-600/25" data-testid="hero-get-started-btn">
                  Start Free <ArrowRight className="w-4 h-4" />
                </button>
                <button onClick={() => navigate('/login')} className="inline-flex items-center gap-2 px-6 py-3 border border-surface-border text-text rounded-full font-medium hover:bg-surface-container transition-colors" data-testid="hero-login-btn">
                  I'm a Doctor <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
            <div className="animate-fade-in-up stagger-2 relative">
              <div className="relative rounded-2xl overflow-hidden shadow-2xl shadow-primary-900/10">
                <img
                  src="https://images.unsplash.com/photo-1612636320854-776180f479d8?crop=entropy&cs=srgb&fm=jpg&ixid=M3w4NjA1MDV8MHwxfHNlYXJjaHw0fHxkb2N0b3IlMjBwcm9mZXNzaW9uYWwlMjBwb3J0cmFpdHxlbnwwfHx8fDE3NzEzOTQyNTN8MA&ixlib=rb-4.1.0&q=85"
                  alt="Healthcare Professional"
                  className="w-full h-80 lg:h-[440px] object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-primary-900/40 via-transparent to-transparent" />
              </div>
              {/* Floating card */}
              <div className="absolute -bottom-4 -left-4 bg-surface rounded-xl shadow-lg border border-surface-border p-4 animate-fade-in-up stagger-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-success/10 flex items-center justify-center">
                    <Activity className="w-5 h-5 text-success" />
                  </div>
                  <div>
                    <p className="text-xs text-text-muted">Daily Tracking</p>
                    <p className="text-sm font-semibold">98% Adherence</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Stats */}
      <section className="py-12 border-y border-surface-border bg-surface-dim">
        <div className="max-w-7xl mx-auto px-4 md:px-8">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
            {stats.map((s, i) => (
              <div key={i} className="text-center">
                <p className="font-heading text-3xl font-bold text-primary-600">{s.value}</p>
                <p className="text-sm text-text-muted mt-1">{s.label}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="py-20 px-4 md:px-8">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-14">
            <h2 className="font-heading text-3xl md:text-4xl font-bold mb-4">Everything You Need</h2>
            <p className="text-text-secondary max-w-xl mx-auto">A comprehensive platform designed to make healthcare management seamless for both practitioners and patients.</p>
          </div>
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {features.map((f, i) => (
              <div key={i} className={`group p-6 rounded-xl border border-surface-border bg-surface hover:shadow-lg hover:border-primary-200 transition-all duration-300 animate-fade-in-up stagger-${i % 3 + 1}`}>
                <div className="w-11 h-11 rounded-lg bg-primary-50 flex items-center justify-center mb-4 group-hover:bg-primary-100 transition-colors">
                  <f.icon className="w-5 h-5 text-primary-600" />
                </div>
                <h3 className="font-heading text-lg font-semibold mb-2">{f.title}</h3>
                <p className="text-sm text-text-secondary leading-relaxed">{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-20 px-4 md:px-8 bg-primary-900 text-white">
        <div className="max-w-3xl mx-auto text-center">
          <h2 className="font-heading text-3xl md:text-4xl font-bold mb-4">Ready to Transform Your Health Journey?</h2>
          <p className="text-primary-200 mb-8 text-lg">Join thousands of doctors and patients who trust SwasthaSetu for their healthcare needs.</p>
          <button onClick={() => navigate('/register')} className="inline-flex items-center gap-2 px-8 py-3.5 bg-white text-primary-900 rounded-full font-semibold hover:bg-primary-50 transition-colors shadow-lg" data-testid="cta-register-btn">
            Create Free Account <ArrowRight className="w-5 h-5" />
          </button>
        </div>
      </section>

      {/* Footer */}
      <footer className="py-8 px-4 md:px-8 border-t border-surface-border">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <Heart className="w-4 h-4 text-primary-600" />
            <span className="font-heading font-bold">SwasthaSetu</span>
          </div>
          <p className="text-sm text-text-muted">&copy; {new Date().getFullYear()} SwasthaSetu. All rights reserved.</p>
        </div>
      </footer>
    </div>
  );
}
