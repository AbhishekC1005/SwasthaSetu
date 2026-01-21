/**
 * Appointment Calendar Component
 * 
 * Interactive calendar for viewing and booking appointments
 */
import React, { useState, useEffect } from 'react';
import { Calendar as CalendarIcon, Clock, ChevronLeft, ChevronRight } from 'lucide-react';
import api from '../api';

interface TimeSlot {
    start_time: string;
    end_time: string;
    is_available: boolean;
}

interface DaySlots {
    date: string;
    slots: TimeSlot[];
}

interface AppointmentCalendarProps {
    doctorId: string;
    onSelectSlot?: (date: string, time: string) => void;
}

const AppointmentCalendar: React.FC<AppointmentCalendarProps> = ({ doctorId, onSelectSlot }) => {
    const [currentMonth, setCurrentMonth] = useState(new Date());
    const [availableSlots, setAvailableSlots] = useState<DaySlots[]>([]);
    const [selectedDate, setSelectedDate] = useState<string | null>(null);
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        fetchAvailableSlots();
    }, [currentMonth, doctorId]);

    const fetchAvailableSlots = async () => {
        setLoading(true);
        try {
            const startOfMonth = new Date(currentMonth.getFullYear(), currentMonth.getMonth(), 1);
            const endOfMonth = new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1, 0);

            const res = await api.get(`/appointments/doctor/${doctorId}/slots`, {
                params: {
                    start_date: startOfMonth.toISOString().split('T')[0],
                    end_date: endOfMonth.toISOString().split('T')[0]
                }
            });

            setAvailableSlots(res.data);
        } catch (error) {
            console.error('Failed to fetch slots:', error);
        } finally {
            setLoading(false);
        }
    };

    const getDaysInMonth = () => {
        const year = currentMonth.getFullYear();
        const month = currentMonth.getMonth();
        const firstDay = new Date(year, month, 1);
        const lastDay = new Date(year, month + 1, 0);
        const daysInMonth = lastDay.getDate();
        const startingDayOfWeek = firstDay.getDay();

        const days = [];

        // Add empty cells for days before the 1st
        for (let i = 0; i < startingDayOfWeek; i++) {
            days.push(null);
        }

        // Add days of the month
        for (let day = 1; day <= daysInMonth; day++) {
            days.push(new Date(year, month, day));
        }

        return days;
    };

    const hasAvailableSlots = (date: Date) => {
        const dateStr = date.toISOString().split('T')[0];
        const daySlots = availableSlots.find(d => d.date === dateStr);
        return daySlots?.slots.some(slot => slot.is_available) || false;
    };

    const getSelectedDaySlots = () => {
        if (!selectedDate) return [];
        return availableSlots.find(d => d.date === selectedDate)?.slots || [];
    };

    const formatTime = (isoString: string) => {
        return new Date(isoString).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    };

    const nextMonth = () => {
        setCurrentMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1));
        setSelectedDate(null);
    };

    const prevMonth = () => {
        setCurrentMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() - 1));
        setSelectedDate(null);
    };

    const days = getDaysInMonth();
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    return (
        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6">
            {/* Calendar Header */}
            <div className="flex items-center justify-between mb-6">
                <div className="flex items-center gap-2">
                    <CalendarIcon className="w-5 h-5 text-primary" />
                    <h3 className="text-lg font-bold text-slate-900">
                        {currentMonth.toLocaleString('default', { month: 'long', year: 'numeric' })}
                    </h3>
                </div>
                <div className="flex gap-2">
                    <button
                        onClick={prevMonth}
                        className="p-2 hover:bg-slate-100 rounded-lg transition"
                    >
                        <ChevronLeft className="w-5 h-5" />
                    </button>
                    <button
                        onClick={nextMonth}
                        className="p-2 hover:bg-slate-100 rounded-lg transition"
                    >
                        <ChevronRight className="w-5 h-5" />
                    </button>
                </div>
            </div>

            {/* Calendar Grid */}
            <div className="grid grid-cols-7 gap-2 mb-4">
                {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(day => (
                    <div key={day} className="text-center text-xs font-semibold text-slate-600 py-2">
                        {day}
                    </div>
                ))}

                {days.map((date, index) => {
                    if (!date) {
                        return <div key={`empty-${index}`} className="aspect-square" />;
                    }

                    const dateStr = date.toISOString().split('T')[0];
                    const isToday = date.getTime() === today.getTime();
                    const isPast = date < today;
                    const hasSlots = hasAvailableSlots(date);
                    const isSelected = selectedDate === dateStr;

                    return (
                        <button
                            key={dateStr}
                            onClick={() => !isPast && setSelectedDate(dateStr)}
                            disabled={isPast || !hasSlots}
                            className={`
                aspect-square rounded-lg flex items-center justify-center text-sm font-medium transition-all
                ${isPast ? 'text-slate-300 cursor-not-allowed' : ''}
                ${!hasSlots && !isPast ? 'text-slate-400 hover:bg-slate-50' : ''}
                ${hasSlots && !isPast ? 'text-slate-900 hover:bg-primary/10 cursor-pointer' : ''}
                ${isSelected ? 'bg-primary text-white hover:bg-primary' : ''}
                ${isToday && !isSelected ? 'ring-2 ring-primary ring-offset-1' : ''}
                ${hasSlots && !isSelected && !isPast ? 'bg-green-50' : ''}
              `}
                        >
                            {date.getDate()}
                        </button>
                    );
                })}
            </div>

            {/* Time Slots */}
            {selectedDate && (
                <div className="pt-4 border-t border-slate-200">
                    <div className="flex items-center gap-2 mb-3">
                        <Clock className="w-4 h-4 text-primary" />
                        <h4 className="font-semibold text-slate-900">Available Times</h4>
                    </div>

                    <div className="grid grid-cols-3 gap-2 max-h-60 overflow-y-auto">
                        {loading ? (
                            <div className="col-span-3 text-center py-4 text-slate-500">Loading slots...</div>
                        ) : getSelectedDaySlots().length === 0 ? (
                            <div className="col-span-3 text-center py-4 text-slate-500">No slots available</div>
                        ) : (
                            getSelectedDaySlots().map((slot, index) => (
                                <button
                                    key={index}
                                    onClick={() => slot.is_available && onSelectSlot?.(selectedDate, slot.start_time)}
                                    disabled={!slot.is_available}
                                    className={`
                    py-2 px-3 rounded-lg text-sm font-medium transition-all
                    ${slot.is_available
                                            ? 'bg-white border-2 border-primary text-primary hover:bg-primary hover:text-white'
                                            : 'bg-slate-100 text-slate-400 cursor-not-allowed'
                                        }
                  `}
                                >
                                    {formatTime(slot.start_time)}
                                </button>
                            ))
                        )}
                    </div>
                </div>
            )}

            {/* Legend */}
            <div className="flex gap-4 mt-4 pt-4 border-t border-slate-200 text-xs">
                <div className="flex items-center gap-2">
                    <div className="w-4 h-4 rounded bg-green-50 border border-green-200"></div>
                    <span className="text-slate-600">Available</span>
                </div>
                <div className="flex items-center gap-2">
                    <div className="w-4 h-4 rounded ring-2 ring-primary ring-offset-1"></div>
                    <span className="text-slate-600">Today</span>
                </div>
                <div className="flex items-center gap-2">
                    <div className="w-4 h-4 rounded bg-primary"></div>
                    <span className="text-slate-600">Selected</span>
                </div>
            </div>
        </div>
    );
};

export default AppointmentCalendar;
