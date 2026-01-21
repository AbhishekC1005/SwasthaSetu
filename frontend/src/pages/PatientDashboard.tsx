
import React, { useEffect, useState } from 'react';
import {
    Activity,
    Droplets,
    Check,
    MessageSquare,
    Utensils,
    Search,
    Flame,
    Calendar
} from 'lucide-react';
import api from '../api';
import { Link } from 'react-router-dom';

interface ScheduleItem {
    id: string;
    title: string;
    subtitle: string;
    time: string;
    type: 'meal' | 'medicine';
    status: 'pending' | 'completed' | 'skipped';
    calories: number;
}

interface DashboardStats {
    calories_consumed: number;
    calories_goal: number;
    water_ml: number;
    water_goal: number;
    steps: number;
    steps_goal: number;
}

const CircularProgress = ({ value, max, color, icon: Icon, unit, title, onClick, hoverBorder }: any) => {
    // Reduced size for compactness
    const radius = 28;
    const circumference = 2 * Math.PI * radius;
    const percentage = Math.min(value / max, 1);
    const strokeDashoffset = circumference - (percentage * circumference);

    return (
        <div
            onClick={onClick}
            // p-4 reduced padding, border-slate-300 for clearer border
            className={`bg-white p-4 rounded-xl border border-slate-300 relative overflow-hidden flex items-center justify-between cursor-pointer transition-colors duration-300 ${hoverBorder}`}
        >
            <div className="flex flex-col justify-center h-full">
                <div className="flex items-center gap-2 mb-1">
                    <div className={`p-1.5 rounded-lg ${color.bg} ${color.text}`}>
                        <Icon className="w-3.5 h-3.5" />
                    </div>
                    <span className="font-bold text-slate-700 text-sm">{title}</span>
                </div>

                <div className="mt-1">
                    <div className="flex items-baseline gap-1">
                        <span className="text-xl font-bold text-slate-900 tracking-tight">{typeof value === 'number' ? value.toLocaleString() : value}</span>
                        <span className="text-[10px] font-bold text-slate-400 uppercase">{unit}</span>
                    </div>
                    <p className="text-[10px] font-semibold text-slate-400">of {max.toLocaleString()}</p>
                </div>

                {onClick && (
                    <div className="mt-2 flex items-center gap-1.5 text-[10px] font-bold text-[#669DF6] group transition-colors">
                        <span>+ Add 250ml</span>
                    </div>
                )}
            </div>

            {/* w-16 h-16 (64px) reduced from 80px */}
            <div className="relative w-16 h-16 flex-shrink-0">
                <svg className="w-full h-full transform -rotate-90">
                    <circle
                        cx="32"
                        cy="32"
                        r={radius}
                        stroke="currentColor"
                        strokeWidth="5"
                        fill="transparent"
                        className="text-slate-100"
                    />
                    <circle
                        cx="32"
                        cy="32"
                        r={radius}
                        stroke="currentColor"
                        strokeWidth="5"
                        fill="transparent"
                        strokeDasharray={circumference}
                        strokeDashoffset={strokeDashoffset}
                        strokeLinecap="round"
                        className={`${color.stroke} transition-all duration-1000 ease-out`}
                    />
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                    <span className="text-xs font-bold text-slate-700">{Math.round(percentage * 100)}%</span>
                </div>
            </div>
        </div>
    );
};

const PatientDashboard: React.FC = () => {
    const date = new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' });

    const [stats, setStats] = useState<DashboardStats>({
        calories_consumed: 0,
        calories_goal: 2000,
        water_ml: 0,
        water_goal: 2500,
        steps: 0,
        steps_goal: 10000
    });
    const [schedule, setSchedule] = useState<ScheduleItem[]>([]);
    const [loading, setLoading] = useState(true);

    const fetchOverview = async () => {
        try {
            const res = await api.get('/patient/overview');
            setStats(res.data.stats);
            setSchedule(res.data.schedule);
        } catch (err) {
            console.error("Failed to fetch dashboard data", err);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchOverview();
    }, []);

    const handleLogWater = async () => {
        try {
            setStats(prev => ({ ...prev, water_ml: prev.water_ml + 250 }));
            await api.post('/patient/action/water', { amount_ml: 250 });
        } catch (err) {
            console.error(err);
        }
    };

    const handleToggleItem = async (item: ScheduleItem) => {
        const newStatus = item.status === 'completed' ? 'pending' : 'completed';

        setSchedule(prev => prev.map(i => i.id === item.id ? { ...i, status: newStatus } : i));

        if (item.type === 'meal') {
            const calDiff = item.calories * (newStatus === 'completed' ? 1 : -1);
            setStats(prev => ({ ...prev, calories_consumed: prev.calories_consumed + calDiff }));
        }

        try {
            let rawName = item.title;
            if (item.type === 'medicine') {
                rawName = item.title.replace("Medication - ", "");
            }

            await api.post('/patient/action/toggle', {
                item_type: item.type,
                name: rawName,
                status: newStatus,
                calories: item.calories
            });
        } catch (err) {
            console.error(err);
            fetchOverview();
        }
    };

    if (loading) return (
        <div className="min-h-screen flex items-center justify-center bg-slate-50">
            <div className="animate-pulse flex flex-col items-center">
                <Activity className="w-10 h-10 text-primary mb-4 animate-bounce" />
                <p className="text-slate-500 font-medium">Loading your health data...</p>
            </div>
        </div>
    );

    const waterPercentage = Math.min((stats.water_ml / stats.water_goal) * 100, 100);
    const calPercentage = Math.min((stats.calories_consumed / stats.calories_goal) * 100, 100);

    return (
        <div className="p-6 md:p-8 max-w-7xl mx-auto space-y-8 font-sans text-slate-800">
            {/* Header Section */}
            <header className="flex flex-col md:flex-row justify-between items-start md:items-end gap-4 pb-2">
                <div>
                    <h1 className="text-3xl font-bold text-slate-900 tracking-tight">Hello, Patient</h1>
                    <div className="flex items-center gap-2 text-slate-500 mt-2 font-medium">
                        <Calendar className="w-4 h-4" />
                        {date}
                    </div>
                </div>
            </header>

            {/* Vitals & Quick Stats Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <CircularProgress
                    title="Calories"
                    value={stats.calories_consumed}
                    max={stats.calories_goal}
                    unit="kcal"
                    icon={Flame}
                    // Google Red (Fresh)
                    color={{ bg: 'bg-[#EE675C]/10', text: 'text-[#EE675C]', stroke: 'text-[#EE675C]' }}
                    hoverBorder="hover:border-[#EE675C]"
                />
                <CircularProgress
                    title="Hydration"
                    value={stats.water_ml}
                    max={stats.water_goal}
                    unit="ml"
                    icon={Droplets}
                    // Google Blue (Fresh)
                    color={{ bg: 'bg-[#669DF6]/10', text: 'text-[#669DF6]', stroke: 'text-[#669DF6]' }}
                    onClick={handleLogWater}
                    hoverBorder="hover:border-[#669DF6]"
                />
            </div>

            {/* Main Action Sections */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                {/* Schedule / Tasks */}
                <div className="lg:col-span-2 space-y-6">
                    <div className="flex justify-between items-center">
                        <h2 className="text-xl font-bold text-slate-900">Today's Schedule</h2>
                    </div>

                    <div className="bg-white border border-slate-200 rounded-2xl p-6">
                        {schedule.length === 0 && (
                            <div className="py-12 text-center text-slate-400 flex flex-col items-center">
                                <Check className="w-12 h-12 mb-3 bg-slate-50 p-3 rounded-full" />
                                <p>You're all caught up! No tasks scheduled.</p>
                            </div>
                        )}

                        <div className="space-y-3">
                            {[...schedule]
                                .sort((a, b) => (a.status === 'completed' ? 1 : 0) - (b.status === 'completed' ? 1 : 0))
                                .map((item) => (
                                    <div
                                        key={item.id}
                                        onClick={() => handleToggleItem(item)}
                                        // Google Calendar Layout
                                        className={`relative flex items-start gap-4 p-4 rounded-xl border border-transparent transition-all cursor-pointer group 
                                        ${item.status === 'completed'
                                                ? 'bg-slate-50'
                                                : item.type === 'meal'
                                                    ? 'bg-[#FCC934]/10 hover:bg-[#FCC934]/20'
                                                    : 'bg-[#EE675C]/10 hover:bg-[#EE675C]/20'
                                            }`}
                                    >
                                        {/* Time Column */}
                                        <div className="flex flex-col items-center pt-0.5 md:w-16 flex-shrink-0">
                                            <span className={`text-sm font-bold tracking-tight ${item.status === 'completed' ? 'text-slate-400' : 'text-slate-700'}`}>
                                                {item.time.split(' ')[0]}
                                            </span>
                                            <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wide">
                                                {item.time.split(' ')[1]}
                                            </span>
                                        </div>

                                        {/* Color Indicator Strip */}
                                        <div className={`w-1 h-10 rounded-full mt-0.5 flex-shrink-0 
                                        ${item.status === 'completed' ? 'bg-slate-200' :
                                                item.type === 'meal' ? 'bg-[#FCC934]' : 'bg-[#EE675C]'
                                            }
                                    `}></div>

                                        {/* Content */}
                                        <div className="flex-1 min-w-0">
                                            <div className="flex items-start justify-between gap-4">
                                                <div>
                                                    <h3 className={`font-semibold text-base text-slate-800 leading-snug ${item.status === 'completed' ? 'line-through decoration-2 decoration-slate-300 text-slate-400' : ''}`}>
                                                        {item.title}
                                                    </h3>
                                                    <p className={`text-sm mt-0.5 ${item.status === 'completed' ? 'text-slate-400' : 'text-slate-500'}`}>{item.subtitle}</p>
                                                </div>

                                                {/* Custom Google Task Checkbox */}
                                                <div className={`w-6 h-6 rounded-full border-2 flex items-center justify-center flex-shrink-0 transition-all duration-300
                                                ${item.status === 'completed'
                                                        ? 'bg-[#5BB974] border-[#5BB974] text-white scale-100'
                                                        : 'border-slate-300 group-hover:border-[#669DF6] bg-white'
                                                    }
                                            `}>
                                                    {item.status === 'completed' && <Check className="w-4 h-4" />}
                                                </div>
                                            </div>

                                            {/* Metadata */}
                                            <div className="flex items-center gap-3 mt-2">
                                                {item.calories > 0 && !item.status.includes('completed') && (
                                                    <div className={`flex items-center gap-1 text-xs font-bold px-2 py-0.5 rounded-md ${item.type === 'meal' ? 'bg-[#FCC934]/20 text-[#E6B022]' : 'bg-[#EE675C]/20 text-[#EE675C]'}`}>
                                                        <Flame className="w-3 h-3" />
                                                        {item.calories} kcal
                                                    </div>
                                                )}
                                            </div>
                                        </div>
                                    </div>
                                ))}
                        </div>
                    </div>
                </div>

                {/* Insight / Assistant */}
                <div className="space-y-6">
                    <h2 className="text-xl font-bold text-slate-900">Insights</h2>

                    <div className="bg-gradient-to-br from-primary/10 via-primary/5 to-transparent border border-primary/20 rounded-2xl p-6 relative overflow-hidden">
                        <div className="absolute top-0 right-0 p-4 opacity-10">
                            <Activity className="w-24 h-24 text-primary" />
                        </div>
                        <h3 className="font-bold text-primary mb-3 flex items-center gap-2 relative z-10">
                            <Activity className="w-5 h-5" /> Health Tips
                        </h3>
                        <p className="text-slate-700 text-sm leading-relaxed mb-4 relative z-10">
                            {waterPercentage >= 80 && "You're smashing your hydration goal! Maintaining this helps energy levels. "}
                            {calPercentage >= 50 && "You're halfway through your nutrition goal. Keep choosing balanced meals. "}
                            {waterPercentage < 50 && calPercentage < 50 && "Let's get some momentum going! A glass of water is a great start."}
                        </p>
                    </div>

                    <div className="bg-white border border-slate-200 rounded-2xl p-6">
                        <h3 className="font-bold text-slate-900 mb-4">Quick Actions</h3>
                        <div className="grid grid-cols-2 gap-3">
                            {/* Log Water - Blue */}
                            <button
                                onClick={handleLogWater}
                                className="flex flex-col items-center justify-center p-4 rounded-xl bg-[#669DF6]/10 hover:bg-[#669DF6]/20 text-[#669DF6] transition-colors gap-2 group"
                            >
                                <div className="p-3 bg-white rounded-full shadow-sm group-hover:scale-110 transition-transform">
                                    <Droplets className="w-6 h-6 fill-current" />
                                </div>
                                <span className="font-bold text-sm">Log Water</span>
                            </button>

                            {/* Food Search - Yellow */}
                            <Link
                                to="/patient/food-search"
                                className="flex flex-col items-center justify-center p-4 rounded-xl bg-[#FCC934]/10 hover:bg-[#FCC934]/20 text-[#E6B022] transition-colors gap-2 group text-center"
                            >
                                <div className="p-3 bg-white rounded-full shadow-sm group-hover:scale-110 transition-transform">
                                    <Utensils className="w-6 h-6" />
                                </div>
                                <span className="font-bold text-sm">Food Search</span>
                            </Link>

                            {/* Find Doctor - Green */}
                            <Link
                                to="/patient/find-doctors"
                                className="flex flex-col items-center justify-center p-4 rounded-xl bg-[#5BB974]/10 hover:bg-[#5BB974]/20 text-[#5BB974] transition-colors gap-2 group text-center"
                            >
                                <div className="p-3 bg-white rounded-full shadow-sm group-hover:scale-110 transition-transform">
                                    <Search className="w-6 h-6" />
                                </div>
                                <span className="font-bold text-sm">Find Doctor</span>
                            </Link>

                            {/* Consult - Blue Solid */}
                            <Link
                                to="/patient/chat"
                                className="flex flex-col items-center justify-center p-4 rounded-xl bg-[#669DF6] hover:bg-[#4285F4] text-white transition-colors gap-2 group text-center"
                            >
                                <div className="p-3 bg-white/20 rounded-full group-hover:scale-110 transition-transform">
                                    <MessageSquare className="w-6 h-6" />
                                </div>
                                <span className="font-bold text-sm">Consult</span>
                            </Link>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default PatientDashboard;
