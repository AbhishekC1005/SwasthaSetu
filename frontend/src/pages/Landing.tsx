
import React from 'react';
import { Link } from 'react-router-dom';
import { Activity, Heart, Shield, Users, ArrowRight, CheckCircle } from 'lucide-react';

const Landing: React.FC = () => {
    return (
        <div className="min-h-screen bg-slate-50 overflow-hidden relative">
            {/* Background Blobs */}
            <div className="absolute top-0 left-0 w-full h-full overflow-hidden z-0 pointer-events-none">
                <div className="absolute top-[-10%] left-[-10%] w-[50%] h-[50%] bg-primary/20 rounded-full blur-[100px] animate-float opacity-70"></div>
                <div className="absolute bottom-[-10%] right-[-10%] w-[50%] h-[50%] bg-accent/20 rounded-full blur-[100px] animate-float opacity-70" style={{ animationDelay: '2s' }}></div>
            </div>

            {/* Navigation */}
            <nav className="relative z-10 w-full max-w-7xl mx-auto px-6 py-6 flex justify-between items-center">
                <div className="flex items-center gap-2">
                    <div className="bg-primary/10 p-2 rounded-lg backdrop-blur-sm">
                        <Heart className="w-8 h-8 text-primary" fill="currentColor" fillOpacity={0.2} />
                    </div>
                    <span className="text-2xl font-bold text-slate-800 tracking-tight">Swastha<span className="text-primary">Setu</span></span>
                </div>
                <div className="flex items-center gap-4">
                    <Link to="/login" className="px-6 py-2 text-slate-600 hover:text-primary font-medium transition-colors">Login</Link>
                    <Link to="/register" className="px-6 py-2 bg-primary text-white rounded-full font-medium shadow-lg shadow-primary/30 hover:shadow-xl hover:scale-105 transition-all">Get Started</Link>
                </div>
            </nav>

            {/* Hero Section */}
            <section className="relative z-10 max-w-7xl mx-auto px-6 pt-16 pb-32 flex flex-col md:flex-row items-center gap-12">
                <div className="flex-1 space-y-8 animate-fade-in-up">
                    <div className="inline-flex items-center gap-2 px-4 py-2 bg-white/50 backdrop-blur-md rounded-full border border-white/50 shadow-sm text-sm font-semibold text-primary">
                        <span className="relative flex h-3 w-3">
                            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-primary opacity-75"></span>
                            <span className="relative inline-flex rounded-full h-3 w-3 bg-primary"></span>
                        </span>
                        Reimagining Healthcare
                    </div>

                    <h1 className="text-5xl md:text-7xl font-extrabold text-slate-900 leading-[1.1]">
                        Your Bridge to <br />
                        <span className="text-transparent bg-clip-text bg-gradient-to-r from-primary to-accent">Better Health</span>
                    </h1>

                    <p className="text-xl text-slate-600 max-w-lg leading-relaxed">
                        Connect seamlessly with doctors, track your nutrition, and manage your medication in one unified platform.
                    </p>

                    <div className="flex flex-col sm:flex-row gap-4 pt-4">
                        <Link to="/register" className="flex items-center justify-center gap-2 px-8 py-4 bg-slate-900 text-white rounded-2xl font-semibold shadow-2xl hover:bg-slate-800 transition-all hover:-translate-y-1">
                            Start Your Journey <ArrowRight className="w-5 h-5" />
                        </Link>
                        <Link to="/login" className="flex items-center justify-center gap-2 px-8 py-4 bg-white text-slate-900 rounded-2xl font-semibold border border-slate-200 shadow-xl hover:bg-slate-50 transition-all hover:-translate-y-1">
                            I'm a Doctor
                        </Link>
                    </div>

                    <div className="flex items-center gap-6 pt-8 text-sm font-medium text-slate-500">
                        <div className="flex items-center gap-2"><CheckCircle className="w-5 h-5 text-accent" /> HIPAA Compliant</div>
                        <div className="flex items-center gap-2"><CheckCircle className="w-5 h-5 text-accent" /> Smart Tracking</div>
                        <div className="flex items-center gap-2"><CheckCircle className="w-5 h-5 text-accent" /> 24/7 Access</div>
                    </div>
                </div>

                {/* Hero Image/Card */}
                <div className="flex-1 relative w-full max-w-lg md:max-w-none">
                    <div className="relative glass p-6 rounded-3xl shadow-2xl skew-y-1 rotate-1 hover:rotate-0 hover:skew-y-0 transition-all duration-700">
                        {/* Mock UI Content */}
                        <div className="flex items-center justify-between mb-6">
                            <div className="flex items-center gap-3">
                                <div className="w-12 h-12 rounded-full bg-primary/20 flex items-center justify-center text-primary font-bold text-xl">DR</div>
                                <div>
                                    <h3 className="font-bold text-slate-900">Dr. Sharma</h3>
                                    <p className="text-xs text-slate-500">Cardiologist</p>
                                </div>
                            </div>
                            <div className="bg-green-100 text-green-700 px-3 py-1 rounded-full text-xs font-bold">Online</div>
                        </div>
                        <div className="space-y-4">
                            <div className="p-4 bg-slate-50 rounded-xl border border-slate-100">
                                <div className="flex justify-between items-center mb-2">
                                    <h4 className="font-semibold text-slate-700">Daily Progress</h4>
                                    <span className="text-primary font-bold">85%</span>
                                </div>
                                <div className="w-full bg-slate-200 rounded-full h-2">
                                    <div className="bg-primary h-2 rounded-full w-[85%]"></div>
                                </div>
                            </div>
                            <div className="flex gap-4">
                                <div className="flex-1 p-4 bg-blue-50 rounded-xl border border-blue-100 flex flex-col items-center gap-2">
                                    <Activity className="w-6 h-6 text-blue-500" />
                                    <span className="text-xs font-semibold text-blue-700">Vitals</span>
                                </div>
                                <div className="flex-1 p-4 bg-green-50 rounded-xl border border-green-100 flex flex-col items-center gap-2">
                                    <div className="w-6 h-6 text-green-500 font-bold text-center">🍎</div>
                                    <span className="text-xs font-semibold text-green-700">Diet</span>
                                </div>
                                <div className="flex-1 p-4 bg-purple-50 rounded-xl border border-purple-100 flex flex-col items-center gap-2">
                                    <Shield className="w-6 h-6 text-purple-500" />
                                    <span className="text-xs font-semibold text-purple-700">Meds</span>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Floating Cards */}
                    <div className="absolute top-10 -right-10 bg-white p-4 rounded-2xl shadow-xl animate-float" style={{ animationDelay: '1s' }}>
                        <Heart className="w-8 h-8 text-rose-500 fill-rose-500" />
                    </div>
                    <div className="absolute -bottom-5 -left-5 bg-white p-4 rounded-2xl shadow-xl animate-float" style={{ animationDelay: '3s' }}>
                        <div className="flex items-center gap-2">
                            <Users className="w-5 h-5 text-primary" />
                            <span className="font-bold text-slate-700">5k+ Users</span>
                        </div>
                    </div>
                </div>
            </section>

            {/* Features Grid */}
            <section className="relative z-10 max-w-7xl mx-auto px-6 py-24">
                <div className="text-center mb-16">
                    <h2 className="text-3xl font-bold text-slate-900 mb-4">Why Swastha Setu?</h2>
                    <p className="text-slate-600 max-w-2xl mx-auto">We provide the tools you need to take control of your health journey, backed by medical professionals.</p>
                </div>

                <div className="grid md:grid-cols-3 gap-8">
                    {[
                        { icon: Users, title: "Doctor Connect", desc: "Direct chat and plan management with your personal doctor.", color: "text-blue-500", bg: "bg-blue-50" },
                        { icon: Activity, title: "Smart Tracking", desc: "Log meals and medications with ease. Visualize your progress.", color: "text-green-500", bg: "bg-green-50" },
                        { icon: Shield, title: "Secure & Private", desc: "Your health data is encrypted and secure, compliant with standards.", color: "text-purple-500", bg: "bg-purple-50" }
                    ].map((feature, i) => (
                        <div key={i} className="group p-8 bg-white rounded-3xl border border-slate-100 shadow-lg hover:shadow-2xl hover:-translate-y-2 transition-all duration-300">
                            <div className={`w-14 h-14 ${feature.bg} rounded-2xl flex items-center justify-center mb-6 group-hover:scale-110 transition-transform`}>
                                <feature.icon className={`w-7 h-7 ${feature.color}`} />
                            </div>
                            <h3 className="text-xl font-bold text-slate-900 mb-3">{feature.title}</h3>
                            <p className="text-slate-500 leading-relaxed">{feature.desc}</p>
                        </div>
                    ))}
                </div>
            </section>

        </div>
    );
};

export default Landing;
