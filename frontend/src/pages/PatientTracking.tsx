
import React, { useEffect, useState } from 'react';
import { Sparkles, Pill, Utensils, Check, Calendar, Activity, TrendingUp } from 'lucide-react';
import api from '../api';

const PatientTracking: React.FC = () => {
    const [activeTab, setActiveTab] = useState<'diet' | 'medicine'>('diet');
    const [loading, setLoading] = useState(true);
    const [schedule, setSchedule] = useState<any[]>([]);

    // Stats for Progress Card
    const [stats, setStats] = useState({
        diet: { total: 0, completed: 0 },
        medicine: { total: 0, completed: 0 }
    });

    const fetchData = async () => {
        try {
            const res = await api.get('/patient/overview');
            const sched = res.data.schedule || [];
            setSchedule(sched);
            calculateStats(sched);
        } catch (err) {
            console.error(err);
        } finally {
            setLoading(false);
        }
    };

    const calculateStats = (items: any[]) => {
        const dietItems = items.filter(i => i.type === 'meal');
        const medItems = items.filter(i => i.type === 'medicine');

        setStats({
            diet: {
                total: dietItems.length,
                completed: dietItems.filter(i => i.status === 'completed').length
            },
            medicine: {
                total: medItems.length,
                completed: medItems.filter(i => i.status === 'completed').length
            }
        });
    };

    useEffect(() => {
        fetchData();
    }, []);

    const toggleItem = async (item: any) => {
        // Optimistic update
        const newStatus = item.status === 'completed' ? 'pending' : 'completed';
        const updatedSchedule = schedule.map(i => i.id === item.id ? { ...i, status: newStatus } : i);
        setSchedule(updatedSchedule);
        calculateStats(updatedSchedule);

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
            fetchData(); // revert
        }
    };

    // Filter items based on active tab
    const filteredItems = schedule.filter(item => {
        if (activeTab === 'diet') return item.type === 'meal';
        if (activeTab === 'medicine') return item.type === 'medicine';
        return false;
    });

    if (loading) return (
        <div className="min-h-screen flex items-center justify-center bg-slate-50">
            <div className="animate-pulse flex flex-col items-center">
                <Activity className="w-10 h-10 text-primary mb-4 animate-bounce" />
                <p className="text-slate-500 font-medium">Loading tracking data...</p>
            </div>
        </div>
    );

    const currentStats = activeTab === 'diet' ? stats.diet : stats.medicine;
    const progressPercentage = currentStats.total > 0 ? Math.round((currentStats.completed / currentStats.total) * 100) : 0;

    return (
        <div className="p-6 md:p-8 max-w-7xl mx-auto space-y-8 font-sans text-slate-800">
            {/* Header Section */}
            <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-4 pb-2">
                <div>
                    <h1 className="text-3xl font-bold text-slate-900 tracking-tight">Tracking</h1>
                    <p className="text-slate-500 font-medium mt-1">Manage and track your daily logs.</p>
                </div>
            </div>

            {/* Content Grid */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                {/* Main List Column */}
                <div className="lg:col-span-2 space-y-6">

                    {/* Tabs */}
                    <div className="flex p-1 bg-slate-100 rounded-xl w-fit">
                        <button
                            onClick={() => setActiveTab('diet')}
                            className={`px-6 py-2.5 rounded-lg text-sm font-bold transition-all duration-300 flex items-center gap-2 ${activeTab === 'diet'
                                    ? 'bg-white text-slate-800 shadow-sm scale-100'
                                    : 'text-slate-500 hover:text-slate-700'
                                }`}
                        >
                            <Utensils className="w-4 h-4" />
                            Diet Plan
                        </button>
                        <button
                            onClick={() => setActiveTab('medicine')}
                            className={`px-6 py-2.5 rounded-lg text-sm font-bold transition-all duration-300 flex items-center gap-2 ${activeTab === 'medicine'
                                    ? 'bg-white text-slate-800 shadow-sm scale-100'
                                    : 'text-slate-500 hover:text-slate-700'
                                }`}
                        >
                            <Pill className="w-4 h-4" />
                            Medicine
                        </button>
                    </div>

                    {/* Task List */}
                    <div className="space-y-4">
                        {filteredItems.length === 0 && (
                            <div className="py-12 border-2 border-dashed border-slate-200 rounded-2xl flex flex-col items-center text-center text-slate-400">
                                <Sparkles className="w-10 h-10 mb-3 text-slate-300" />
                                <p>No {activeTab} items scheduled for today.</p>
                            </div>
                        )}

                        {filteredItems.map((item) => (
                            <div
                                key={item.id}
                                onClick={() => toggleItem(item)}
                                className={`group relative p-5 rounded-2xl border transition-all duration-300 cursor-pointer flex items-center gap-5 overflow-hidden
                                    ${item.status === 'completed'
                                        ? 'bg-slate-50 border-transparent opacity-75'
                                        : activeTab === 'diet'
                                            ? 'bg-white border-slate-200 hover:border-[#FCC934] hover:shadow-lg hover:shadow-[#FCC934]/5 hover:scale-[1.01]'
                                            : 'bg-white border-slate-200 hover:border-[#5BB974] hover:shadow-lg hover:shadow-[#5BB974]/5 hover:scale-[1.01]'
                                    }
                                `}
                            >
                                {/* Fresh Dim Color Background Tint */}
                                <div className={`absolute inset-0 opacity-[0.03] pointer-events-none transition-colors duration-300 
                                    ${activeTab === 'diet' ? 'bg-[#FCC934]' : 'bg-[#5BB974]'}
                                `}></div>

                                {/* Icon Circle */}
                                <div className={`w-12 h-12 rounded-full flex items-center justify-center flex-shrink-0 transition-all duration-500
                                    ${item.status === 'completed'
                                        ? 'bg-slate-200 text-slate-400'
                                        : activeTab === 'diet'
                                            ? 'bg-[#FCC934]/10 text-[#E6B022] group-hover:bg-[#FCC934] group-hover:text-white'
                                            : 'bg-[#5BB974]/10 text-[#5BB974] group-hover:bg-[#5BB974] group-hover:text-white'
                                    }
                                `}>
                                    {item.status === 'completed' ? <Check className="w-5 h-5" /> : (activeTab === 'diet' ? <Utensils className="w-5 h-5" /> : <Pill className="w-5 h-5" />)}
                                </div>

                                {/* Content */}
                                <div className="flex-1 min-w-0 z-10">
                                    <h3 className={`text-lg font-bold transition-colors ${item.status === 'completed' ? 'text-slate-400 line-through decoration-2 decoration-slate-300' : 'text-slate-800'}`}>
                                        {item.title}
                                    </h3>
                                    <div className="flex items-center gap-2 mt-1 text-sm font-medium">
                                        <span className={`${item.status === 'completed' ? 'text-slate-400' : 'text-slate-500'}`}>{item.subtitle}</span>
                                        <span className="text-slate-300">•</span>
                                        <span className={`${item.status === 'completed' ? 'text-slate-400' : 'text-slate-500'}`}>{item.time}</span>
                                        {item.calories > 0 && (
                                            <>
                                                <span className="text-slate-300">•</span>
                                                <span className={`${item.status === 'completed' ? 'text-slate-400' : 'text-orange-500'}`}>{item.calories} kcal</span>
                                            </>
                                        )}
                                    </div>
                                </div>

                                {/* Checkbox Action */}
                                <div className={`w-6 h-6 rounded-full border-2 flex items-center justify-center transition-all duration-300 z-10
                                    ${item.status === 'completed'
                                        ? 'border-transparent bg-slate-300 text-white scale-100'
                                        : activeTab === 'diet'
                                            ? 'border-slate-300 text-transparent group-hover:border-[#FCC934]'
                                            : 'border-slate-300 text-transparent group-hover:border-[#5BB974]'
                                    }
                                `}>
                                    <Check className="w-3.5 h-3.5" />
                                </div>
                            </div>
                        ))}
                    </div>
                </div>

                {/* Sidebar - Progress & Insight */}
                <div className="space-y-6">
                    {/* Daily Progress Card */}
                    <div className="bg-white p-6 rounded-2xl border border-slate-200">
                        <div className="flex items-center justify-between mb-4">
                            <h3 className="font-bold text-slate-900">Daily Progress</h3>
                            <TrendingUp className="w-5 h-5 text-slate-400" />
                        </div>

                        <div className="flex items-end gap-2 mb-2">
                            <span className="text-4xl font-bold text-slate-900">{progressPercentage}%</span>
                            <span className="text-sm font-bold text-slate-400 mb-1.5">completed</span>
                        </div>

                        <div className="h-2 w-full bg-slate-100 rounded-full overflow-hidden">
                            <div
                                className={`h-full rounded-full transition-all duration-1000 ease-out ${activeTab === 'diet' ? 'bg-[#FCC934]' : 'bg-[#5BB974]'}`}
                                style={{ width: `${progressPercentage}%` }}
                            ></div>
                        </div>

                        <div className="mt-4 flex justify-between text-xs font-bold text-slate-400 uppercase tracking-wide">
                            <span>{currentStats.completed} Done</span>
                            <span>{currentStats.total - currentStats.completed} Remaining</span>
                        </div>
                    </div>

                    {/* Insight Card */}
                    <div className={`p-6 rounded-2xl border transition-colors duration-500
                        ${activeTab === 'diet'
                            ? 'bg-[#FCC934]/5 border-[#FCC934]/20'
                            : 'bg-[#5BB974]/5 border-[#5BB974]/20'
                        }
                    `}>
                        <h3 className={`font-bold mb-3 flex items-center gap-2 text-sm uppercase tracking-wide
                            ${activeTab === 'diet' ? 'text-[#E6B022]' : 'text-[#5BB974]'}
                        `}>
                            <Sparkles className="w-4 h-4" /> Smart Insight
                        </h3>
                        <p className="text-slate-700 text-sm leading-relaxed font-medium">
                            {activeTab === 'diet'
                                ? "Great job focusing on your nutrition today! Consistent meal timing helps regulate energy levels throughout the day."
                                : "Consistency is key for your medication plan. You're staying on track with your health goals!"
                            }
                        </p>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default PatientTracking;
