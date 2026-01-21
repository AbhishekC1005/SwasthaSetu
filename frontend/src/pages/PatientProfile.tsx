
import React, { useState, useEffect, useRef } from 'react';
import { User, Phone, Save, Upload, FileText, ShieldCheck, Activity, Trash2, X } from 'lucide-react';
import api from '../api';
import { useAuth } from '../context/AuthContext';

interface Document {
    name: string;
    url: string;
    public_id?: string; // Optional for old documents
    date: string;
}

const PatientProfile: React.FC = () => {
    useAuth(); // Keep hook if needed for route protection, or remove if parent handles it. 
    // Actually parent ProtectedRoute handles it, so we might not even need useAuth here if we don't use user. 
    // But let's just keep the imports clean.
    const [profile, setProfile] = useState<any>(null);
    const [loading, setLoading] = useState(true);
    const [uploading, setUploading] = useState(false);
    const [viewerOpen, setViewerOpen] = useState(false);
    const [currentDoc, setCurrentDoc] = useState<Document | null>(null);

    // Form State
    const [formData, setFormData] = useState({
        full_name: '',
        phone: '',
        age: '',
        gender: '',
        height: '',
        weight: '',
        medical_condition: '',
        medical_history: ''
    });

    const fileInputRef = useRef<HTMLInputElement>(null);

    useEffect(() => {
        fetchProfile();
    }, []);

    const fetchProfile = async () => {
        try {
            const res = await api.get('/patient/profile');
            setProfile(res.data);
            setFormData({
                full_name: res.data.full_name || '',
                phone: res.data.phone || '',
                age: res.data.age || '',
                gender: res.data.gender || '',
                height: res.data.height || '',
                weight: res.data.weight || '',
                medical_condition: res.data.medical_condition || '',
                medical_history: res.data.medical_history || '',
            });
        } catch (err) {
            console.error("Failed to fetch profile");
        } finally {
            setLoading(false);
        }
    };

    const handleSave = async () => {
        try {
            await api.put('/patient/profile', {
                ...formData,
                age: formData.age ? parseInt(formData.age.toString()) : null,
                height: formData.height ? parseFloat(formData.height.toString()) : null,
                weight: formData.weight ? parseFloat(formData.weight.toString()) : null
            });
            alert('Profile updated successfully!');
            fetchProfile();
        } catch (err) {
            alert('Failed to update profile');
        }
    };

    const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
        if (!e.target.files || e.target.files.length === 0) return;

        const file = e.target.files[0];
        const formData = new FormData();
        formData.append('file', file);

        setUploading(true);
        try {
            await api.post('/patient/action/upload', formData, {
                headers: { 'Content-Type': 'multipart/form-data' }
            });
            fetchProfile(); // Refresh to see new doc
        } catch (err: any) {
            console.error('Upload error:', err);
            const errorMsg = err.response?.data?.detail || err.message || "Failed to upload document";
            alert(`Upload failed: ${errorMsg}`);
        } finally {
            setUploading(false);
            if (fileInputRef.current) fileInputRef.current.value = '';
        }
    };

    const handleDeleteDocument = async (publicId: string, fileName: string) => {
        if (!confirm(`Are you sure you want to delete "${fileName}"?`)) return;

        setUploading(true); // Reuse uploading state for loading indicator
        try {
            await api.delete(`/patient/action/delete-document?public_id=${encodeURIComponent(publicId)}`);
            fetchProfile(); // Refresh to update list
        } catch (err) {
            console.error(err);
            alert("Failed to delete document");
        } finally {
            setUploading(false);
        }
    };

    const viewDocument = (doc: Document) => {
        setCurrentDoc(doc);
        setViewerOpen(true);
    };

    if (loading) return (
        <div className="min-h-screen flex items-center justify-center bg-slate-50">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
        </div>
    );

    return (
        <div className="max-w-6xl mx-auto px-4 py-8 animate-fade-in font-sans pb-20">
            {/* Header */}
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-8">
                <div>
                    <h1 className="text-3xl font-bold text-slate-900 tracking-tight">Profile & Health Records</h1>
                    <p className="text-slate-500 font-medium mt-1">Manage your personal information and medical documents.</p>
                </div>
                <button
                    onClick={handleSave}
                    className="bg-[#1967D2] hover:bg-blue-700 text-white px-6 py-2.5 rounded-xl font-bold shadow-lg shadow-blue-200 transition-all flex items-center gap-2 active:scale-95"
                >
                    <Save className="w-4 h-4" /> Save Changes
                </button>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">

                {/* Left Column: Identity & Vitals (4 cols) */}
                <div className="lg:col-span-4 space-y-6">
                    {/* Identity Card */}
                    <div className="bg-white p-6 rounded-3xl shadow-[0_2px_8px_rgb(0,0,0,0.04)] border border-slate-100 text-center relative overflow-hidden">
                        <div className="absolute top-0 left-0 w-full h-24 bg-[#E8F0FE]"></div>
                        <div className="relative">
                            <div className="w-28 h-28 mx-auto rounded-full p-1 bg-white border border-slate-100 shadow-sm mb-3">
                                <div className="w-full h-full rounded-full bg-slate-50 overflow-hidden flex items-center justify-center">
                                    <User className="w-12 h-12 text-[#1967D2]" />
                                </div>
                            </div>
                            <h2 className="text-xl font-bold text-slate-900">{profile?.full_name}</h2>
                            <p className="text-slate-500 text-sm font-medium mb-4">{profile?.email}</p>

                            <div className="flex justify-center gap-2">
                                <span className="px-3 py-1 bg-green-50 text-green-700 text-xs font-bold rounded-full border border-green-100 flex items-center gap-1">
                                    <ShieldCheck className="w-3 h-3" /> Patient
                                </span>
                            </div>
                        </div>
                    </div>

                    {/* Vitals Input Card */}
                    <div className="bg-white p-6 rounded-3xl shadow-[0_2px_8px_rgb(0,0,0,0.04)] border border-slate-100">
                        <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider mb-4 flex items-center gap-2">
                            <Activity className="w-4 h-4 text-slate-400" /> Vitals
                        </h3>
                        <div className="grid grid-cols-2 gap-4">
                            <div>
                                <label className="text-xs font-bold text-slate-400 mb-1 block">Age</label>
                                <div className="relative">
                                    <input
                                        type="number"
                                        value={formData.age}
                                        onChange={e => setFormData({ ...formData, age: e.target.value })}
                                        className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-bold text-slate-900 focus:ring-2 focus:ring-[#1967D2] focus:border-transparent outline-none transition-all"
                                        placeholder="-"
                                    />
                                    <span className="absolute right-3 top-2.5 text-xs font-bold text-slate-400">Yrs</span>
                                </div>
                            </div>
                            <div>
                                <label className="text-xs font-bold text-slate-400 mb-1 block">Gender</label>
                                <select
                                    value={formData.gender}
                                    onChange={e => setFormData({ ...formData, gender: e.target.value })}
                                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-bold text-slate-900 focus:ring-2 focus:ring-[#1967D2] focus:border-transparent outline-none transition-all appearance-none"
                                >
                                    <option value="">-</option>
                                    <option value="Male">Male</option>
                                    <option value="Female">Female</option>
                                    <option value="Other">Other</option>
                                </select>
                            </div>
                            <div>
                                <label className="text-xs font-bold text-slate-400 mb-1 block">Height</label>
                                <div className="relative">
                                    <input
                                        type="number"
                                        value={formData.height}
                                        onChange={e => setFormData({ ...formData, height: e.target.value })}
                                        className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-bold text-slate-900 focus:ring-2 focus:ring-[#1967D2] focus:border-transparent outline-none transition-all"
                                        placeholder="-"
                                    />
                                    <span className="absolute right-3 top-2.5 text-xs font-bold text-slate-400">cm</span>
                                </div>
                            </div>
                            <div>
                                <label className="text-xs font-bold text-slate-400 mb-1 block">Weight</label>
                                <div className="relative">
                                    <input
                                        type="number"
                                        value={formData.weight}
                                        onChange={e => setFormData({ ...formData, weight: e.target.value })}
                                        className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-bold text-slate-900 focus:ring-2 focus:ring-[#1967D2] focus:border-transparent outline-none transition-all"
                                        placeholder="-"
                                    />
                                    <span className="absolute right-3 top-2.5 text-xs font-bold text-slate-400">kg</span>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Right Column: Personal & Documents (8 cols) */}
                <div className="lg:col-span-8 space-y-6">

                    {/* General Info */}
                    <div className="bg-white p-8 rounded-3xl shadow-[0_2px_8px_rgb(0,0,0,0.04)] border border-slate-100">
                        <h3 className="text-lg font-bold text-slate-900 mb-6 flex items-center gap-2">
                            <span className="p-2 bg-[#E8F0FE] rounded-lg text-[#1967D2]">
                                <User className="w-5 h-5" />
                            </span>
                            Contact Information
                        </h3>
                        <div className="grid md:grid-cols-2 gap-6">
                            <div>
                                <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Display Name</label>
                                <div className="relative group">
                                    <User className="absolute left-3 top-3 w-5 h-5 text-slate-400 group-focus-within:text-[#1967D2] transition-colors" />
                                    <input
                                        value={formData.full_name}
                                        onChange={e => setFormData({ ...formData, full_name: e.target.value })}
                                        className="w-full pl-10 p-3 bg-slate-50 border border-slate-200 rounded-xl font-medium text-slate-900 focus:ring-2 focus:ring-[#1967D2] focus:border-transparent outline-none transition-all"
                                    />
                                </div>
                            </div>
                            <div>
                                <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Phone Number</label>
                                <div className="relative group">
                                    <Phone className="absolute left-3 top-3 w-5 h-5 text-slate-400 group-focus-within:text-[#1967D2] transition-colors" />
                                    <input
                                        value={formData.phone}
                                        onChange={e => setFormData({ ...formData, phone: e.target.value })}
                                        placeholder="+91..."
                                        className="w-full pl-10 p-3 bg-slate-50 border border-slate-200 rounded-xl font-medium text-slate-900 focus:ring-2 focus:ring-[#1967D2] focus:border-transparent outline-none transition-all"
                                    />
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Medical History */}
                    <div className="bg-white p-8 rounded-3xl shadow-[0_2px_8px_rgb(0,0,0,0.04)] border border-slate-100">
                        <h3 className="text-lg font-bold text-slate-900 mb-6 flex items-center gap-2">
                            <span className="p-2 bg-[#FCC934]/20 rounded-lg text-[#B08800]">
                                <Activity className="w-5 h-5" />
                            </span>
                            Medical History
                        </h3>
                        <div className="space-y-4">
                            <div>
                                <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Known Conditions</label>
                                <input
                                    value={formData.medical_condition}
                                    onChange={e => setFormData({ ...formData, medical_condition: e.target.value })}
                                    placeholder="e.g. Diabetes, Hypertension (Comma separated)"
                                    className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl font-medium text-slate-900 focus:ring-2 focus:ring-[#FCC934] focus:border-transparent outline-none transition-all placeholder:text-slate-400"
                                />
                            </div>
                            <div>
                                <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Detailed History</label>
                                <textarea
                                    value={formData.medical_history}
                                    onChange={e => setFormData({ ...formData, medical_history: e.target.value })}
                                    placeholder="Any previous surgeries, allergies, or long-term treatments..."
                                    rows={4}
                                    className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl font-medium text-slate-900 focus:ring-2 focus:ring-[#FCC934] focus:border-transparent outline-none transition-all placeholder:text-slate-400 resize-none"
                                />
                            </div>
                        </div>
                    </div>

                    {/* Documents */}
                    <div className="bg-white p-8 rounded-3xl shadow-[0_2px_8px_rgb(0,0,0,0.04)] border border-slate-100">
                        <div className="flex justify-between items-center mb-6">
                            <h3 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                                <span className="p-2 bg-[#5BB974]/15 rounded-lg text-[#5BB974]">
                                    <FileText className="w-5 h-5" />
                                </span>
                                medical Documents
                            </h3>
                            <div>
                                <input
                                    type="file"
                                    ref={fileInputRef}
                                    className="hidden"
                                    onChange={handleFileUpload}
                                />
                                <button
                                    onClick={() => fileInputRef.current?.click()}
                                    disabled={uploading}
                                    className="flex items-center gap-2 px-4 py-2 bg-[#5BB974] hover:bg-green-600 text-white rounded-lg font-bold text-sm transition-colors shadow-sm"
                                >
                                    {uploading ? (
                                        <span className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent"></span>
                                    ) : (
                                        <Upload className="w-4 h-4" />
                                    )}
                                    {uploading ? 'Uploading...' : 'Upload New'}
                                </button>
                            </div>
                        </div>

                        {!profile?.documents || profile.documents.length === 0 ? (
                            <div className="text-center py-10 bg-slate-50 rounded-2xl border border-dashed border-slate-300">
                                <div className="w-12 h-12 bg-white rounded-full flex items-center justify-center mx-auto mb-3 shadow-sm">
                                    <FileText className="w-6 h-6 text-slate-300" />
                                </div>
                                <p className="text-slate-500 font-medium">No documents uploaded yet.</p>
                                <p className="text-slate-400 text-xs mt-1">Upload prescriptions or lab reports safely.</p>
                            </div>
                        ) : (
                            <div className="grid gap-3">
                                {profile.documents.map((doc: Document, idx: number) => (
                                    <div key={idx} className="flex items-center justify-between p-4 bg-slate-50 border border-slate-100 rounded-xl group hover:border-[#5BB974]/30 hover:bg-[#5BB974]/5 transition-all">
                                        <div className="flex items-center gap-4">
                                            <div className="p-3 bg-white rounded-lg shadow-sm text-[#5BB974]">
                                                <FileText className="w-6 h-6" />
                                            </div>
                                            <div>
                                                <h4 className="font-bold text-slate-900 text-sm">{doc.name}</h4>
                                                <p className="text-xs text-slate-500 font-bold">{new Date(doc.date).toLocaleDateString()}</p>
                                            </div>
                                        </div>
                                        <div className="flex items-center gap-2">
                                            <button
                                                onClick={() => viewDocument(doc)}
                                                className="px-3 py-1.5 bg-white border border-slate-200 text-slate-600 font-bold text-xs rounded-lg hover:text-[#5BB974] hover:border-[#5BB974] transition-colors"
                                            >
                                                View
                                            </button>
                                            {doc.public_id ? (
                                                <button
                                                    onClick={() => handleDeleteDocument(doc.public_id!, doc.name)}
                                                    disabled={uploading}
                                                    className="p-2 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors disabled:opacity-50"
                                                    title="Delete document"
                                                >
                                                    <Trash2 className="w-4 h-4" />
                                                </button>
                                            ) : (
                                                <span className="text-xs text-slate-400 italic px-2">
                                                    (Old upload - delete unavailable)
                                                </span>
                                            )}
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>

                </div>
            </div>

            {/* Document Viewer Modal */}
            {viewerOpen && currentDoc && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
                    <div className="bg-white rounded-2xl shadow-2xl w-full max-w-5xl h-[90vh] flex flex-col">
                        {/* Modal Header */}
                        <div className="flex items-center justify-between p-6 border-b border-slate-200">
                            <div className="flex items-center gap-3">
                                <div className="p-2 bg-[#5BB974]/15 rounded-lg">
                                    <FileText className="w-5 h-5 text-[#5BB974]" />
                                </div>
                                <div>
                                    <h3 className="font-bold text-slate-900">{currentDoc.name}</h3>
                                    <p className="text-xs text-slate-500">{new Date(currentDoc.date).toLocaleString()}</p>
                                </div>
                            </div>
                            <button
                                onClick={() => setViewerOpen(false)}
                                className="p-2 hover:bg-slate-100 rounded-lg transition-colors"
                            >
                                <X className="w-6 h-6 text-slate-600" />
                            </button>
                        </div>

                        {/* Document Viewer */}
                        <div className="flex-1 overflow-hidden bg-slate-50">
                            {currentDoc.name.match(/\.(jpg|jpeg|png|gif|webp)$/i) ? (
                                // Display images directly
                                <img
                                    src={currentDoc.url}
                                    alt={currentDoc.name}
                                    className="w-full h-full object-contain"
                                />
                            ) : (
                                // Use Google Docs Viewer for PDFs and other documents
                                <iframe
                                    src={`https://docs.google.com/viewer?url=${encodeURIComponent(currentDoc.url)}&embedded=true`}
                                    className="w-full h-full border-0"
                                    title={currentDoc.name}
                                />
                            )}
                        </div>

                        {/* Modal Footer */}
                        <div className="p-4 border-t border-slate-200 bg-slate-50 flex justify-between items-center">
                            <a
                                href={currentDoc.url}
                                download
                                className="text-sm text-slate-600 hover:text-[#5BB974] font-medium transition-colors"
                            >
                                Download Original
                            </a>
                            <button
                                onClick={() => setViewerOpen(false)}
                                className="px-4 py-2 bg-slate-200 hover:bg-slate-300 rounded-lg text-slate-700 font-medium transition-colors"
                            >
                                Close
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default PatientProfile;
