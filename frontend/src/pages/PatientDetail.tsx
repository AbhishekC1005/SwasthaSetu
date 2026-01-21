
import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import api from '../api';
import { ArrowLeft, Save, Plus, Pill, Utensils, MessageSquare, Trash2, User, FileText, Activity } from 'lucide-react';

const PatientDetail: React.FC = () => {
    const { id } = useParams<{ id: string }>();
    const [patient, setPatient] = useState<any>(null);
    const [dietPlan, setDietPlan] = useState<any>({ meals: [] });
    const [medPlan, setMedPlan] = useState<any>({ medicines: [] });
    const [activeTab, setActiveTab] = useState<'profile' | 'diet' | 'meds'>('profile');
    const [isMyPatient, setIsMyPatient] = useState(false); // Track if patient is in doctor's patient list

    // Editable medical info
    const [medicalCondition, setMedicalCondition] = useState('');
    const [medicalHistory, setMedicalHistory] = useState('');

    useEffect(() => {
        const fetchData = async () => {
            try {
                // Fetch patient details directly by ID
                const res = await api.get(`/doctor/patients/${id}`);
                setPatient(res.data);
                setMedicalCondition(res.data.medical_condition || '');
                setMedicalHistory(res.data.medical_history || '');

                // Check if this patient is in doctor's patient list (accepted consultation)
                try {
                    const myPatientsRes = await api.get('/doctor/patients');
                    const isInList = myPatientsRes.data.some((p: any) => (p.id || p._id) === id);
                    setIsMyPatient(isInList);
                } catch {
                    setIsMyPatient(false);
                }

                try {
                    const d = await api.get(`/plans/diet/${id}`);
                    setDietPlan(d.data);
                } catch { }
                try {
                    const m = await api.get(`/plans/medicine/${id}`);
                    setMedPlan(m.data);
                } catch { }

            } catch (err) {
                console.error(err);
            }
        };
        fetchData();
    }, [id]);

    const handleSaveMedicalInfo = async () => {
        try {
            await api.put(`/doctor/patients/${id}`, {
                medical_condition: medicalCondition,
                medical_history: medicalHistory
            });
            alert('Patient Medical Info Updated');
            // Update local state to reflect ? well we already have it in state
        } catch (err) {
            alert('Failed to update medical info');
        }
    };

    const handleSaveDiet = async () => {
        try {
            const payload = {
                patient_id: id,
                doctor_id: "",
                meals: dietPlan.meals || []
            };
            await api.post('/plans/diet', payload);
            alert('Diet Plan Saved Successfully');
        } catch (err: any) {
            console.error("Diet plan save error:", err.response?.data);
            alert(err.response?.data?.detail || 'Error saving diet plan');
        }
    };

    const handleSaveMeds = async () => {
        try {
            const payload = {
                patient_id: id,
                doctor_id: "",
                medicines: medPlan.medicines || []
            };
            await api.post('/plans/medicine', payload);
            alert('Medicine Plan Saved Successfully');
        } catch (err: any) {
            console.error("Medicine plan save error:", err.response?.data);
            alert(err.response?.data?.detail || 'Error saving medicine plan');
        }
    };

    const addMeal = () => {
        const newMeal = { time: "New Meal", items: [{ name: "Edit Item", quantity: "Edit Qty" }] };
        setDietPlan({ ...dietPlan, meals: [...(dietPlan.meals || []), newMeal] });
    };

    const removeMeal = (index: number) => {
        const updated = [...(dietPlan.meals || [])];
        updated.splice(index, 1);
        setDietPlan({ ...dietPlan, meals: updated });
    };

    const addMed = () => {
        const newMed = { name: "New Medicine", dosage: "500mg", frequency: "Morning" };
        setMedPlan({ ...medPlan, medicines: [...(medPlan.medicines || []), newMed] });
    };

    const removeMed = (index: number) => {
        const updated = [...(medPlan.medicines || [])];
        updated.splice(index, 1);
        setMedPlan({ ...medPlan, medicines: updated });
    };

    if (!patient) return (
        <div className="min-h-screen flex items-center justify-center bg-slate-50">
            <div className="animate-spin w-8 h-8 border-4 border-primary border-t-transparent rounded-full"></div>
        </div>
    );

    return (
        <div className="min-h-screen bg-slate-50 p-6 font-sans">
            <div className="max-w-5xl mx-auto">
                {/* Back Link */}
                <Link to="/doctor/patients" className="inline-flex items-center gap-2 text-slate-500 hover:text-primary font-medium mb-4 transition-colors">
                    <ArrowLeft className="h-4 w-4" /> Back to Patients
                </Link>

                {/* Read-Only Notice */}
                {!isMyPatient && (
                    <div className="bg-blue-50 border border-blue-200 rounded-xl p-4 mb-6 flex items-start gap-3">
                        <FileText className="w-5 h-5 text-blue-600 mt-0.5" />
                        <div>
                            <h3 className="font-bold text-blue-900 mb-1">Read-Only Profile View</h3>
                            <p className="text-sm text-blue-700">
                                This is a preview. Accept the consultation request to assign diet plans, medications, and update medical records.
                            </p>
                        </div>
                    </div>
                )}

                {/* Patient Header */}
                <div className="bg-white rounded-3xl p-8 shadow-sm border border-slate-100 flex flex-col md:flex-row justify-between items-start md:items-center gap-6 mb-8">
                    <div className="flex items-center gap-6">
                        <div className="w-20 h-20 bg-gradient-to-br from-primary to-blue-500 rounded-3xl flex items-center justify-center text-white text-3xl font-bold shadow-lg shadow-blue-200">
                            {patient.full_name.charAt(0)}
                        </div>
                        <div>
                            <h1 className="text-3xl font-bold text-slate-900">{patient.full_name}</h1>
                            <p className="text-slate-500 font-medium mb-2">{patient.email}</p>
                            <div className="flex flex-wrap gap-2">
                                <span className="px-3 py-1 bg-green-50 text-green-700 rounded-full text-xs font-bold border border-green-100">Status: Stable</span>
                                <span className="px-3 py-1 bg-slate-100 text-slate-600 rounded-full text-xs font-bold border border-slate-200">
                                    {patient.gender || 'Gender Unset'}, {patient.age || 'Age Unset'}
                                </span>
                                {medicalCondition && <span className="px-3 py-1 bg-red-50 text-red-600 rounded-full text-xs font-bold border border-red-100">{medicalCondition}</span>}
                            </div>
                        </div>
                    </div>
                    <Link
                        to={`/doctor/chat/${id}`}
                        className="px-6 py-3 bg-slate-900 text-white rounded-2xl font-bold shadow-xl shadow-slate-200 hover:bg-slate-800 transition-all flex items-center gap-2"
                    >
                        <MessageSquare className="w-4 h-4" /> Message Patient
                    </Link>
                </div>

                {/* Tabs */}
                <div className="bg-white rounded-3xl shadow-sm border border-slate-100 overflow-hidden min-h-[500px]">
                    <div className="flex border-b border-slate-100 overflow-x-auto">
                        <button
                            className={`flex-1 min-w-[150px] p-6 font-bold text-lg flex items-center justify-center gap-3 transition-all ${activeTab === 'profile' ? 'text-blue-600 bg-blue-50 border-b-2 border-blue-600' : 'text-slate-400 hover:text-slate-600 hover:bg-slate-50'}`}
                            onClick={() => setActiveTab('profile')}
                        >
                            <User className="h-5 w-5" /> Profile & History
                        </button>
                        <button
                            className={`flex-1 min-w-[150px] p-6 font-bold text-lg flex items-center justify-center gap-3 transition-all ${activeTab === 'diet' ? 'text-primary bg-primary/5 border-b-2 border-primary' : 'text-slate-400 hover:text-slate-600 hover:bg-slate-50'}`}
                            onClick={() => setActiveTab('diet')}
                        >
                            <Utensils className="h-5 w-5" /> Diet Plan
                        </button>
                        <button
                            className={`flex-1 min-w-[150px] p-6 font-bold text-lg flex items-center justify-center gap-3 transition-all ${activeTab === 'meds' ? 'text-purple-600 bg-purple-50 border-b-2 border-purple-600' : 'text-slate-400 hover:text-slate-600 hover:bg-slate-50'}`}
                            onClick={() => setActiveTab('meds')}
                        >
                            <Pill className="h-5 w-5" /> Medicine Plan
                        </button>
                    </div>

                    <div className="p-8">
                        {/* PROFILE TAB */}
                        {activeTab === 'profile' && (
                            <div className="space-y-8 animate-fade-in-up">
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                                    <div className="bg-slate-50 p-6 rounded-2xl border border-slate-100">
                                        <h3 className="font-bold text-slate-900 mb-4 flex items-center gap-2">
                                            <Activity className="w-5 h-5 text-primary" /> Vitals & Stats
                                        </h3>
                                        <div className="grid grid-cols-2 gap-4">
                                            <div className="bg-white p-4 rounded-xl border border-slate-200">
                                                <p className="text-xs text-slate-400 font-bold uppercase">Height</p>
                                                <p className="text-xl font-bold text-slate-800">{patient.height ? `${patient.height} cm` : 'N/A'}</p>
                                            </div>
                                            <div className="bg-white p-4 rounded-xl border border-slate-200">
                                                <p className="text-xs text-slate-400 font-bold uppercase">Weight</p>
                                                <p className="text-xl font-bold text-slate-800">{patient.weight ? `${patient.weight} kg` : 'N/A'}</p>
                                            </div>
                                            <div className="bg-white p-4 rounded-xl border border-slate-200">
                                                <p className="text-xs text-slate-400 font-bold uppercase">Age</p>
                                                <p className="text-xl font-bold text-slate-800">{patient.age || 'N/A'}</p>
                                            </div>
                                            <div className="bg-white p-4 rounded-xl border border-slate-200">
                                                <p className="text-xs text-slate-400 font-bold uppercase">Gender</p>
                                                <p className="text-xl font-bold text-slate-800">{patient.gender || 'N/A'}</p>
                                            </div>
                                        </div>
                                    </div>

                                    <div className="bg-slate-50 p-6 rounded-2xl border border-slate-100">
                                        <h3 className="font-bold text-slate-900 mb-4 flex items-center gap-2">
                                            <FileText className="w-5 h-5 text-primary" /> Medical Condition
                                        </h3>
                                        <div className="space-y-4">
                                            <div>
                                                <label className="block text-sm font-bold text-slate-700 mb-1">Primary Condition / Disease</label>
                                                <input
                                                    value={medicalCondition}
                                                    onChange={e => setMedicalCondition(e.target.value)}
                                                    placeholder="e.g. Type 2 Diabetes"
                                                    className="w-full p-3 bg-white border border-slate-200 rounded-xl focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none"
                                                    disabled={!isMyPatient}
                                                />
                                            </div>
                                            <div>
                                                <label className="block text-sm font-bold text-slate-700 mb-1">Medical History / Notes</label>
                                                <textarea
                                                    value={medicalHistory}
                                                    onChange={e => setMedicalHistory(e.target.value)}
                                                    placeholder="Detailed notes about patient history, allergies, etc."
                                                    className="w-full p-3 bg-white border border-slate-200 rounded-xl focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none h-32 resize-none"
                                                    disabled={!isMyPatient}
                                                />
                                            </div>
                                        </div>
                                    </div>
                                </div>
                                {isMyPatient && (
                                    <div className="flex justify-end pt-4 border-t border-slate-100">
                                        <button onClick={handleSaveMedicalInfo} className="px-8 py-3 bg-blue-600 text-white rounded-xl font-bold shadow-lg shadow-blue-500/30 hover:bg-blue-700 transition-all flex items-center gap-2">
                                            <Save className="h-5 w-5" /> Update Medical Profile
                                        </button>
                                    </div>
                                )}
                            </div>
                        )}

                        {/* DIET TAB */}
                        {activeTab === 'diet' && (
                            <div className="space-y-6 animate-fade-in-up">
                                {!isMyPatient && (
                                    <div className="bg-yellow-50 border border-yellow-200 rounded-xl p-4 mb-4 text-sm text-yellow-800">
                                        Accept the consultation request to assign and edit diet plans.
                                    </div>
                                )}
                                <div className="flex justify-between items-center mb-4">
                                    <h3 className="text-xl font-bold text-slate-900">Weekly Diet Schedule</h3>
                                    {isMyPatient && (
                                        <button onClick={addMeal} className="text-sm font-bold text-primary flex items-center gap-1 hover:bg-primary/10 px-3 py-1.5 rounded-lg transition">
                                            <Plus className="w-4 h-4" /> Add Meal
                                        </button>
                                    )}
                                </div>

                                <div className="grid gap-4">
                                    {(dietPlan.meals || []).map((meal: any, i: number) => (
                                        <div key={i} className="p-5 bg-slate-50 rounded-2xl border border-slate-100 group hover:border-primary/30 transition-colors">
                                            <div className="flex justify-between items-start mb-2">
                                                <input
                                                    value={meal.time}
                                                    onChange={(e) => {
                                                        const updated = [...dietPlan.meals]; updated[i].time = e.target.value;
                                                        setDietPlan({ ...dietPlan, meals: updated });
                                                    }}
                                                    className="bg-transparent font-bold text-slate-800 placeholder-slate-400 focus:outline-none focus:text-primary transition-colors text-lg"
                                                    placeholder="Meal Name (e.g. Breakfast)"
                                                    disabled={!isMyPatient}
                                                />
                                                {isMyPatient && (
                                                    <button onClick={() => removeMeal(i)} className="text-slate-400 hover:text-red-500 opacity-0 group-hover:opacity-100 transition"><Trash2 className="w-4 h-4" /></button>
                                                )}
                                            </div>
                                            {meal.items.map((item: any, j: number) => (
                                                <div key={j} className="flex gap-2">
                                                    <input
                                                        value={item.name}
                                                        onChange={(e) => {
                                                            const updated = [...dietPlan.meals]; updated[i].items[j].name = e.target.value;
                                                            setDietPlan({ ...dietPlan, meals: updated });
                                                        }}
                                                        className="flex-1 p-2 bg-white rounded-lg border border-slate-200 text-sm focus:border-primary outline-none"
                                                        placeholder="Item Name"
                                                        disabled={!isMyPatient}
                                                    />
                                                    <input
                                                        value={item.quantity}
                                                        onChange={(e) => {
                                                            const updated = [...dietPlan.meals]; updated[i].items[j].quantity = e.target.value;
                                                            setDietPlan({ ...dietPlan, meals: updated });
                                                        }}
                                                        className="w-24 p-2 bg-white rounded-lg border border-slate-200 text-sm focus:border-primary outline-none"
                                                        placeholder="Qty"
                                                        disabled={!isMyPatient}
                                                    />
                                                </div>
                                            ))}
                                        </div>
                                    ))}
                                    {(!dietPlan.meals || dietPlan.meals.length === 0) && (
                                        <div className="text-center py-10 bg-slate-50 rounded-2xl border border-dashed border-slate-300 text-slate-400">
                                            {isMyPatient ? "No meals assigned. Click 'Add Meal' to start." : "No diet plan assigned yet."}
                                        </div>
                                    )}
                                </div>

                                {isMyPatient && (
                                    <div className="flex justify-end pt-4 border-t border-slate-100">
                                        <button onClick={handleSaveDiet} className="px-8 py-3 bg-primary text-white rounded-xl font-bold shadow-lg shadow-primary/30 hover:bg-primary-dark transition-all flex items-center gap-2">
                                            <Save className="h-5 w-5" /> Save Changes
                                        </button>
                                    </div>
                                )}
                            </div>
                        )}

                        {/* MEDS TAB */}
                        {activeTab === 'meds' && (
                            <div className="space-y-6 animate-fade-in-up">
                                {!isMyPatient && (
                                    <div className="bg-yellow-50 border border-yellow-200 rounded-xl p-4 mb-4 text-sm text-yellow-800">
                                        Accept the consultation request to prescribe and edit medications.
                                    </div>
                                )}
                                <div className="flex justify-between items-center mb-4">
                                    <h3 className="text-xl font-bold text-slate-900">Prescribed Medications</h3>
                                    {isMyPatient && (
                                        <button onClick={addMed} className="text-sm font-bold text-purple-600 flex items-center gap-1 hover:bg-purple-50 px-3 py-1.5 rounded-lg transition">
                                            <Plus className="w-4 h-4" /> Add Medication
                                        </button>
                                    )}
                                </div>

                                <div className="grid gap-4">
                                    {(medPlan.medicines || []).map((med: any, i: number) => (
                                        <div key={i} className="p-5 bg-purple-50/50 rounded-2xl border border-purple-100 group hover:border-purple-300 transition-colors flex flex-col md:flex-row gap-4 items-start md:items-center">
                                            <div className="p-3 bg-white rounded-xl text-purple-600 shadow-sm"><Pill className="w-6 h-6" /></div>
                                            <div className="flex-1 grid grid-cols-1 md:grid-cols-3 gap-3 w-full">
                                                <input
                                                    value={med.name}
                                                    onChange={(e) => {
                                                        const updated = [...medPlan.medicines]; updated[i].name = e.target.value;
                                                        setMedPlan({ ...medPlan, medicines: updated });
                                                    }}
                                                    className="p-2 bg-white rounded-lg border border-purple-100 text-sm focus:border-purple-400 outline-none font-semibold"
                                                    placeholder="Medicine Name"
                                                    disabled={!isMyPatient}
                                                />
                                                <input
                                                    value={med.dosage}
                                                    onChange={(e) => {
                                                        const updated = [...medPlan.medicines]; updated[i].dosage = e.target.value;
                                                        setMedPlan({ ...medPlan, medicines: updated });
                                                    }}
                                                    className="p-2 bg-white rounded-lg border border-purple-100 text-sm focus:border-purple-400 outline-none"
                                                    placeholder="Dosage (e.g. 500mg)"
                                                    disabled={!isMyPatient}
                                                />
                                                <input
                                                    value={med.frequency}
                                                    onChange={(e) => {
                                                        const updated = [...medPlan.medicines]; updated[i].frequency = e.target.value;
                                                        setMedPlan({ ...medPlan, medicines: updated });
                                                    }}
                                                    className="p-2 bg-white rounded-lg border border-purple-100 text-sm focus:border-purple-400 outline-none"
                                                    placeholder="Frequency (e.g. Morning)"
                                                    disabled={!isMyPatient}
                                                />
                                            </div>
                                            {isMyPatient && (
                                                <button onClick={() => removeMed(i)} className="text-slate-400 hover:text-red-500 p-2 md:opacity-0 group-hover:opacity-100 transition"><Trash2 className="w-5 h-5" /></button>
                                            )}
                                        </div>
                                    ))}
                                    {(!medPlan.medicines || medPlan.medicines.length === 0) && (
                                        <div className="text-center py-10 bg-slate-50 rounded-2xl border border-dashed border-slate-300 text-slate-400">
                                            {isMyPatient ? "No medications prescribed." : "No medications prescribed yet."}
                                        </div>
                                    )}
                                </div>

                                {isMyPatient && (
                                    <div className="flex justify-end pt-4 border-t border-slate-100">
                                        <button onClick={handleSaveMeds} className="px-8 py-3 bg-purple-600 text-white rounded-xl font-bold shadow-lg shadow-purple-500/30 hover:bg-purple-700 transition-all flex items-center gap-2">
                                            <Save className="h-5 w-5" /> Save Changes
                                        </button>
                                    </div>
                                )}
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
};

export default PatientDetail;
