
import React, { useEffect, useState } from 'react';
import api from '../api';
import { Plus, User, Search, Users, ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';

interface Patient {
    id?: string;
    _id?: string;
    email: string;
    full_name: string;
    gender?: string;
    medical_condition?: string;
}

const DoctorPatients: React.FC = () => {
    const [patients, setPatients] = useState<Patient[]>([]);
    const [searchTerm, setSearchTerm] = useState('');
    const [showAddModal, setShowAddModal] = useState(false);

    // Add Patient Form State
    const [formData, setFormData] = useState({ name: '', email: '', password: '' });

    useEffect(() => {
        fetchPatients();
    }, []);

    const fetchPatients = async () => {
        try {
            const res = await api.get('/doctor/patients');
            setPatients(res.data);
        } catch (err) {
            console.error(err);
        }
    };

    const handleAddPatient = async (e: React.FormEvent) => {
        e.preventDefault();
        try {
            await api.post('/doctor/patients', {
                email: formData.email,
                password: formData.password,
                full_name: formData.name,
                role: 'patient'
            });
            setShowAddModal(false);
            setFormData({ name: '', email: '', password: '' });
            fetchPatients();
        } catch (err) {
            alert('Failed to add patient');
        }
    };

    const filteredPatients = patients.filter(p =>
        p.full_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        p.email.toLowerCase().includes(searchTerm.toLowerCase())
    );

    return (
        <div className="p-8 max-w-7xl mx-auto font-sans min-h-screen">
            <div className="flex flex-col md:flex-row justify-between items-center gap-4 mb-8">
                <div>
                    <h1 className="text-3xl font-bold text-slate-900">My Patients</h1>
                    <p className="text-slate-500">Manage your patient list and assignments.</p>
                </div>
                <div className="flex w-full md:w-auto gap-3">
                    <div className="flex-1 md:w-64 relative group">
                        <Search className="absolute left-4 top-3.5 h-5 w-5 text-gray-400 group-focus-within:text-primary transition-colors" />
                        <input
                            value={searchTerm} onChange={e => setSearchTerm(e.target.value)}
                            placeholder="Search patients..."
                            className="w-full pl-12 pr-4 py-3 bg-white border border-slate-200 rounded-2xl focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none transition-all"
                        />
                    </div>
                    <button
                        onClick={() => setShowAddModal(true)}
                        className="bg-primary hover:bg-primary-dark text-white px-6 py-3 rounded-2xl font-bold flex items-center gap-2 shadow-lg shadow-primary/30 transition-all hover:scale-105 active:scale-95"
                    >
                        <Plus className="h-5 w-5" /> <span className="hidden sm:inline">Add Patient</span>
                    </button>
                </div>
            </div>

            {/* Patient Grid */}
            {filteredPatients.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {filteredPatients.map(patient => (
                        <Link key={patient.id || patient._id} to={`/patient/${patient.id || patient._id}`} className="block group">
                            <div className="bg-white p-6 rounded-3xl shadow-sm border border-slate-100 hover:shadow-xl hover:border-primary/20 transition-all duration-300 relative overflow-hidden h-full flex flex-col">
                                <div className="absolute top-0 right-0 w-24 h-24 bg-primary/5 rounded-bl-[100px] -mr-10 -mt-10 transition-transform group-hover:scale-110"></div>

                                <div className="flex items-center gap-4 mb-6 relative">
                                    <div className="w-16 h-16 bg-slate-100 rounded-2xl flex items-center justify-center text-slate-400 group-hover:bg-primary/10 group-hover:text-primary transition-colors">
                                        <User className="h-8 w-8" />
                                    </div>
                                    <div>
                                        <h3 className="font-bold text-lg text-slate-900 group-hover:text-primary transition-colors">{patient.full_name}</h3>
                                        <p className="text-slate-500 text-sm font-medium">{patient.gender || 'Unknown Gender'}</p>
                                    </div>
                                </div>

                                <div className="mb-6 flex-1">
                                    <div className="bg-slate-50 p-3 rounded-xl border border-slate-100">
                                        <p className="text-xs text-slate-400 font-bold uppercase tracking-wider mb-1">Condition</p>
                                        <p className="font-semibold text-slate-800">{patient.medical_condition || 'Not Assigned'}</p>
                                    </div>
                                </div>

                                <div className="flex items-center justify-between pt-4 border-t border-slate-50 mt-auto">
                                    <div className="flex items-center gap-2 text-xs font-semibold text-green-600 bg-green-50 px-3 py-1 rounded-full">
                                        <span className="w-2 h-2 rounded-full bg-green-500"></span> Active
                                    </div>
                                    <span className="text-xs font-bold text-slate-400 group-hover:translate-x-1 transition-transform flex items-center gap-1">Manage <ArrowRight className="w-3 h-3" /></span>
                                </div>
                            </div>
                        </Link>
                    ))}
                </div>
            ) : (
                <div className="text-center py-20 bg-white rounded-3xl border border-dashed border-slate-200">
                    <div className="w-16 h-16 bg-slate-50 rounded-full flex items-center justify-center mx-auto mb-4">
                        <Users className="w-8 h-8 text-slate-300" />
                    </div>
                    <h3 className="text-lg font-bold text-slate-900">No patients found</h3>
                    <p className="text-slate-500">Try adjusting your search or add a new patient.</p>
                </div>
            )}

            {/* Add Patient Modal */}
            {showAddModal && (
                <div className="fixed inset-0 bg-black/40 backdrop-blur-sm flex items-center justify-center p-4 z-50 animate-fade-in-up">
                    <div className="bg-white rounded-3xl p-8 w-full max-w-md shadow-2xl">
                        <h3 className="text-2xl font-bold mb-1 text-slate-900">New Patient</h3>
                        <p className="text-slate-500 mb-6 text-sm">Create an account for a new patient.</p>

                        <form onSubmit={handleAddPatient} className="space-y-4">
                            <div className="space-y-1">
                                <label className="text-xs font-bold uppercase text-slate-400 tracking-wider">Full Name</label>
                                <input
                                    placeholder="e.g. John Doe"
                                    className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none"
                                    value={formData.name} onChange={e => setFormData({ ...formData, name: e.target.value })} required
                                />
                            </div>
                            <div className="space-y-1">
                                <label className="text-xs font-bold uppercase text-slate-400 tracking-wider">Email</label>
                                <input
                                    placeholder="e.g. john@example.com" type="email"
                                    className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none"
                                    value={formData.email} onChange={e => setFormData({ ...formData, email: e.target.value })} required
                                />
                            </div>
                            <div className="space-y-1">
                                <label className="text-xs font-bold uppercase text-slate-400 tracking-wider">Temporary Password</label>
                                <input
                                    placeholder="••••••••" type="password"
                                    className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none"
                                    value={formData.password} onChange={e => setFormData({ ...formData, password: e.target.value })} required
                                />
                            </div>
                            <div className="flex gap-3 mt-8 pt-4">
                                <button type="button" onClick={() => setShowAddModal(false)} className="flex-1 py-3 text-slate-600 font-bold hover:bg-slate-100 rounded-xl transition">Cancel</button>
                                <button type="submit" className="flex-1 py-3 bg-primary text-white font-bold rounded-xl hover:bg-primary-dark transition shadow-lg shadow-primary/20">Create Profile</button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
};

export default DoctorPatients;
