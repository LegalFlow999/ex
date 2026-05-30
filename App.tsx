
import React from 'react';
import { HashRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import ClientLayout from './components/ClientLayout';
import Dashboard from './pages/Dashboard';
import CaseDetail from './pages/CaseDetail';
import { CustomerIntake } from './pages/CustomerIntake';
import CalendarPage from './pages/CalendarPage';
import SettingsPage from './pages/SettingsPage';
import ConsultationHistory from './pages/ConsultationHistory';
import CallLogsPage from './pages/CallLogsPage';
import LoginPage from './pages/LoginPage';
import SignupPage from './pages/SignupPage';
import AdminUsersPage from './pages/AdminUsersPage';
import AdminActivityPage from './pages/AdminActivityPage';
import UserActivityDetailPage from './pages/UserActivityDetailPage';
import FeeManagementPage from './pages/FeeManagementPage';
import ContractManagementPage from './pages/ContractManagementPage';
import { LeadManagementPage } from './pages/LeadManagementPage';
import LandingPage from './pages/LandingPage';
import MyPage from './pages/MyPage';
import DebtCertificateRequestPage from './pages/DebtCertificateRequestPage';
import ContractCreationPage from './pages/ContractCreationPage';
import CourtFilingDetail from './pages/CourtFilingDetail';
import CourtFilingPrepPage from './pages/CourtFilingPrepPage';
import CorrectionManagementPage from './pages/CorrectionManagementPage';

// Portal Pages
import ClientDashboard from './pages/ClientDashboard';
import ClientDocuments from './pages/ClientDocuments';
import ClientFees from './pages/ClientFees';
import ClientCalendar from './pages/ClientCalendar';

import { AuthProvider, useAuth } from './contexts/AuthContext';

const PrivateRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, loading } = useAuth();
  if (loading) return <div className="min-h-screen flex items-center justify-center bg-slate-950 text-white">로딩 중...</div>;
  if (!user) return <Navigate to="/login" replace />;
  if (user.role === 'client') return <Navigate to="/portal" replace />;
  return <>{children}</>;
};

const ClientPrivateRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
    const { user, loading } = useAuth();
    if (loading) return <div className="min-h-screen flex items-center justify-center bg-slate-950 text-white">로딩 중...</div>;
    if (!user || user.role !== 'client') return <Navigate to="/login" replace />;
    return <>{children}</>;
};

const AdminRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, loading, isAdmin } = useAuth();
  if (loading) return null;
  if (!user || !isAdmin) return <Navigate to="/" replace />;
  return <>{children}</>;
};

const AppRoutes: React.FC = () => {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/signup" element={<SignupPage />} />
      <Route path="/landing" element={<LandingPage />} />
      
      {/* Client Portal Routes */}
      <Route path="/portal/*" element={
          <ClientPrivateRoute>
              <ClientLayout>
                <Routes>
                    <Route path="/" element={<ClientDashboard />} />
                    <Route path="/documents" element={<ClientDocuments />} />
                    <Route path="/fees" element={<ClientFees />} />
                    <Route path="/calendar" element={<ClientCalendar />} />
                </Routes>
              </ClientLayout>
          </ClientPrivateRoute>
      } />

      <Route path="/case/:id/debt-certificate" element={<PrivateRoute><DebtCertificateRequestPage /></PrivateRoute>} />
      <Route path="/case/:id/contract" element={<PrivateRoute><ContractCreationPage /></PrivateRoute>} />
      <Route path="/case/:id/correction" element={<PrivateRoute><CorrectionManagementPage /></PrivateRoute>} />
      <Route path="/case/:id/filing-summary" element={<PrivateRoute><CourtFilingDetail /></PrivateRoute>} />
      <Route path="/case/:id/filing-prep" element={<PrivateRoute><CourtFilingPrepPage /></PrivateRoute>} />

      <Route path="/*" element={
        <PrivateRoute>
          <Layout>
            <Routes>
              <Route path="/" element={<Dashboard />} />
              <Route path="/intake" element={<CustomerIntake />} />
              <Route path="/case/:id" element={<CaseDetail />} />
              <Route path="/calendar" element={<CalendarPage />} />
              <Route path="/fees" element={<FeeManagementPage />} />
              <Route path="/contracts" element={<ContractManagementPage />} />
              <Route path="/calls" element={<CallLogsPage />} />
              <Route path="/history" element={<ConsultationHistory />} />
              <Route path="/settings" element={<SettingsPage />} />
              <Route path="/leads" element={<LeadManagementPage />} />
              <Route path="/mypage" element={<MyPage />} />
              <Route path="/admin/users" element={<AdminRoute><AdminUsersPage /></AdminRoute>} />
              <Route path="/admin/activity" element={<AdminRoute><AdminActivityPage /></AdminRoute>} />
              <Route path="/admin/activity/:userId" element={<AdminRoute><UserActivityDetailPage /></AdminRoute>} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </Layout>
        </PrivateRoute>
      } />
    </Routes>
  );
};

const App: React.FC = () => {
  return (
    <AuthProvider>
      <Router>
        <AppRoutes />
      </Router>
    </AuthProvider>
  );
};

export default App;
