import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import Navbar from './components/Navbar';
import AdminLayout from './components/AdminLayout';

// Pages
import Home from './pages/Home';
import ProjectDetails from './pages/ProjectDetails';
import AdminDashboard from './pages/AdminDashboard';
import ViewerDashboard from './pages/ViewerDashboard';
import AdminProjects from './pages/AdminProjects';
import AdminCareers from './pages/AdminCareers';
import AdminUsers from './pages/AdminUsers';
import AdminReports from './pages/AdminReports';
import AdminBackup from './pages/AdminBackup';
import AdminLogs from './pages/AdminLogs';
import AdminSettings from './pages/AdminSettings';
import AdminDatabase from './pages/AdminDatabase';
import AdminDocumentation from './pages/AdminDocumentation';
import Login from './pages/Login';
import { SettingsProvider } from './contexts/SettingsContext';
import ErrorBoundary from './components/ErrorBoundary';

const ProtectedRoute = ({ children, requiredRole }: { children: React.ReactNode, requiredRole?: string }) => {
  const { user, profile, loading } = useAuth();
  
  if (loading) return (
     <div className="flex h-screen items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
     </div>
  );

  if (!user) return <Navigate to="/login" state={{ from: window.location }} replace />;
  
  if (requiredRole && profile?.role !== requiredRole && profile?.role !== 'admin') {
    if (profile?.role === 'editor') {
      return <Navigate to="/admin/projects" replace />;
    }
    if (profile?.role === 'viewer') {
      return <Navigate to="/admin" replace />;
    }
    return <Navigate to="/" replace />;
  }

  return <>{children}</>;
};

const AdminIndexRoute = () => {
  const { profile } = useAuth();
  if (profile?.role === 'editor') {
    return <Navigate to="/admin/projects" replace />;
  }
  if (profile?.role === 'viewer') {
    return <ViewerDashboard />;
  }
  return <AdminDashboard />;
};

export default function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <SettingsProvider>
          <BrowserRouter>
            <div className="min-h-screen bg-white">
              <Routes>
                {/* User Facing Public Routes */}
                <Route path="/" element={<><Navbar /><Home /></>} />
                <Route path="/project/:id" element={<><Navbar /><ProjectDetails /></>} />
                <Route path="/login" element={<Login />} />

                {/* Role-Based Back-office Routes */}
                <Route path="/admin" element={
                  <ProtectedRoute>
                    <AdminLayout />
                  </ProtectedRoute>
                }>
                  <Route index element={<AdminIndexRoute />} />
                  <Route path="projects" element={<AdminProjects />} />
                  <Route path="careers" element={<ProtectedRoute requiredRole="admin"><AdminCareers /></ProtectedRoute>} />
                  <Route path="users" element={<ProtectedRoute requiredRole="admin"><AdminUsers /></ProtectedRoute>} />
                  <Route path="reports" element={<AdminReports />} />
                  <Route path="backup" element={<ProtectedRoute requiredRole="admin"><AdminBackup /></ProtectedRoute>} />
                  <Route path="database" element={<ProtectedRoute requiredRole="admin"><AdminDatabase /></ProtectedRoute>} />
                  <Route path="logs" element={<ProtectedRoute requiredRole="admin"><AdminLogs /></ProtectedRoute>} />
                  <Route path="settings" element={<ProtectedRoute requiredRole="admin"><AdminSettings /></ProtectedRoute>} />
                  <Route path="documentation" element={<ProtectedRoute requiredRole="admin"><AdminDocumentation /></ProtectedRoute>} />
                </Route>

                <Route path="*" element={<Navigate to="/" />} />
              </Routes>
            </div>
          </BrowserRouter>
        </SettingsProvider>
      </AuthProvider>
    </ErrorBoundary>
  );
}
