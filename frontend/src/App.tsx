import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { Toaster } from 'sonner';

import Landing from './pages/Landing';
import Login from './pages/Login';
import Register from './pages/Register';
import DoctorDashboard from './pages/DoctorDashboard';
import PatientDashboard from './pages/PatientDashboard';
import DoctorPatients from './pages/DoctorPatients';
import DoctorRequests from './pages/DoctorRequests';
import DoctorAppointments from './pages/DoctorAppointments';
import PatientAppointments from './pages/PatientAppointments';
import PatientDetail from './pages/PatientDetail';
import DoctorProfile from './pages/DoctorProfile';
import PatientProfile from './pages/PatientProfile';
import DoctorPublicProfile from './pages/DoctorPublicProfile';
import PatientTracking from './pages/PatientTracking';
import FindDoctors from './pages/FindDoctors';
import FoodSearch from './pages/FoodSearch';
import Chat from './pages/Chat';
import DoctorLayout from './components/layouts/DoctorLayout';
import PatientLayout from './components/layouts/PatientLayout';
import './App.css';

function ProtectedRoute({ children, role }: { children: React.ReactNode; role?: string }) {
  const { user, loading } = useAuth();
  if (loading) return <div className="flex items-center justify-center min-h-screen"><div className="w-8 h-8 border-3 border-primary-300 border-t-primary-600 rounded-full animate-spin" /></div>;
  if (!user) return <Navigate to="/login" />;
  if (role && user.role !== role) return <Navigate to="/" />;
  return <>{children}</>;
}

function App() {
  return (
    <Router>
      <AuthProvider>
        <Toaster position="top-right" richColors closeButton />
        <Routes>
          <Route path="/" element={<Landing />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />

          {/* Doctor Routes */}
          <Route path="/doctor" element={<ProtectedRoute role="doctor"><DoctorLayout /></ProtectedRoute>}>
            <Route index element={<DoctorDashboard />} />
            <Route path="patients" element={<DoctorPatients />} />
            <Route path="patients/:id" element={<PatientDetail />} />
            <Route path="requests" element={<DoctorRequests />} />
            <Route path="appointments" element={<DoctorAppointments />} />
            <Route path="profile" element={<DoctorProfile />} />
            <Route path="chat" element={<Chat />} />
          </Route>

          {/* Patient Routes */}
          <Route path="/patient" element={<ProtectedRoute role="patient"><PatientLayout /></ProtectedRoute>}>
            <Route index element={<PatientDashboard />} />
            <Route path="tracking" element={<PatientTracking />} />
            <Route path="appointments" element={<PatientAppointments />} />
            <Route path="find-doctors" element={<FindDoctors />} />
            <Route path="food-search" element={<FoodSearch />} />
            <Route path="profile" element={<PatientProfile />} />
            <Route path="chat" element={<Chat />} />
          </Route>

          <Route path="/doctor-profile/:id" element={<DoctorPublicProfile />} />
        </Routes>
      </AuthProvider>
    </Router>
  );
}

export default App;
