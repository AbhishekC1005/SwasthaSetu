/**
 * Patient Profile Page with Profile Picture Upload
 */
import React, { useState, useEffect } from 'react';
import { User, Mail, Phone, Calendar, Upload } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import api from '../api';
import ProfilePictureUpload from '../components/ProfilePictureUpload';
import MedicalDocumentUpload from '../components/MedicalDocumentUpload';

const PatientProfileWithUpload: React.FC = () => {
    const { user } = useAuth();
    const [profileData, setProfileData] = useState<any>(null);
    const [activeTab, setActiveTab] = useState<'profile' | 'documents'>('profile');

    useEffect(() => {
        fetchProfile();
    }, []);

    const fetchProfile = async () => {
        try {
            const response = await api.get('/patient/profile');
            setProfileData(response.data);
        } catch (err) {
            console.error('Failed to fetch profile:', err);
        }
    };

    const handleProfilePictureUpdate = (url: string) => {
        setProfileData({ ...profileData, profile_picture_url: url });
    };

    return (
        <div className="p-6 max-w-6xl mx-auto">
            <h1 className="text-3xl font-bold text-slate-900 mb-6">My Profile</h1>

            {/* Tabs */}
            <div className="flex gap-4 mb-6 border-b border-slate-200">
                <button
                    onClick={() => setActiveTab('profile')}
                    className={`px-4 py-2 font-semibold transition ${activeTab === 'profile'
                            ? 'text-primary border-b-2 border-primary'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                >
                    Profile Information
                </button>
                <button
                    onClick={() => setActiveTab('documents')}
                    className={`px-4 py-2 font-semibold transition ${activeTab === 'documents'
                            ? 'text-primary border-b-2 border-primary'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                >
                    Medical Documents
                </button>
            </div>

            {/* Content */}
            {activeTab === 'profile' ? (
                <div className="grid md:grid-cols-2 gap-6">
                    {/* Left Column - Profile Picture */}
                    <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6">
                        <h2 className="text-xl font-bold text-slate-900 mb-6">Profile Picture</h2>
                        <ProfilePictureUpload
                            currentPictureUrl={profileData?.profile_picture_url}
                            onUploadSuccess={handleProfilePictureUpdate}
                        />
                    </div>

                    {/* Right Column - Profile Info */}
                    <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6">
                        <h2 className="text-xl font-bold text-slate-900 mb-6">Personal Information</h2>
                        <div className="space-y-4">
                            <div className="flex items-center gap-3">
                                <User className="w-5 h-5 text-slate-400" />
                                <div>
                                    <p className="text-sm text-slate-600">Full Name</p>
                                    <p className="font-semibold text-slate-900">{user?.full_name}</p>
                                </div>
                            </div>

                            <div className="flex items-center gap-3">
                                <Mail className="w-5 h-5 text-slate-400" />
                                <div>
                                    <p className="text-sm text-slate-600">Email</p>
                                    <p className="font-semibold text-slate-900">{user?.email}</p>
                                </div>
                            </div>

                            <div className="flex items-center gap-3">
                                <Calendar className="w-5 h-5 text-slate-400" />
                                <div>
                                    <p className="text-sm text-slate-600">Member Since</p>
                                    <p className="font-semibold text-slate-900">
                                        {profileData?.created_at
                                            ? new Date(profileData.created_at).toLocaleDateString()
                                            : 'N/A'}
                                    </p>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            ) : (
                <MedicalDocumentUpload />
            )}
        </div>
    );
};

export default PatientProfileWithUpload;
