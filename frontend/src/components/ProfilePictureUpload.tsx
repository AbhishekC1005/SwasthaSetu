/**
 * Profile Picture Upload Component
 * 
 * Allows users to upload and update their profile picture
 */
import React, { useState, useRef } from 'react';
import { Camera, Upload, X, Check } from 'lucide-react';
import api from '../api';
import { useAuth } from '../context/AuthContext';

interface ProfilePictureUploadProps {
    currentPictureUrl?: string;
    onUploadSuccess?: (url: string) => void;
}

const ProfilePictureUpload: React.FC<ProfilePictureUploadProps> = ({
    currentPictureUrl,
    onUploadSuccess
}) => {
    const { user } = useAuth();
    const [uploading, setUploading] = useState(false);
    const [preview, setPreview] = useState<string | null>(null);
    const [error, setError] = useState<string | null>(null);
    const fileInputRef = useRef<HTMLInputElement>(null);

    const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;

        // Validate file type
        const validTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
        if (!validTypes.includes(file.type)) {
            setError('Please upload a JPG, PNG, or WebP image');
            return;
        }

        // Validate file size (10MB)
        if (file.size > 10 * 1024 * 1024) {
            setError('File size must be less than 10MB');
            return;
        }

        // Create preview
        const reader = new FileReader();
        reader.onloadend = () => {
            setPreview(reader.result as string);
            setError(null);
        };
        reader.readAsDataURL(file);

        // Upload file
        uploadFile(file);
    };

    const uploadFile = async (file: File) => {
        setUploading(true);
        setError(null);

        try {
            const formData = new FormData();
            formData.append('file', file);

            const response = await api.post('/upload/profile-picture', formData, {
                headers: {
                    'Content-Type': 'multipart/form-data'
                }
            });

            setPreview(null);
            onUploadSuccess?.(response.data.url);

            // Show success message
            alert('Profile picture updated successfully!');
        } catch (err: any) {
            setError(err.response?.data?.detail || 'Failed to upload image');
            setPreview(null);
        } finally {
            setUploading(false);
        }
    };

    const triggerFileInput = () => {
        fileInputRef.current?.click();
    };

    return (
        <div className="flex flex-col items-center gap-4">
            {/* Profile Picture Display */}
            <div className="relative group">
                <div className="w-32 h-32 rounded-full overflow-hidden bg-gradient-to-br from-primary to-blue-600 flex items-center justify-center shadow-lg">
                    {preview || currentPictureUrl ? (
                        <img
                            src={preview || currentPictureUrl}
                            alt="Profile"
                            className="w-full h-full object-cover"
                        />
                    ) : (
                        <span className="text-4xl font-bold text-white">
                            {user?.full_name?.charAt(0) || 'U'}
                        </span>
                    )}
                </div>

                {/* Upload Overlay */}
                <button
                    onClick={triggerFileInput}
                    disabled={uploading}
                    className="absolute inset-0 bg-black/50 rounded-full opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center cursor-pointer disabled:cursor-not-allowed"
                >
                    {uploading ? (
                        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-white"></div>
                    ) : (
                        <Camera className="w-8 h-8 text-white" />
                    )}
                </button>
            </div>

            {/* Upload Button */}
            <button
                onClick={triggerFileInput}
                disabled={uploading}
                className="flex items-center gap-2 px-4 py-2 bg-primary text-white rounded-lg hover:bg-primary-dark transition disabled:opacity-50 disabled:cursor-not-allowed"
            >
                <Upload className="w-4 h-4" />
                {uploading ? 'Uploading...' : 'Change Photo'}
            </button>

            {/* Hidden File Input */}
            <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/jpg,image/png,image/webp"
                onChange={handleFileSelect}
                className="hidden"
            />

            {/* Error Message */}
            {error && (
                <div className="text-red-600 text-sm bg-red-50 px-4 py-2 rounded-lg">
                    {error}
                </div>
            )}

            {/* File Guidelines */}
            <p className="text-xs text-slate-500 text-center max-w-xs">
                JPG, PNG or WebP. Max size 10MB. Image will be cropped to square.
            </p>
        </div>
    );
};

export default ProfilePictureUpload;
