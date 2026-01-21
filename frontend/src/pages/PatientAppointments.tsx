/**
 * Patient Appointments Page
 * 
 * View upcoming appointments and book new ones
 */
import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Calendar, Clock, User, MapPin, Phone, X, Check } from 'lucide-react';
import api from '../api';
import AppointmentCalendar from '../components/AppointmentCalendar';

interface Appointment {
    id: string;
    doctor_id: string;
    doctor_name: string;
    appointment_type: string;
    status: string;
    appointment_date: string;
    duration_minutes: number;
    reason?: string;
    notes?: string;
}

const PatientAppointments: React.FC = () => {
    const [appointments, setAppointments] = useState<Appointment[]>([]);
    const [showBooking, setShowBooking] = useState(false);
    const [selectedDoctorId, setSelectedDoctorId] = useState<string>('');
    const [bookingData, setBookingData] = useState({
        appointment_date: '',
        reason: '',
        appointment_type: 'consultation'
    });
    const navigate = useNavigate();

    useEffect(() => {
        fetchAppointments();
    }, []);

    const fetchAppointments = async () => {
        try {
            const res = await api.get('/appointments/patient');
            setAppointments(res.data);
        } catch (error) {
            console.error('Failed to fetch appointments:', error);
        }
    };

    const handleSlotSelect = (date: string, time: string) => {
        const appointmentDateTime = new Date(`${date}T${new Date(time).toTimeString().split(' ')[0]}`);
        setBookingData({
            ...bookingData,
            appointment_date: appointmentDateTime.toISOString()
        });
    };

    const handleBookAppointment = async () => {
        if (!bookingData.appointment_date || !selectedDoctorId) {
            alert('Please select a date, time, and doctor');
            return;
        }

        try {
            await api.post('/appointments/book', {
                doctor_id: selectedDoctorId,
                appointment_date: bookingData.appointment_date,
                appointment_type: bookingData.appointment_type,
                reason: bookingData.reason,
                duration_minutes: 30
            });

            alert('Appointment booked successfully!');
            setShowBooking(false);
            fetchAppointments();
            setBookingData({ appointment_date: '', reason: '', appointment_type: 'consultation' });
        } catch (error: any) {
            alert(error.response?.data?.detail || 'Failed to book appointment');
        }
    };

    const handleCancelAppointment = async (appointmentId: string) => {
        if (!confirm('Are you sure you want to cancel this appointment?')) return;

        try {
            await api.delete(`/appointments/${appointmentId}`);
            alert('Appointment cancelled');
            fetchAppointments();
        } catch (error) {
            alert('Failed to cancel appointment');
        }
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
    const past = appointments.filter(apt =>
        new Date(apt.appointment_date) < new Date() || apt.status === 'cancelled'
    );

    return (
        <div className="p-6 max-w-7xl mx-auto">
            <div className="flex justify-between items-center mb-6">
                <h1 className="text-3xl font-bold text-slate-900">My Appointments</h1>
                <button
                    onClick={() => setShowBooking(true)}
                    className="bg-primary text-white px-6 py-3 rounded-xl font-semibold hover:bg-primary-dark transition shadow-lg"
                >
                    <Calendar className="w-5 h-5 inline mr-2" />
                    Book Appointment
                </button>
            </div>

            {/* Upcoming Appointments */}
            <section className="mb-8">
                <h2 className="text-xl font-bold text-slate-800 mb-4">Upcoming</h2>
                {upcoming.length === 0 ? (
                    <div className="bg-slate-50 rounded-xl p-8 text-center text-slate-500">
                        No upcoming appointments. Book one to get started!
                    </div>
                ) : (
                    <div className="grid gap-4">
                        {upcoming.map(apt => (
                            <div key={apt.id} className="bg-white rounded-xl shadow-sm border border-slate-200 p-6 hover:shadow-md transition">
                                <div className="flex justify-between items-start">
                                    <div>
                                        <div className="flex items-center gap-3 mb-2">
                                            <User className="w-5 h-5 text-primary" />
                                            <h3 className="font-bold text-lg text-slate-900">{apt.doctor_name}</h3>
                                            <span className={`px-3 py-1 rounded-full text-xs font-semibold ${getStatusColor(apt.status)}`}>
                                                {apt.status}
                                            </span>
                                        </div>
                                        <div className="flex items-center gap-4 text-sm text-slate-600 ml-8">
                                            <div className="flex items-center gap-2">
                                                <Calendar className="w-4 h-4" />
                                                {new Date(apt.appointment_date).toLocaleDateString()}
                                            </div>
                                            <div className="flex items-center gap-2">
                                                <Clock className="w-4 h-4" />
                                                {new Date(apt.appointment_date).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                            </div>
                                            <span className="px-2 py-1 bg-slate-100 rounded text-xs">{apt.appointment_type}</span>
                                        </div>
                                        {apt.reason && (
                                            <p className="mt-3 text-sm text-slate-600 ml-8"><strong>Reason:</strong> {apt.reason}</p>
                                        )}
                                    </div>
                                    <button
                                        onClick={() => handleCancelAppointment(apt.id)}
                                        className="text-red-600 hover:bg-red-50 p-2 rounded-lg transition"
                                    >
                                        <X className="w-5 h-5" />
                                    </button>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </section>

            {/* Past Appointments */}
            <section>
                <h2 className="text-xl font-bold text-slate-800 mb-4">Past</h2>
                {past.length === 0 ? (
                    <div className="bg-slate-50 rounded-xl p-8 text-center text-slate-500">
                        No past appointments
                    </div>
                ) : (
                    <div className="grid gap-4">
                        {past.slice(0, 5).map(apt => (
                            <div key={apt.id} className="bg-white rounded-xl shadow-sm border border-slate-200 p-6 opacity-75">
                                <div className="flex items-center gap-3 mb-2">
                                    <User className="w-5 h-5 text-slate-400" />
                                    <h3 className="font-bold text-slate-700">{apt.doctor_name}</h3>
                                    <span className={`px-3 py-1 rounded-full text-xs font-semibold ${getStatusColor(apt.status)}`}>
                                        {apt.status}
                                    </span>
                                </div>
                                <div className="flex items-center gap-4 text-sm text-slate-500 ml-8">
                                    <div className="flex items-center gap-2">
                                        <Calendar className="w-4 h-4" />
                                        {new Date(apt.appointment_date).toLocaleDateString()}
                                    </div>
                                    <div className="flex items-center gap-2">
                                        <Clock className="w-4 h-4" />
                                        {new Date(apt.appointment_date).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </section>

            {/* Booking Modal */}
            {showBooking && (
                <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
                    <div className="bg-white rounded-2xl max-w-4xl w-full max-h-[90vh] overflow-y-auto p-6">
                        <div className="flex justify-between items-center mb-6">
                            <h2 className="text-2xl font-bold text-slate-900">Book Appointment</h2>
                            <button onClick={() => setShowBooking(false)} className="p-2 hover:bg-slate-100 rounded-lg">
                                <X className="w-6 h-6" />
                            </button>
                        </div>

                        {/* Doctor Selection - You can replace this with a search/select component */}
                        <div className="mb-6">
                            <label className="block text-sm font-semibold text-slate-700 mb-2">Select Doctor</label>
                            <input
                                type="text"
                                placeholder="Enter Doctor ID"
                                value={selectedDoctorId}
                                onChange={(e) => setSelectedDoctorId(e.target.value)}
                                className="w-full px-4 py-3 border border-slate-300 rounded-xl focus:ring-2 focus:ring-primary focus:border-primary"
                            />
                            <p className="text-xs text-slate-500 mt-1">Tip: Find doctors in the "Find Doctors" page</p>
                        </div>

                        {selectedDoctorId && (
                            <>
                                <AppointmentCalendar
                                    doctorId={selectedDoctorId}
                                    onSelectSlot={handleSlotSelect}
                                />

                                <div className="mt-6 space-y-4">
                                    <div>
                                        <label className="block text-sm font-semibold text-slate-700 mb-2">Appointment Type</label>
                                        <select
                                            value={bookingData.appointment_type}
                                            onChange={(e) => setBookingData({ ...bookingData, appointment_type: e.target.value })}
                                            className="w-full px-4 py-3 border border-slate-300 rounded-xl focus:ring-2 focus:ring-primary"
                                        >
                                            <option value="consultation">Consultation</option>
                                            <option value="follow_up">Follow-up</option>
                                            <option value="checkup">Check-up</option>
                                            <option value="emergency">Emergency</option>
                                        </select>
                                    </div>

                                    <div>
                                        <label className="block text-sm font-semibold text-slate-700 mb-2">Reason for Visit</label>
                                        <textarea
                                            value={bookingData.reason}
                                            onChange={(e) => setBookingData({ ...bookingData, reason: e.target.value })}
                                            placeholder="Describe your symptoms or reason for visit..."
                                            className="w-full px-4 py-3 border border-slate-300 rounded-xl focus:ring-2 focus:ring-primary resize-none"
                                            rows={3}
                                        />
                                    </div>

                                    <button
                                        onClick={handleBookAppointment}
                                        disabled={!bookingData.appointment_date}
                                        className="w-full bg-primary text-white py-4 rounded-xl font-bold text-lg hover:bg-primary-dark transition disabled:opacity-50 disabled:cursor-not-allowed"
                                    >
                                        <Check className="w-5 h-5 inline mr-2" />
                                        Confirm Booking
                                    </button>
                                </div>
                            </>
                        )}
                    </div>
                </div>
            )}
        </div>
    );
};

export default PatientAppointments;
