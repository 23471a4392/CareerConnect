import React, { Suspense, lazy } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AppProvider, useApp } from './context/AppContext';
import { UserRole } from './types';

import { PublicLayout } from './components/layouts/PublicLayout';
import { AdminLayout } from './components/layouts/AdminLayout';
import { SeekerLayout } from './components/layouts/SeekerLayout';

import { AccessDenied } from './components/shared/AccessDenied';
import { CommandPalette } from './components/shared/CommandPalette';
import { ErrorBoundary } from './components/shared/ErrorBoundary';
import { ToastContainer } from './components/ui';

// Eager-load the public landing page for fast initial paint
import { LandingPage } from './pages/public/LandingPage';

// Lazy-load secondary public pages, shared views, and role dashboards
const ExploreJobsPage = lazy(() =>
  import('./pages/public/ExploreJobsPage').then((m) => ({ default: m.ExploreJobsPage })),
);
const CompaniesPage = lazy(() =>
  import('./pages/public/CompaniesPage').then((m) => ({ default: m.CompaniesPage })),
);
const JobDetailView = lazy(() =>
  import('./components/shared/JobDetailView').then((m) => ({ default: m.JobDetailView })),
);
const NotificationsView = lazy(() =>
  import('./components/shared/NotificationsView').then((m) => ({ default: m.NotificationsView })),
);
const MessagesView = lazy(() =>
  import('./components/shared/MessagesView').then((m) => ({ default: m.MessagesView })),
);
const AboutPage = lazy(() =>
  import('./pages/public/AboutPage').then((m) => ({ default: m.AboutPage })),
);
const ContactPage = lazy(() =>
  import('./pages/public/ContactPage').then((m) => ({ default: m.ContactPage })),
);
const LegalPage = lazy(() =>
  import('./pages/public/LegalPage').then((m) => ({ default: m.LegalPage })),
);
const SignInPage = lazy(() =>
  import('./pages/public/SignInPage').then((m) => ({ default: m.SignInPage })),
);
const SignUpPage = lazy(() =>
  import('./pages/public/SignUpPage').then((m) => ({ default: m.SignUpPage })),
);

const AdminOverview = lazy(() =>
  import('./pages/admin/AdminOverview').then((m) => ({ default: m.AdminOverview })),
);
const AdminPostJob = lazy(() =>
  import('./pages/admin/AdminPostJob').then((m) => ({ default: m.AdminPostJob })),
);
const AdminManageJobs = lazy(() =>
  import('./pages/admin/AdminManageJobs').then((m) => ({ default: m.AdminManageJobs })),
);
const AdminApplications = lazy(() =>
  import('./pages/admin/AdminApplications').then((m) => ({ default: m.AdminApplications })),
);
const AdminPipeline = lazy(() =>
  import('./pages/admin/AdminPipeline').then((m) => ({ default: m.AdminPipeline })),
);
const AdminJobSeekers = lazy(() =>
  import('./pages/admin/AdminJobSeekers').then((m) => ({ default: m.AdminJobSeekers })),
);
const AdminPosterGenerator = lazy(() =>
  import('./pages/admin/AdminPosterGenerator').then((m) => ({ default: m.AdminPosterGenerator })),
);
const AdminAnalytics = lazy(() =>
  import('./pages/admin/AdminAnalytics').then((m) => ({ default: m.AdminAnalytics })),
);
const AdminAuditLogs = lazy(() =>
  import('./pages/admin/AdminAuditLogs').then((m) => ({ default: m.AdminAuditLogs })),
);
const AdminTaxonomy = lazy(() =>
  import('./pages/admin/AdminTaxonomy').then((m) => ({ default: m.AdminTaxonomy })),
);
const AdminSettings = lazy(() =>
  import('./pages/admin/AdminSettings').then((m) => ({ default: m.AdminSettings })),
);

const SeekerOverview = lazy(() =>
  import('./pages/seeker/SeekerOverview').then((m) => ({ default: m.SeekerOverview })),
);
const SeekerProfile = lazy(() =>
  import('./pages/seeker/SeekerProfile').then((m) => ({ default: m.SeekerProfile })),
);
const SeekerRecommendedJobs = lazy(() =>
  import('./pages/seeker/SeekerRecommendedJobs').then((m) => ({
    default: m.SeekerRecommendedJobs,
  })),
);
const SeekerApplications = lazy(() =>
  import('./pages/seeker/SeekerApplications').then((m) => ({ default: m.SeekerApplications })),
);
const SeekerInterviews = lazy(() =>
  import('./pages/seeker/SeekerInterviews').then((m) => ({ default: m.SeekerInterviews })),
);
const SeekerSavedJobs = lazy(() =>
  import('./pages/seeker/SeekerSavedJobs').then((m) => ({ default: m.SeekerSavedJobs })),
);
const SeekerSettings = lazy(() =>
  import('./pages/seeker/SeekerSettings').then((m) => ({ default: m.SeekerSettings })),
);

const RouteLoadingFallback: React.FC = () => (
  <div className="min-h-[45vh] flex items-center justify-center p-8" role="status" aria-live="polite">
    <div className="flex items-center gap-3 text-sm font-semibold text-charcoal-500 dark:text-[#98A49D]">
      <span className="w-4 h-4 rounded-full border-2 border-emeraldBrand border-t-transparent animate-spin" />
      Loading view…
    </div>
  </div>
);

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
      <Suspense fallback={<RouteLoadingFallback />}>
        <Routes>
          {/* Public Portal */}
          <Route element={<PublicLayout />}>
            <Route path="/" element={<LandingPage />} />
            <Route path="/jobs" element={<ExploreJobsPage />} />
            <Route path="/companies" element={<CompaniesPage />} />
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
            <Route path="pipeline" element={<AdminPipeline />} />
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
            <Route path="messages" element={<MessagesView />} />
            <Route path="analytics" element={<AdminAnalytics />} />
            <Route path="taxonomy" element={<AdminTaxonomy />} />
            <Route path="audit-logs" element={<AdminAuditLogs />} />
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
            <Route path="interviews" element={<SeekerInterviews />} />
            <Route
              path="notifications"
              element={
                <NotificationsView
                  title="My Notifications"
                  subtitle="Private alerts for your application updates, matching job posts, and closing deadlines."
                />
              }
            />
            <Route path="messages" element={<MessagesView />} />
            <Route path="saved" element={<SeekerSavedJobs />} />
            <Route path="settings" element={<SeekerSettings />} />
          </Route>

          {/* Fallback */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Suspense>
      <CommandPalette />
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
