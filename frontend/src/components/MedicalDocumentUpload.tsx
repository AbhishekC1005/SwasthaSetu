/**
 * Medical Document Upload Component
 * 
 * Upload and manage medical documents (lab reports, prescriptions, scans)
 */
import React, { useState, useRef, useEffect } from 'react';
import { Upload, File, Trash2, Eye, Download, FileText, Image as ImageIcon } from 'lucide-react';
import api from '../api';

interface Document {
    id: string;
    url: string;
    original_filename: string;
    document_type: string;
    uploaded_at: string;
}

const MedicalDocumentUpload: React.FC = () => {
    const [documents, setDocuments] = useState<Document[]>([]);
    const [uploading, setUploading] = useState(false);
    const [documentType, setDocumentType] = useState('general');
    const [error, setError] = useState<string | null>(null);
    const fileInputRef = useRef<HTMLInputElement>(null);

    useEffect(() => {
        fetchDocuments();
    }, []);

    const fetchDocuments = async () => {
        try {
            const response = await api.get('/upload/documents');
            setDocuments(response.data);
        } catch (err) {
            console.error('Failed to fetch documents:', err);
        }
    };

    const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;

        // Validate file type
        const validTypes = ['application/pdf', 'image/jpeg', 'image/jpg', 'image/png'];
        if (!validTypes.includes(file.type)) {
            setError('Please upload a PDF, JPG, or PNG file');
            return;
        }

        // Validate file size (10MB)
        if (file.size > 10 * 1024 * 1024) {
            setError('File size must be less than 10MB');
            return;
        }

        uploadFile(file);
    };

    const uploadFile = async (file: File) => {
        setUploading(true);
        setError(null);

        try {
            const formData = new FormData();
            formData.append('file', file);

            const response = await api.post('/upload/medical-document', formData, {
                headers: {
                    'Content-Type': 'multipart/form-data'
                },
                params: {
                    document_type: documentType
                }
            });

            // Add to list
            setDocuments(prev => [response.data, ...prev]);

            alert('Document uploaded successfully!');

            // Reset file input
            if (fileInputRef.current) {
                fileInputRef.current.value = '';
            }
        } catch (err: any) {
            setError(err.response?.data?.detail || 'Failed to upload document');
        } finally {
            setUploading(false);
        }
    };

    const deleteDocument = async (documentId: string) => {
        if (!confirm('Are you sure you want to delete this document?')) return;

        try {
            await api.delete(`/upload/document/${documentId}`);
            setDocuments(prev => prev.filter(doc => doc.id !== documentId));
            alert('Document deleted successfully');
        } catch (err) {
            alert('Failed to delete document');
        }
    };

    const formatDate = (dateString: string) => {
        return new Date(dateString).toLocaleDateString('en-US', {
            year: 'numeric',
            month: 'short',
            day: 'numeric'
        });
    };

    const getFileIcon = (filename: string) => {
        if (filename.toLowerCase().endsWith('.pdf')) {
            return <FileText className="w-8 h-8 text-red-600" />;
        }
        return <ImageIcon className="w-8 h-8 text-blue-600" />;
    };

    return (
        <div className="space-y-6">
            {/* Upload Section */}
            <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6">
                <h3 className="text-lg font-bold text-slate-900 mb-4">Upload Medical Document</h3>

                <div className="space-y-4">
                    {/* Document Type Selection */}
                    <div>
                        <label className="block text-sm font-semibold text-slate-700 mb-2">
                            Document Type
                        </label>
                        <select
                            value={documentType}
                            onChange={(e) => setDocumentType(e.target.value)}
                            className="w-full px-4 py-3 border border-slate-300 rounded-xl focus:ring-2 focus:ring-primary focus:border-primary"
                        >
                            <option value="general">General</option>
                            <option value="lab_report">Lab Report</option>
                            <option value="prescription">Prescription</option>
                            <option value="scan">Medical Scan</option>
                            <option value="xray">X-Ray</option>
                            <option value="other">Other</option>
                        </select>
                    </div>

                    {/* Upload Area */}
                    <div
                        onClick={() => fileInputRef.current?.click()}
                        className="border-2 border-dashed border-slate-300 rounded-xl p-8 text-center cursor-pointer hover:border-primary hover:bg-primary/5 transition"
                    >
                        <Upload className="w-12 h-12 text-slate-400 mx-auto mb-3" />
                        <p className="text-slate-700 font-semibold mb-1">
                            {uploading ? 'Uploading...' : 'Click to upload document'}
                        </p>
                        <p className="text-sm text-slate-500">
                            PDF, JPG, or PNG (Max 10MB)
                        </p>
                    </div>

                    <input
                        ref={fileInputRef}
                        type="file"
                        accept="application/pdf,image/jpeg,image/jpg,image/png"
                        onChange={handleFileSelect}
                        disabled={uploading}
                        className="hidden"
                    />

                    {error && (
                        <div className="bg-red-50 border border-red-200 text-red-600 px-4 py-3 rounded-lg text-sm">
                            {error}
                        </div>
                    )}
                </div>
            </div>

            {/* Documents List */}
            <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6">
                <h3 className="text-lg font-bold text-slate-900 mb-4">
                    My Documents ({documents.length})
                </h3>

                {documents.length === 0 ? (
                    <div className="text-center py-8 text-slate-500">
                        <File className="w-12 h-12 mx-auto mb-3 opacity-50" />
                        <p>No documents uploaded yet</p>
                    </div>
                ) : (
                    <div className="space-y-3">
                        {documents.map(doc => (
                            <div
                                key={doc.id}
                                className="flex items-center gap-4 p-4 border border-slate-200 rounded-xl hover:bg-slate-50 transition"
                            >
                                <div className="flex-shrink-0">
                                    {getFileIcon(doc.original_filename)}
                                </div>

                                <div className="flex-1 min-w-0">
                                    <h4 className="font-semibold text-slate-900 truncate">
                                        {doc.original_filename}
                                    </h4>
                                    <div className="flex items-center gap-3 text-sm text-slate-600 mt-1">
                                        <span className="px-2 py-0.5 bg-blue-100 text-blue-800 rounded text-xs font-medium">
                                            {doc.document_type}
                                        </span>
                                        <span>{formatDate(doc.uploaded_at)}</span>
                                    </div>
                                </div>

                                <div className="flex gap-2">
                                    <a
                                        href={doc.url}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg transition"
                                        title="View"
                                    >
                                        <Eye className="w-5 h-5" />
                                    </a>
                                    <a
                                        href={doc.url}
                                        download
                                        className="p-2 text-green-600 hover:bg-green-50 rounded-lg transition"
                                        title="Download"
                                    >
                                        <Download className="w-5 h-5" />
                                    </a>
                                    <button
                                        onClick={() => deleteDocument(doc.id)}
                                        className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition"
                                        title="Delete"
                                    >
                                        <Trash2 className="w-5 h-5" />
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

export default MedicalDocumentUpload;
