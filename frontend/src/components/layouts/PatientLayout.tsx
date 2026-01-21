
import React from 'react';
import { Outlet, Link, useLocation } from 'react-router-dom';
import { LayoutDashboard, Activity, Search, MessageSquare, LogOut, User, UserPlus } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

const PatientLayout: React.FC = () => {
    const location = useLocation();
    const { logout } = useAuth();

    const isActive = (path: string) => location.pathname === path;

    const navItems = [
        { path: '/patient/dashboard', icon: LayoutDashboard, label: 'Overview' },
        { path: '/patient/tracking', icon: Activity, label: 'Tracking' },
        { path: '/patient/food-search', icon: Search, label: 'Food Search' },
        { path: '/patient/find-doctors', icon: UserPlus, label: 'Find Doctors' },
        { path: '/patient/chat', icon: MessageSquare, label: 'Consultation' },
        { path: '/patient/profile', icon: User, label: 'Profile' },
    ];

    return (
        <div className="min-h-screen bg-slate-50 flex">
            {/* Desktop Sidebar */}
            <aside className="hidden md:flex flex-col w-64 bg-[#F0F4F9] border-r border-slate-200 h-screen sticky top-0 p-6 z-20 shadow-sm">
                <div className="flex items-center gap-2 mb-10 px-2">
                    <div className="bg-primary/10 p-2 rounded-xl">
                        <Activity className="h-6 w-6 text-primary" />
                    </div>
                    <span className="text-xl font-bold text-slate-800 tracking-tight">Swastha<span className="text-primary">Setu</span></span>
                </div>

                <nav className="flex-1 space-y-2">
                    {navItems.map((item) => (
                        <Link
                            key={item.path}
                            to={item.path}
                            className={`flex items-center gap-3 px-4 py-3.5 rounded-full transition-all duration-200 group w-full outline-none focus:outline-none ${isActive(item.path)
                                ? 'bg-[#C2E7FF] text-[#001D35] font-bold'
                                : 'text-slate-500 hover:bg-white/50 hover:text-slate-900 font-medium'
                                }`}
                        >
                            <item.icon className={`w-5 h-5 ${isActive(item.path) ? 'text-[#001D35]' : 'text-slate-400 group-hover:text-slate-600 transition-colors'}`} />
                            <span className="text-sm tracking-tight">{item.label}</span>
                        </Link>
                    ))}
                </nav>

                {/* Sidebar Footer */}
                <div className="mt-auto pt-6 border-t border-slate-100">
                    <div className="bg-slate-50 p-4 rounded-2xl mb-4">
                        <p className="text-xs text-slate-400 font-semibold mb-1">YOUR PLAN</p>
                        <p className="text-sm font-bold text-slate-700">Premium Care</p>
                    </div>
                    <button onClick={logout} className="flex items-center gap-3 px-4 py-2 text-slate-500 hover:text-red-500 transition-colors w-full text-left">
                        <LogOut className="w-5 h-5" />
                        <span className="font-medium text-sm">Sign Out</span>
                    </button>
                </div>
            </aside>

            {/* Main Content Area */}
            <div className="flex-1 flex flex-col min-w-0 h-screen overflow-hidden">
                {/* Mobile Header (optional if needed, or rely on page headers) */}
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
                        {/* <span className="text-[10px] font-medium">{item.label}</span> */}
                    </Link>
                ))}
            </nav>
        </div>
    );
};

export default PatientLayout;
