import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import StaffLayout from './layouts/StaffLayout';
import HomePage from './pages/HomePage';
import DepartmentsPage from './pages/DepartmentsPage';
import DoctorsPage from './pages/DoctorsPage';
import FacilitiesPage from './pages/FacilitiesPage';
import ContactPage from './pages/ContactPage';
import BookAppointmentPage from './pages/BookAppointmentPage';
import MyRecordsPage from './pages/MyRecordsPage';
import LoginPage from './pages/LoginPage';
import StaffOverviewPage from './pages/StaffOverviewPage';
import StaffAppointmentsPage from './pages/StaffAppointmentsPage';
import StaffDepartmentsPage from './pages/StaffDepartmentsPage';
import StaffDoctorsPage from './pages/StaffDoctorsPage';
import StaffSlotsPage from './pages/StaffSlotsPage';

function ProtectedRoute({ children, allowedRoles = ['staff', 'admin'] }) {
  const { user, loading } = useAuth();
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center text-sm text-slate-500 bg-slate-50">
        Loading...
      </div>
    );
  }
  if (!user) {
    return <Navigate to="/staff/login" replace />;
  }
  if (!allowedRoles.includes(user.role)) {
    return <Navigate to="/staff/overview" replace />;
  }
  return children;
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          {/* Public Hospital Routes */}
          <Route path="/" element={<HomePage />} />
          <Route path="/departments" element={<DepartmentsPage />} />
          <Route path="/doctors" element={<DoctorsPage />} />
          <Route path="/facilities" element={<FacilitiesPage />} />
          <Route path="/contact" element={<ContactPage />} />
          <Route path="/book" element={<BookAppointmentPage />} />
          <Route path="/my-records" element={<MyRecordsPage />} />

          {/* Staff & Admin Portal */}
          <Route path="/staff/login" element={<LoginPage />} />
          <Route
            path="/staff"
            element={
              <ProtectedRoute allowedRoles={['staff', 'admin']}>
                <StaffLayout />
              </ProtectedRoute>
            }
          >
            <Route index element={<Navigate to="/staff/overview" replace />} />
            <Route path="overview" element={<StaffOverviewPage />} />
            <Route path="appointments" element={<StaffAppointmentsPage />} />
            <Route path="departments" element={<StaffDepartmentsPage />} />
            <Route path="doctors" element={<StaffDoctorsPage />} />
            <Route path="slots" element={<StaffSlotsPage />} />
          </Route>

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
