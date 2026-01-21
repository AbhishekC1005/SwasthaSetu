
import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import Login from './pages/Login';
import Register from './pages/Register';
import Landing from './pages/Landing';

import PatientLayout from './components/layouts/PatientLayout';
import PatientTracking from './pages/PatientTracking';

import DoctorLayout from './components/layouts/DoctorLayout';
import DoctorDashboard from './pages/DoctorDashboard';
import DoctorPatients from './pages/DoctorPatients';
import DoctorProfile from './pages/DoctorProfile';
import DoctorRequests from './pages/DoctorRequests';
import PatientDashboard from './pages/PatientDashboard';
import FoodSearch from './pages/FoodSearch';
import Chat from './pages/Chat';
import PatientDetail from './pages/PatientDetail';
import PatientProfile from './pages/PatientProfile';
import FindDoctors from './pages/FindDoctors';
import DoctorPublicProfile from './pages/DoctorPublicProfile';

const ProtectedRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { isAuthenticated } = useAuth();
  if (!isAuthenticated) return <Navigate to="/login" />;
  return <>{children}</>;
};

const DashboardRedirect = () => {
  const { user } = useAuth();
  if (!user) return <Navigate to="/login" />;
  return user.role === 'doctor' ? <Navigate to="/doctor/dashboard" /> : <Navigate to="/patient/dashboard" />;
};

function App() {
  return (
    <Router>
      <AuthProvider>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/" element={<Landing />} />

          {/* Patient Routes */}
          <Route path="/patient" element={<ProtectedRoute><PatientLayout /></ProtectedRoute>}>
            <Route path="dashboard" element={<PatientDashboard />} />
            <Route path="tracking" element={<PatientTracking />} />
            <Route path="food-search" element={<FoodSearch />} />
            <Route path="chat" element={<Chat />} />
            <Route path="chat/:otherUserId" element={<Chat />} />
            <Route path="profile" element={<PatientProfile />} />
            <Route path="find-doctors" element={<FindDoctors />} />
            <Route path="doctor/:id" element={<DoctorPublicProfile />} />
          </Route>

          {/* Doctor Routes - Layout Wrapped */}
          <Route path="/doctor" element={<ProtectedRoute><DoctorLayout /></ProtectedRoute>}>
            <Route path="dashboard" element={<DoctorDashboard />} />
            <Route path="patients" element={<DoctorPatients />} />
            <Route path="requests" element={<DoctorRequests />} />
            <Route path="chat" element={<Chat />} />
            <Route path="chat/:otherUserId" element={<Chat />} />
            <Route path="profile" element={<DoctorProfile />} />
          </Route>

          {/* Standalone Views (if detail differs from layout, but usually Detail is fine inside layout too) */}
          {/* We'll move PatientDetail inside Doctor Layout for better UX (keeping sidebar) */}
          <Route path="/patient/:id" element={<ProtectedRoute><DoctorLayout /></ProtectedRoute>}>
            <Route index element={<PatientDetail />} />
          </Route>

          {/* Fallback Legacy Routes (Redirect or map to new layout) */}
          <Route path="/doctor-dashboard" element={<Navigate to="/doctor/dashboard" />} />

          {/* Utilities */}
          <Route path="/dashboard" element={<DashboardRedirect />} />
        </Routes>
      </AuthProvider>
    </Router>
  );
}

export default App;
