import React, { useEffect, useState } from 'react';
import { CheckCircle, XCircle, User, Activity, Eye } from 'lucide-react';
import api from '../api';
import { useNavigate } from 'react-router-dom';

interface ConsultationRequest {
    _id: string;
    patient_id: string;
    doctor_id: string;
    status: string;
    patient_message: string | null;
    requested_at: string;
    responded_at: string | null;
    patient: {
        id: string;
        full_name: string;
        age: number;
        gender: string;
        medical_condition: string;
    };
}

const DoctorRequests: React.FC = () => {
    const navigate = useNavigate();
    const [requests, setRequests] = useState<ConsultationRequest[]>([]);
    const [filter, setFilter] = useState<string>('pending');
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        fetchRequests();
    }, [filter]);

    const fetchRequests = async () => {
        setLoading(true);
        try {
            const res = await api.get(`/consultation/requests?status=${filter}`);
            setRequests(res.data);
        } catch (err) {
            console.error("Failed to fetch requests", err);
        } finally {
            setLoading(false);
        }
    };

    const handleAccept = async (requestId: string) => {
        try {
            await api.put(`/consultation/request/${requestId}/accept`);
            fetchRequests(); // Refresh list
        } catch (err: any) {
            alert(err.response?.data?.detail || "Failed to accept request");
        }
    };

    const handleReject = async (requestId: string) => {
        try {
            await api.put(`/consultation/request/${requestId}/reject`);
            fetchRequests(); // Refresh list
        } catch (err: any) {
            alert(err.response?.data?.detail || "Failed to reject request");
        }
    };

    return (
        <div className="p-8 max-w-7xl mx-auto space-y-8 font-sans text-slate-800">
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 border-b border-slate-200 pb-6">
                <div>
                    <h1 className="text-3xl font-light text-slate-800">Consultation Requests</h1>
                    <p className="text-slate-500 font-medium mt-1">Review and manage patient requests.</p>
                </div>
            </div>

            {/* Filter Tabs */}
            <div className="flex gap-2 bg-white p-2 rounded-lg border border-slate-200 w-fit">
                {['pending', 'accepted', 'rejected'].map(status => (
                    <button
                        key={status}
                        onClick={() => setFilter(status)}
                        className={`px-6 py-2 rounded-lg font-medium capitalize transition-all ${filter === status
                            ? 'bg-primary text-white shadow-sm'
                            : 'text-slate-600 hover:bg-slate-50'
                            }`}
                    >
                        {status}
                    </button>
                ))}
            </div>

            {/* Requests List */}
            <div className="space-y-4">
                {loading && <div className="text-center py-10 text-slate-400">Loading requests...</div>}

                {!loading && requests.length === 0 && (
                    <div className="text-center py-16 bg-slate-50 rounded-lg border border-dashed border-slate-200">
                        <p className="text-slate-500">No {filter} requests found.</p>
                    </div>
                )}

                {requests.map(req => (
                    <div key={req._id} className="bg-white border border-slate-200 rounded-xl p-6 hover:shadow-lg transition-shadow">
                        <div className="flex flex-col md:flex-row justify-between gap-4">
                            <div className="flex gap-4 flex-1">
                                <div className="w-16 h-16 bg-gradient-to-br from-blue-50 to-blue-100 rounded-full flex items-center justify-center text-primary font-bold text-xl border-2 border-white shadow-sm">
                                    {req.patient.full_name.charAt(0).toUpperCase()}
                                </div>

                                <div className="flex-1">
                                    <h3 className="text-xl font-bold text-slate-900 mb-1">{req.patient.full_name}</h3>
                                    <div className="flex flex-wrap gap-4 text-sm text-slate-600 mb-3">
                                        <span className="flex items-center gap-1.5">
                                            <User className="w-4 h-4" /> {req.patient.age} years, {req.patient.gender}
                                        </span>
                                        {req.patient.medical_condition && (
                                            <span className="flex items-center gap-1.5">
                                                <Activity className="w-4 h-4" /> {req.patient.medical_condition}
                                            </span>
                                        )}
                                    </div>
                                    {req.patient_message && (
                                        <p className="text-slate-600 bg-slate-50 p-3 rounded-lg border border-slate-100 text-sm italic">
                                            "{req.patient_message}"
                                        </p>
                                    )}
                                    <p className="text-xs text-slate-400 mt-2">
                                        Requested on {new Date(req.requested_at).toLocaleDateString()}
                                    </p>
                                </div>
                            </div>

                            <div className="flex flex-col gap-2 md:items-end justify-center">
                                {/* View Profile Button - Always Available */}
                                <button
                                    onClick={() => navigate(`/patient/${req.patient.id}`)}
                                    className="px-6 py-2 bg-slate-100 text-slate-700 rounded-lg font-medium hover:bg-slate-200 transition-colors shadow-sm flex items-center gap-2 border border-slate-200"
                                >
                                    <Eye className="w-4 h-4" /> View Full Profile
                                </button>

                                {req.status === 'pending' && (
                                    <div className="flex gap-2">
                                        <button
                                            onClick={() => handleAccept(req._id)}
                                            className="px-6 py-2 bg-green-500 text-white rounded-lg font-medium hover:bg-green-600 transition-colors shadow-sm flex items-center gap-2"
                                        >
                                            <CheckCircle className="w-4 h-4" /> Accept
                                        </button>
                                        <button
                                            onClick={() => handleReject(req._id)}
                                            className="px-6 py-2 bg-red-500 text-white rounded-lg font-medium hover:bg-red-600 transition-colors shadow-sm flex items-center gap-2"
                                        >
                                            <XCircle className="w-4 h-4" /> Reject
                                        </button>
                                    </div>
                                )}
                                {req.status === 'accepted' && (
                                    <span className="px-4 py-2 bg-green-50 text-green-700 rounded-lg font-medium text-sm border border-green-100 flex items-center gap-2">
                                        <CheckCircle className="w-4 h-4" /> Accepted
                                    </span>
                                )}
                                {req.status === 'rejected' && (
                                    <span className="px-4 py-2 bg-red-50 text-red-700 rounded-lg font-medium text-sm border border-red-100 flex items-center gap-2">
                                        <XCircle className="w-4 h-4" /> Rejected
                                    </span>
                                )}
                            </div>
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
};

export default DoctorRequests;
