import React, { useState, useEffect } from 'react';
import { Search, MapPin, Star, Clock, Phone, Award, ChevronRight, User } from 'lucide-react';
import api from '../api';
import { useNavigate } from 'react-router-dom';

interface Doctor {
    id?: string;
    _id?: string;
    full_name: string;
    specialization: string;
    hospital_name?: string;
    experience_years?: number;
    rating?: number;
    image_url?: string;
    availability?: string;
}

const FindDoctors: React.FC = () => {
    const navigate = useNavigate();
    const [doctors, setDoctors] = useState<Doctor[]>([]);
    const [search, setSearch] = useState('');
    const [selectedSpecialty, setSelectedSpecialty] = useState('');
    const [loading, setLoading] = useState(false);

    const specialties = ['All', 'Cardiologist', 'Dermatologist', 'Neurologist', 'Pediatrician', 'Psychiatrist', 'Dentist', 'Orthopedic'];

    useEffect(() => {
        fetchDoctors();
    }, [search, selectedSpecialty]);

    const fetchDoctors = async () => {
        setLoading(true);
        try {
            const params: any = {};
            if (search) params.search = search;
            if (selectedSpecialty && selectedSpecialty !== 'All') params.specialization = selectedSpecialty;

            const res = await api.get('/doctor/', { params });
            console.log("Doctors Fetched:", res.data);
            setDoctors(res.data);
        } catch (error) {
            console.error("Failed to fetch doctors", error);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="max-w-5xl mx-auto px-4 py-8 space-y-8 animate-fade-in">
            {/* Header Section */}
            <div className="text-center space-y-4 py-8">
                <div className="inline-flex items-center justify-center p-3 bg-blue-50 rounded-full mb-2">
                    <User className="w-8 h-8 text-blue-600" />
                </div>
                <h1 className="text-4xl font-bold text-slate-900 tracking-tight">Find a Specialist</h1>
                <p className="text-slate-500 font-medium text-lg max-w-2xl mx-auto">
                    Connect with top-rated doctors for digital consultations or in-person visits.
                </p>
            </div>

            {/* Search & Filter Section */}
            <div className="sticky top-0 z-30 bg-slate-50/80 backdrop-blur-md py-4 space-y-4">
                {/* Search Bar */}
                <div className="max-w-2xl mx-auto relative group">
                    <div className="absolute inset-y-0 left-0 pl-5 flex items-center pointer-events-none">
                        <Search className="h-6 w-6 text-slate-400 group-focus-within:text-blue-600 transition-colors" />
                    </div>
                    <input
                        type="text"
                        placeholder="Search doctors, symptoms, or hospitals..."
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        className="block w-full pl-14 pr-4 py-4 bg-white border border-slate-200 rounded-full text-lg shadow-sm placeholder:text-slate-400 outline-none focus:ring-2 focus:ring-blue-100 focus:border-blue-500 transition-all hover:shadow-md"
                    />
                </div>

                {/* Categories - Infinite Carousel */}
                <div className="overflow-hidden mask-linear-fade">
                    <div className="flex w-max gap-4 animate-marquee pause-on-hover">
                        {/* Duplicate list for seamless loop */}
                        {[...specialties, ...specialties].map((spec, index) => (
                            <button
                                key={`${spec}-${index}`}
                                onClick={() => setSelectedSpecialty(spec)}
                                className={`whitespace-nowrap px-6 py-2 rounded-full text-sm font-bold transition-all duration-200 border transform hover:scale-105
                                ${selectedSpecialty === spec || (spec === 'All' && selectedSpecialty === '')
                                        ? 'bg-[#E8F0FE] text-[#1967D2] border-[#E8F0FE]'
                                        : 'bg-white text-slate-600 border-slate-200 hover:border-slate-300 hover:bg-slate-50'
                                    }
                            `}
                            >
                                {spec}
                            </button>
                        ))}
                    </div>
                </div>
            </div>

            {/* Results Grid */}
            {loading ? (
                <div className="grid md:grid-cols-2 gap-6">
                    {[1, 2, 3, 4].map(i => (
                        <div key={i} className="h-48 bg-white rounded-2xl animate-pulse"></div>
                    ))}
                </div>
            ) : (
                <div className="grid md:grid-cols-2 gap-6">
                    {doctors.map(doctor => (
                        <div
                            key={doctor.id || doctor._id}
                            onClick={() => {
                                const docId = doctor.id || doctor._id;
                                if (docId) navigate(`/patient/doctor/${docId}`);
                                else console.error("Doctor has no ID:", doctor);
                            }}
                            className="bg-white rounded-2xl p-6 border border-slate-100 shadow-sm hover:shadow-md transition-all duration-300 group flex gap-6 cursor-pointer relative"
                        >
                            {/* Avatar */}
                            <div className="flex-shrink-0">
                                <div className="w-20 h-20 rounded-2xl bg-blue-50 flex items-center justify-center overflow-hidden">
                                    {doctor.image_url ? (
                                        <img src={doctor.image_url} alt={doctor.full_name} className="w-full h-full object-cover" />
                                    ) : (
                                        <User className="w-8 h-8 text-blue-300" />
                                    )}
                                </div>
                                <div className="mt-2 flex items-center justify-center gap-1 text-xs font-bold text-slate-500">
                                    <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                                    {doctor.rating || '4.8'}
                                </div>
                            </div>

                            {/* Info */}
                            <div className="flex-1 min-w-0">
                                <div className="flex justify-between items-start">
                                    <div>
                                        <h3 className="text-xl font-bold text-slate-900 group-hover:text-blue-600 transition-colors truncate">
                                            Dr. {doctor.full_name}
                                        </h3>
                                        <p className="text-blue-600 font-medium text-sm flex items-center gap-1">
                                            <Award className="w-3 h-3" />
                                            {doctor.specialization}
                                        </p>
                                    </div>
                                    <span className="inline-flex items-center px-2 py-1 rounded bg-green-50 text-green-700 text-xs font-bold">
                                        Available
                                    </span>
                                </div>

                                <div className="mt-4 space-y-2">
                                    <div className="flex items-center text-sm text-slate-500 gap-2">
                                        <MapPin className="w-4 h-4 text-slate-400" />
                                        <span className="truncate">{doctor.hospital_name || 'Swastha General Hospital'}</span>
                                    </div>
                                    <div className="flex items-center text-sm text-slate-500 gap-2">
                                        <Clock className="w-4 h-4 text-slate-400" />
                                        <span>{doctor.experience_years || 5}+ Years Exp.</span>
                                    </div>
                                </div>

                                <div className="mt-6 flex gap-3">
                                    <button
                                        onClick={() => navigate(`/patient/doctor/${doctor.id}`)}
                                        className="flex-1 bg-blue-600 hover:bg-blue-700 text-white py-2.5 px-4 rounded-xl font-bold text-sm transition-colors flex items-center justify-center gap-2"
                                    >
                                        Book Visit
                                        <ChevronRight className="w-4 h-4" />
                                    </button>
                                    <button
                                        onClick={() => navigate(`/patient/chat/${doctor.id}`)}
                                        className="px-4 py-2.5 rounded-xl border border-slate-200 hover:border-blue-200 hover:bg-blue-50 text-slate-600 hover:text-blue-600 transition-all"
                                    >
                                        <Phone className="w-4 h-4" />
                                    </button>
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
};

export default FindDoctors;
