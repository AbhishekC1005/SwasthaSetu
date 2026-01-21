
import React from 'react';
import { Outlet, Link, useLocation } from 'react-router-dom';
import { LayoutDashboard, Users, MessageSquare, LogOut, User, Stethoscope, Bell } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

const DoctorLayout: React.FC = () => {
    const location = useLocation();
    const { logout, user } = useAuth();

    const isActive = (path: string) => location.pathname === path;

    const navItems = [
        { path: '/doctor/dashboard', icon: LayoutDashboard, label: 'Overview' },
        { path: '/doctor/patients', icon: Users, label: 'My Patients' },
        { path: '/doctor/requests', icon: Bell, label: 'Requests' },
        { path: '/doctor/chat', icon: MessageSquare, label: 'Consultation' },
        { path: '/doctor/profile', icon: User, label: 'Profile' },
    ];

    return (
        <div className="min-h-screen bg-slate-50 flex">
            {/* Desktop Sidebar */}
            <aside className="hidden md:flex flex-col w-64 bg-[#F0F4F9] border-r border-slate-200 h-screen sticky top-0 p-6 z-20 shadow-sm">
                <div className="flex items-center gap-2 mb-10 px-2">
                    <div className="bg-primary/10 p-2.5 rounded-xl">
                        <Stethoscope className="h-6 w-6 text-primary" />
                    </div>
                    <div>
                        <span className="text-xl font-bold text-slate-800 tracking-tight">Swastha<span className="text-primary">Setu</span></span>
                        <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider mt-0.5">Doctor Portal</p>
                    </div>
                </div>

                <div className="mb-6 px-4 py-3 bg-slate-50 rounded-xl border border-slate-100 flex items-center gap-3">
                    <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center text-primary font-bold text-xs border border-white shadow-sm">
                        Dr
                    </div>
                    <div className="overflow-hidden">
                        <p className="text-sm font-bold text-slate-900 truncate">Dr. {user?.full_name?.split(' ')[0]}</p>
                        <p className="text-xs text-green-500 font-medium flex items-center gap-1">● Online</p>
                    </div>
                </div>

                <nav className="flex-1 space-y-2">
                    {navItems.map((item) => (
                        <Link
                            key={item.path}
                            to={item.path}
                            className={`flex items-center gap-3 px-4 py-3.5 rounded-full transition-all duration-200 group w-full outline-none focus:outline-none ${isActive(item.path)
                                ? 'bg-blue-50 text-user font-bold'
                                : 'text-slate-500 hover:bg-slate-50 hover:text-slate-900 font-medium'
                                }`}
                        >
                            <item.icon className={`w-5 h-5 ${isActive(item.path) ? 'text-primary' : 'text-slate-400 group-hover:text-slate-600 transition-colors'}`} />
                            <span className="text-sm tracking-tight">{item.label}</span>
                        </Link>
                    ))}
                </nav>

                {/* Sidebar Footer */}
                <div className="mt-auto pt-6 border-t border-slate-100">
                    <button onClick={logout} className="flex items-center gap-3 px-4 py-2 text-slate-500 hover:text-red-500 transition-colors w-full text-left">
                        <LogOut className="w-5 h-5" />
                        <span className="font-medium text-sm">Sign Out</span>
                    </button>
                </div>
            </aside>

            {/* Main Content Area */}
            <div className="flex-1 flex flex-col min-w-0 h-screen overflow-hidden">
                <div className="flex-1 overflow-y-auto pb-24 md:pb-0 relative">
                    <Outlet />
                </div>
            </div>

            {/* Mobile Bottom Navigation */}
            <nav className="md:hidden fixed bottom-0 w-full bg-white/90 backdrop-blur-lg border-t border-slate-200 px-6 py-3 flex justify-between items-center z-50 rounded-t-3xl shadow-[0_-5px_20px_-5px_rgba(0,0,0,0.1)]">
                {navItems.map((item) => (
                    <Link
                        key={item.path}
                        to={item.path}
                        className={`flex flex-col items-center gap-1 transition-all ${isActive(item.path) ? 'text-primary' : 'text-slate-400'}`}
                    >
                        <div className={`p-2 rounded-xl transition-all ${isActive(item.path) ? 'bg-primary/10 translate-y-[-5px]' : ''}`}>
                            <item.icon className={`w-6 h-6 ${isActive(item.path) ? 'fill-primary/20' : ''}`} />
                        </div>
                    </Link>
                ))}
            </nav>
        </div>
    );
};

export default DoctorLayout;
