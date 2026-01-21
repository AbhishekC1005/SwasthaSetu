/**
 * Doctor Appointments Page
 * 
 * Manage appointments and availability
 */
import React, { useState, useEffect } from 'react';
import { Calendar, Clock, User, Settings, Plus, Trash2 } from 'lucide-react';
import api from '../api';

interface Appointment {
    id: string;
    patient_id: string;
    patient_name: string;
    appointment_type: string;
    status: string;
    appointment_date: string;
    duration_minutes: number;
    reason?: string;
    notes?: string;
}

interface Availability {
    id: string;
    day_of_week: number;
    start_time: string;
    end_time: string;
    slot_duration: number;
    is_available: boolean;
}

const DoctorAppointments: React.FC = () => {
    const [appointments, setAppointments] = useState<Appointment[]>([]);
    const [availability, setAvailability] = useState<Availability[]>([]);
    const [showAvailability, setShowAvailability] = useState(false);
    const [newAvailability, setNewAvailability] = useState({
        day_of_week: 0,
        start_time: '09:00',
        end_time: '17:00',
        slot_duration: 30
    });

    useEffect(() => {
        fetchAppointments();
        fetchAvailability();
    }, []);

    const fetchAppointments = async () => {
        try {
            const res = await api.get('/appointments/doctor');
            setAppointments(res.data);
        } catch (error) {
            console.error('Failed to fetch appointments:', error);
        }
    };

    const fetchAvailability = async () => {
        try {
            const res = await api.get('/appointments/availability');
            setAvailability(res.data);
        } catch (error) {
            console.error('Failed to fetch availability:', error);
        }
    };

    const handleAddAvailability = async () => {
        try {
            await api.post('/appointments/availability', newAvailability);
            alert('Availability added successfully');
            fetchAvailability();
            setNewAvailability({ day_of_week: 0, start_time: '09:00', end_time: '17:00', slot_duration: 30 });
        } catch (error: any) {
            alert(error.response?.data?.detail || 'Failed to add availability');
        }
    };

    const handleDeleteAvailability = async (id: string) => {
        if (!confirm('Delete this availability slot?')) return;

        try {
            await api.delete(`/appointments/availability/${id}`);
            fetchAvailability();
        } catch (error) {
            alert('Failed to delete availability');
        }
    };

    const handleUpdateStatus = async (appointmentId: string, newStatus: string) => {
        try {
            await api.put(`/appointments/${appointmentId}`, { status: newStatus });
            fetchAppointments();
        } catch (error) {
            alert('Failed to update status');
        }
    };

    const getDayName = (day: number) => {
        const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
        return days[day];
    };

    const getStatusColor = (status: string) => {
        switch (status) {
            case 'confirmed': return 'bg-green-100 text-green-800';
            case 'pending': return 'bg-yellow-100 text-yellow-800';
            case 'completed': return 'bg-blue-100 text-blue-800';
            case 'cancelled': return 'bg-red-100 text-red-800';
            default: return 'bg-gray-100 text-gray-800';
        }
    };

    const upcoming = appointments.filter(apt =>
        new Date(apt.appointment_date) >= new Date() && apt.status !== 'cancelled'
    );

    return (
        <div className="p-6 max-w-7xl mx-auto">
            <div className="flex justify-between items-center mb-6">
                <h1 className="text-3xl font-bold text-slate-900">My Appointments</h1>
                <button
                    onClick={() => setShowAvailability(!showAvailability)}
                    className="bg-primary text-white px-6 py-3 rounded-xl font-semibold hover:bg-primary-dark transition shadow-lg"
                >
                    <Settings className="w-5 h-5 inline mr-2" />
                    Manage Availability
                </button>
            </div>

            {/* Availability Management */}
            {showAvailability && (
                <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 mb-6">
                    <h2 className="text-xl font-bold text-slate-800 mb-4">Weekly Availability</h2>

                    {/* Current Availability */}
                    <div className="space-y-2 mb-6">
                        {availability.length === 0 ? (
                            <p className="text-slate-500 text-center py-4">No availability set. Add your schedule below.</p>
                        ) : (
                            availability.map(avail => (
                                <div key={avail.id} className="flex items-center justify-between bg-slate-50 p-4 rounded-lg">
                                    <div className="flex items-center gap-4">
                                        <Calendar className="w-5 h-5 text-primary" />
                                        <div>
                                            <p className="font-semibold text-slate-900">{getDayName(avail.day_of_week)}</p>
                                            <p className="text-sm text-slate-600">
                                                {avail.start_time} - {avail.end_time} ({avail.slot_duration} min slots)
                                            </p>
                                        </div>
                                    </div>
                                    <button
                                        onClick={() => handleDeleteAvailability(avail.id)}
                                        className="text-red-600 hover:bg-red-50 p-2 rounded-lg transition"
                                    >
                                        <Trash2 className="w-5 h-5" />
                                    </button>
                                </div>
                            ))
                        )}
                    </div>

                    {/* Add New Availability */}
                    <div className="border-t border-slate-200 pt-6">
                        <h3 className="font-semibold text-slate-900 mb-4">Add Availability</h3>
                        <div className="grid grid-cols-4 gap-4">
                            <select
                                value={newAvailability.day_of_week}
                                onChange={(e) => setNewAvailability({ ...newAvailability, day_of_week: parseInt(e.target.value) })}
                                className="px-4 py-3 border border-slate-300 rounded-xl focus:ring-2 focus:ring-primary"
                            >
                                <option value={0}>Monday</option>
                                <option value={1}>Tuesday</option>
                                <option value={2}>Wednesday</option>
                                <option value={3}>Thursday</option>
                                <option value={4}>Friday</option>
                                <option value={5}>Saturday</option>
                                <option value={6}>Sunday</option>
                            </select>
                            <input
                                type="time"
                                value={newAvailability.start_time}
                                onChange={(e) => setNewAvailability({ ...newAvailability, start_time: e.target.value })}
                                className="px-4 py-3 border border-slate-300 rounded-xl focus:ring-2 focus:ring-primary"
                            />
                            <input
                                type="time"
                                value={newAvailability.end_time}
                                onChange={(e) => setNewAvailability({ ...newAvailability, end_time: e.target.value })}
                                className="px-4 py-3 border border-slate-300 rounded-xl focus:ring-2 focus:ring-primary"
                            />
                            <button
                                onClick={handleAddAvailability}
                                className="bg-primary text-white px-6 py-3 rounded-xl font-semibold hover:bg-primary-dark transition"
                            >
                                <Plus className="w-5 h-5 inline mr-2" />
                                Add
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Upcoming Appointments */}
            <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6">
                <h2 className="text-xl font-bold text-slate-800 mb-4">Upcoming Appointments</h2>
                {upcoming.length === 0 ? (
                    <div className="bg-slate-50 rounded-xl p-8 text-center text-slate-500">
                        No upcoming appointments
                    </div>
                ) : (
                    <div className="space-y-4">
                        {upcoming.map(apt => (
                            <div key={apt.id} className="border border-slate-200 rounded-xl p-6 hover:shadow-md transition">
                                <div className="flex justify-between items-start mb-4">
                                    <div className="flex items-center gap-3">
                                        <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center">
                                            <User className="w-6 h-6 text-primary" />
                                        </div>
                                        <div>
                                            <h3 className="font-bold text-lg text-slate-900">{apt.patient_name}</h3>
                                            <div className="flex items-center gap-3 text-sm text-slate-600">
                                                <div className="flex items-center gap-1">
                                                    <Calendar className="w-4 h-4" />
                                                    {new Date(apt.appointment_date).toLocaleDateString()}
                                                </div>
                                                <div className="flex items-center gap-1">
                                                    <Clock className="w-4 h-4" />
                                                    {new Date(apt.appointment_date).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                    <span className={`px-3 py-1 rounded-full text-xs font-semibold ${getStatusColor(apt.status)}`}>
                                        {apt.status}
                                    </span>
                                </div>

                                {apt.reason && (
                                    <div className="mb-4">
                                        <p className="text-sm font-semibold text-slate-700">Reason:</p>
                                        <p className="text-sm text-slate-600">{apt.reason}</p>
                                    </div>
                                )}

                                <div className="flex gap-2">
                                    {apt.status === 'pending' && (
                                        <button
                                            onClick={() => handleUpdateStatus(apt.id, 'confirmed')}
                                            className="px-4 py-2 bg-green-600 text-white rounded-lg text-sm font-semibold hover:bg-green-700 transition"
                                        >
                                            Confirm
                                        </button>
                                    )}
                                    {apt.status === 'confirmed' && (
                                        <button
                                            onClick={() => handleUpdateStatus(apt.id, 'completed')}
                                            className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-semibold hover:bg-blue-700 transition"
                                        >
                                            Mark Complete
                                        </button>
                                    )}
                                    <button
                                        onClick={() => handleUpdateStatus(apt.id, 'cancelled')}
                                        className="px-4 py-2 bg-red-600 text-white rounded-lg text-sm font-semibold hover:bg-red-700 transition"
                                    >
                                        Cancel
                                    </button>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
};

export default DoctorAppointments;
