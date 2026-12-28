import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AppProvider, useApp } from './context/AppContext';
import { UserRole } from './types';

import { PublicLayout } from './components/layouts/PublicLayout';
import { AdminLayout } from './components/layouts/AdminLayout';
import { SeekerLayout } from './components/layouts/SeekerLayout';

import { AccessDenied } from './components/shared/AccessDenied';
import { ErrorBoundary } from './components/shared/ErrorBoundary';
import { JobDetailView } from './components/shared/JobDetailView';
import { NotificationsView } from './components/shared/NotificationsView';
import { ToastContainer } from './components/ui';

import { LandingPage } from './pages/public/LandingPage';
import { ExploreJobsPage } from './pages/public/ExploreJobsPage';
import { AboutPage } from './pages/public/AboutPage';
import { ContactPage } from './pages/public/ContactPage';
import { LegalPage } from './pages/public/LegalPage';
import { SignInPage } from './pages/public/SignInPage';
import { SignUpPage } from './pages/public/SignUpPage';

import { AdminOverview } from './pages/admin/AdminOverview';
import { AdminPostJob } from './pages/admin/AdminPostJob';
import { AdminManageJobs } from './pages/admin/AdminManageJobs';
import { AdminApplications } from './pages/admin/AdminApplications';
import { AdminJobSeekers } from './pages/admin/AdminJobSeekers';
import { AdminPosterGenerator } from './pages/admin/AdminPosterGenerator';
import { AdminAnalytics } from './pages/admin/AdminAnalytics';
import { AdminSettings } from './pages/admin/AdminSettings';

import { SeekerOverview } from './pages/seeker/SeekerOverview';
import { SeekerProfile } from './pages/seeker/SeekerProfile';
import { SeekerRecommendedJobs } from './pages/seeker/SeekerRecommendedJobs';
import { SeekerApplications } from './pages/seeker/SeekerApplications';
import { SeekerSavedJobs } from './pages/seeker/SeekerSavedJobs';
import { SeekerSettings } from './pages/seeker/SeekerSettings';

const RequireRole: React.FC<{ role: UserRole; children: React.ReactElement }> = ({
  role,
  children,
}) => {
  const { currentUser } = useApp();
  if (!currentUser) return <Navigate to="/login" replace />;
  if (currentUser.role !== role) return <AccessDenied requiredRole={role} />;
  return children;
};

const AppRoutes: React.FC = () => {
  const { toasts, dismissToast } = useApp();

  return (
    <>
      <Routes>
        {/* Public Portal */}
        <Route element={<PublicLayout />}>
          <Route path="/" element={<LandingPage />} />
          <Route path="/jobs" element={<ExploreJobsPage />} />
          <Route
            path="/jobs/:jobId"
            element={
              <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
                <JobDetailView backTo="/jobs" />
              </div>
            }
          />
          <Route path="/about" element={<AboutPage />} />
          <Route path="/contact" element={<ContactPage />} />
          <Route path="/privacy" element={<LegalPage kind="privacy" />} />
          <Route path="/terms" element={<LegalPage kind="terms" />} />
          <Route path="/login" element={<SignInPage />} />
          <Route path="/signup" element={<SignUpPage />} />
        </Route>

        {/* Protected Admin Dashboard */}
        <Route
          path="/admin"
          element={
            <RequireRole role="admin">
              <AdminLayout />
            </RequireRole>
          }
        >
          <Route index element={<AdminOverview />} />
          <Route path="post-job" element={<AdminPostJob />} />
          <Route path="jobs" element={<AdminManageJobs />} />
          <Route path="jobs/:jobId/edit" element={<AdminPostJob />} />
          <Route path="applications" element={<AdminApplications />} />
          <Route path="seekers" element={<AdminJobSeekers />} />
          <Route path="posters" element={<AdminPosterGenerator />} />
          <Route
            path="notifications"
            element={
              <NotificationsView
                title="Admin Notifications"
                subtitle="Live alerts for new candidate registrations, applications, profile updates, and contact inquiries."
              />
            }
          />
          <Route path="analytics" element={<AdminAnalytics />} />
          <Route path="settings" element={<AdminSettings />} />
        </Route>

        {/* Protected Job Seeker Dashboard */}
        <Route
          path="/seeker"
          element={
            <RequireRole role="job_seeker">
              <SeekerLayout />
            </RequireRole>
          }
        >
          <Route index element={<SeekerOverview />} />
          <Route path="profile" element={<SeekerProfile />} />
          <Route path="jobs" element={<ExploreJobsPage seekerMode />} />
          <Route path="jobs/:jobId" element={<JobDetailView backTo="/seeker/jobs" />} />
          <Route path="recommended" element={<SeekerRecommendedJobs />} />
          <Route path="applications" element={<SeekerApplications />} />
          <Route
            path="notifications"
            element={
              <NotificationsView
                title="My Notifications"
                subtitle="Private alerts for your application updates, matching job posts, and closing deadlines."
              />
            }
          />
          <Route path="saved" element={<SeekerSavedJobs />} />
          <Route path="settings" element={<SeekerSettings />} />
        </Route>

        {/* Fallback */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </>
  );
};

export function App() {
  return (
    <ErrorBoundary>
      <AppProvider>
        <BrowserRouter>
          <AppRoutes />
        </BrowserRouter>
      </AppProvider>
    </ErrorBoundary>
  );
}

export default App;
