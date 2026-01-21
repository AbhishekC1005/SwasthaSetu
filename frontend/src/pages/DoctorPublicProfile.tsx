import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../api';
import { User, MessageSquare, MapPin, Clock, Star, ChevronLeft, Calendar, ShieldCheck, Award } from 'lucide-react';

const DoctorPublicProfile: React.FC = () => {
    const { id } = useParams<{ id: string }>();
    const navigate = useNavigate();
    const [doctor, setDoctor] = useState<any>(null);
    const [loading, setLoading] = useState(true);
    const [consultationStatus, setConsultationStatus] = useState<string>('none');
    const [requestLoading, setRequestLoading] = useState(false);

    useEffect(() => {
        const fetchDoctor = async () => {
            try {
                const res = await api.get(`/patient/doctors/${id}`);
                setDoctor(res.data);
                try {
                    const statusRes = await api.get(`/consultation/status/${id}`);
                    setConsultationStatus(statusRes.data.status);
                } catch (e) { }
            } catch (err) {
                console.error("Failed to fetch doctor details", err);
            } finally {
                setLoading(false);
            }
        };
        fetchDoctor();
    }, [id]);

    const handleConsult = async () => {
        if (consultationStatus === 'accepted') {
            navigate(`/patient/chat/${id}`);
            return;
        }

        if (consultationStatus === 'pending') return;

        setRequestLoading(true);
        try {
            await api.post('/consultation/request', { doctor_id: id });
            setConsultationStatus('pending');
        } catch (err: any) {
            console.error("Failed to send consultation request", err);
            alert(err.response?.data?.detail || "Failed to send request");
        } finally {
            setRequestLoading(false);
        }
    };

    const getButtonConfig = () => {
        if (requestLoading) return { text: 'Processing...', disabled: true, className: 'bg-slate-100 text-slate-400' };
        if (consultationStatus === 'accepted') return { text: 'Message Doctor', disabled: false, className: 'bg-[#1967D2] text-white hover:bg-blue-700 shadow-lg shadow-blue-200' };
        if (consultationStatus === 'pending') return { text: 'Request Pending', disabled: true, className: 'bg-[#FCC934]/10 text-[#B08800] border border-[#FCC934]/30' };
        if (consultationStatus === 'rejected') return { text: 'Unavailable', disabled: true, className: 'bg-[#EE675C]/10 text-[#EE675C]' };
        return { text: 'Book Consultation', disabled: false, className: 'bg-[#1967D2] text-white hover:bg-blue-700 shadow-md hover:shadow-lg' };
    };

    const btnConfig = getButtonConfig();

    if (loading) return (
        <div className="min-h-screen flex items-center justify-center bg-slate-50">
            <div className="flex flex-col items-center gap-4">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#1967D2]"></div>
                <p className="text-slate-500 font-medium animate-pulse">Loading Profile...</p>
            </div>
        </div>
    );

    if (!doctor) return <div className="p-10 text-center text-[#EE675C] font-bold">Doctor not found.</div>;

    return (
        <div className="max-w-5xl mx-auto px-4 py-8 animate-fade-in font-sans">
            {/* Header / Nav */}
            <div className="mb-8">
                <button
                    onClick={() => navigate(-1)}
                    className="group flex items-center text-slate-500 hover:text-[#1967D2] font-semibold transition-colors mb-4"
                >
                    <div className="p-2 rounded-full bg-white border border-slate-200 mr-2 group-hover:border-[#1967D2]/30 group-hover:bg-[#E8F0FE]">
                        <ChevronLeft className="w-5 h-5" />
                    </div>
                    Back to Search
                </button>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">

                {/* Left: Main Profile Card */}
                <div className="lg:col-span-2 space-y-6">
                    {/* Identity Card */}
                    <div className="bg-white rounded-3xl p-8 border border-slate-100 shadow-sm relative overflow-hidden">
                        <div className="flex flex-col sm:flex-row gap-6 items-start">
                            <div className="relative flex-shrink-0">
                                <div className="w-32 h-32 rounded-2xl bg-[#E8F0FE] flex items-center justify-center overflow-hidden border border-slate-100">
                                    {doctor.image_url ? (
                                        <img src={doctor.image_url} alt={doctor.full_name} className="w-full h-full object-cover" />
                                    ) : (
                                        <User className="w-12 h-12 text-[#1967D2]" />
                                    )}
                                </div>
                                <div className="absolute -bottom-2 -right-2 bg-[#5BB974] text-white text-[10px] font-bold px-2 py-0.5 rounded-full border-2 border-white shadow-sm flex items-center gap-1">
                                    <ShieldCheck className="w-3 h-3" /> VERIFIED
                                </div>
                            </div>

                            <div className="flex-1 min-w-0">
                                <h1 className="text-3xl font-bold text-slate-900 tracking-tight mb-2">Dr. {doctor.full_name}</h1>

                                <div className="flex flex-wrap gap-2 mb-4">
                                    <span className="bg-[#E8F0FE] text-[#1967D2] px-3 py-1 rounded-full text-sm font-bold flex items-center gap-1.5">
                                        <Award className="w-4 h-4" />
                                        {doctor.specialization || 'General Physician'}
                                    </span>
                                    <span className="bg-slate-50 text-slate-600 px-3 py-1 rounded-full text-sm font-semibold flex items-center gap-1.5 border border-slate-100">
                                        <MapPin className="w-4 h-4 text-slate-400" />
                                        {doctor.hospital_name || 'Swastha General'}
                                    </span>
                                </div>

                                <div className="flex gap-6 pt-2 border-t border-slate-50">
                                    <div>
                                        <p className="text-2xl font-bold text-slate-900">{doctor.experience_years || 5}+</p>
                                        <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">Experience</p>
                                    </div>
                                    <div>
                                        <p className="text-2xl font-bold text-slate-900 flex items-center gap-1">
                                            {doctor.rating || '4.9'} <Star className="w-5 h-5 fill-[#FCC934] text-[#FCC934]" />
                                        </p>
                                        <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">Rating</p>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* About Section */}
                    <div className="bg-white rounded-3xl p-8 border border-slate-100 shadow-sm">
                        <h2 className="text-xl font-bold text-slate-900 mb-4 flex items-center gap-2">
                            <span className="p-2 bg-[#E8F0FE] rounded-lg text-[#1967D2]">
                                <User className="w-5 h-5" />
                            </span>
                            About Doctor
                        </h2>
                        <p className="text-slate-600 leading-relaxed text-lg">
                            {doctor.description ||
                                `Dr. ${doctor.full_name.split(' ')[1] || doctor.full_name} is a dedicated specialist committed to providing top-tier medical care. With a focus on patient well-being and using the latest diagnostic tools, they ensure comprehensive treatment plans tailored to each individual needs.`}
                        </p>
                    </div>

                    {/* Reviews (Placeholder) */}
                    <div className="bg-white rounded-3xl p-8 border border-slate-100 shadow-sm">
                        <div className="flex justify-between items-center mb-6">
                            <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
                                <span className="p-2 bg-[#FCC934]/20 rounded-lg text-[#B08800]">
                                    <MessageSquare className="w-5 h-5" />
                                </span>
                                Patient Reviews
                            </h2>
                        </div>
                        <div className="space-y-4">
                            {[1, 2].map((i) => (
                                <div key={i} className="p-4 bg-slate-50/50 rounded-2xl border border-slate-100">
                                    <div className="flex items-center gap-1 mb-2">
                                        {[...Array(5)].map((_, j) => <Star key={j} className="w-3 h-3 fill-[#FCC934] text-[#FCC934]" />)}
                                        <span className="text-xs font-bold text-slate-400 ml-2">2 days ago</span>
                                    </div>
                                    <p className="text-slate-700 text-sm font-medium">"Excellent experience. Very professional and kind."</p>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>

                {/* Right: Booking Card (Sticky) */}
                <div>
                    <div className="sticky top-6 space-y-4">
                        <div className="bg-white rounded-3xl p-6 border border-slate-100 shadow-xl shadow-slate-200/50">
                            <h3 className="text-lg font-bold text-slate-900 mb-6 flex items-center gap-2">
                                <Calendar className="w-5 h-5 text-[#1967D2]" />
                                Book Appointment
                            </h3>

                            {/* Slots */}
                            <div className="mb-6">
                                <div className="flex justify-between items-center mb-3">
                                    <p className="text-sm font-bold text-slate-500">Available Slots</p>
                                    <span className="text-xs font-bold text-[#5BB974] bg-[#5BB974]/10 px-2 py-0.5 rounded">Today</span>
                                </div>
                                <div className="grid grid-cols-2 gap-2">
                                    {['10:00 AM', '02:30 PM', '04:15 PM', '06:00 PM'].map((time) => (
                                        <button key={time} className="px-3 py-2.5 rounded-xl text-sm font-bold border border-slate-200 text-slate-600 hover:border-[#1967D2] hover:bg-[#E8F0FE] hover:text-[#1967D2] transition-all">
                                            {time}
                                        </button>
                                    ))}
                                </div>
                            </div>

                            <button
                                onClick={handleConsult}
                                disabled={btnConfig.disabled}
                                className={`w-full py-4 rounded-xl font-bold text-lg transition-transform active:scale-95 flex items-center justify-center gap-2 ${btnConfig.className}`}
                            >
                                <MessageSquare className="w-5 h-5" /> {btnConfig.text}
                            </button>

                            <div className="mt-6 pt-6 border-t border-slate-100 space-y-3">
                                <div className="flex items-center gap-3">
                                    <div className="p-2 rounded-full bg-slate-50 text-slate-400">
                                        <Clock className="w-4 h-4" />
                                    </div>
                                    <div>
                                        <p className="text-xs font-bold text-slate-400 uppercase">Hospital Hours</p>
                                        <p className="text-sm font-bold text-slate-700">09:00 AM - 05:00 PM</p>
                                    </div>
                                </div>
                                <div className="flex items-center gap-3">
                                    <div className="p-2 rounded-full bg-slate-50 text-slate-400">
                                        <MapPin className="w-4 h-4" />
                                    </div>
                                    <div>
                                        <p className="text-xs font-bold text-slate-400 uppercase">Location</p>
                                        <p className="text-sm font-bold text-slate-700 truncate w-48">{doctor.address || 'Medical District, New York'}</p>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

            </div>
        </div>
    );
};

export default DoctorPublicProfile;
