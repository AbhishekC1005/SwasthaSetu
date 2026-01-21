
import React, { useEffect, useState } from 'react';
import api from '../api';
import { User, Users } from 'lucide-react';
import { Link } from 'react-router-dom';

interface Patient {
    id?: string;
    _id?: string;
    email: string;
    full_name: string;
    gender?: string;
    medical_condition?: string;
}

const DoctorDashboard: React.FC = () => {
    const [stats, setStats] = useState<any>({ total_patients: 0, gender_distribution: { male: 0, female: 0, other: 0 } });
    const [recentPatients, setRecentPatients] = useState<Patient[]>([]);

    useEffect(() => {
        const fetchStats = async () => {
            try {
                const [statsRes, patientsRes] = await Promise.all([
                    api.get('/doctor/stats'),
                    api.get('/doctor/patients')
                ]);
                setStats(statsRes.data);
                // Just showing latest 3 for "Recent Activity" equivalent
                setRecentPatients(patientsRes.data.slice(0, 3));
            } catch (err) {
                console.error(err);
            }
        };
        fetchStats();
    }, []);

    return (
        <div className="p-8 max-w-7xl mx-auto font-sans">
            <h1 className="text-3xl font-bold text-slate-900 mb-2">Dashboard Overview</h1>
            <p className="text-slate-500 mb-8 max-w-2xl">Welcome back. Here is your daily practice summary.</p>

            {/* Stats */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-10">
                <div className="bg-gradient-to-br from-primary to-blue-600 text-white p-6 rounded-3xl shadow-lg shadow-blue-500/20">
                    <div className="flex justify-between items-start mb-4">
                        <div className="p-3 bg-white/20 rounded-2xl backdrop-blur-sm"><Users className="h-6 w-6 text-white" /></div>
                        <span className="text-xs font-bold bg-white/20 px-2 py-1 rounded-lg">Overview</span>
                    </div>
                    <h3 className="text-4xl font-bold mb-1">{stats.total_patients}</h3>
                    <p className="text-blue-100 font-medium">Total Active Patients</p>
                </div>

                <div className="bg-white p-6 rounded-3xl shadow-sm border border-slate-100 flex flex-col justify-between">
                    <div className="flex justify-between items-start">
                        <h4 className="font-bold text-slate-700">Patient Demographics</h4>
                        <div className="p-2 bg-pink-50 text-pink-500 rounded-xl"><User className="h-5 w-5" /></div>
                    </div>
                    <div className="flex gap-4 mt-4">
                        <div>
                            <span className="text-2xl font-bold text-slate-900">{stats.gender_distribution.male}</span>
                            <p className="text-xs text-slate-500 font-bold uppercase tracking-wider mt-1">Male</p>
                        </div>
                        <div className="w-px bg-slate-100"></div>
                        <div>
                            <span className="text-2xl font-bold text-slate-900">{stats.gender_distribution.female}</span>
                            <p className="text-xs text-slate-500 font-bold uppercase tracking-wider mt-1">Female</p>
                        </div>
                    </div>
                </div>
            </div>

            <div className="flex justify-between items-end mb-6">
                <h2 className="text-xl font-bold text-slate-900">Recent Patients</h2>
                <Link to="/doctor/patients" className="text-sm font-bold text-primary hover:underline">View All Patients</Link>
            </div>

            <div className="space-y-4">
                {recentPatients.map(patient => (
                    <Link key={patient.id || patient._id} to={`/patient/${patient.id || patient._id}`} className="flex items-center gap-4 bg-white p-4 rounded-2xl border border-slate-100 hover:shadow-md transition-all group">
                        <div className="w-12 h-12 bg-slate-100 rounded-xl flex items-center justify-center text-slate-400 group-hover:bg-primary/10 group-hover:text-primary transition-colors">
                            <User className="h-6 w-6" />
                        </div>
                        <div className="flex-1">
                            <h3 className="font-bold text-slate-900 group-hover:text-primary transition-colors">{patient.full_name}</h3>
                            <p className="text-sm text-slate-500">{patient.email}</p>
                        </div>
                        <div className="px-3 py-1 bg-slate-50 rounded-lg border border-slate-100">
                            <span className="text-xs font-bold text-slate-600">{patient.medical_condition || 'No Condition'}</span>
                        </div>
                    </Link>
                ))}
            </div>
        </div>
    );
};

export default DoctorDashboard;
