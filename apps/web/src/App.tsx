import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { AppShell } from './components/AppShell';
import { ProtectedRoute } from './components/ProtectedRoute';
import { AuthProvider } from './context/AuthContext';
import { ActivatePage } from './pages/ActivatePage';
import { AdminRolesPage } from './pages/AdminRolesPage';
import { ApplicationDecisionPage } from './pages/ApplicationDecisionPage';
import { ApplicationTrackPage } from './pages/ApplicationTrackPage';
import { AttendancePage } from './pages/AttendancePage';
import { CertificateVerifyPage } from './pages/CertificateVerifyPage';
import { CreativeInputPage } from './pages/CreativeInputPage';
import { HeartbeatsPage } from './pages/HeartbeatsPage';
import { TeamsPage } from './pages/TeamsPage';
import { SubmissionsPage } from './pages/SubmissionsPage';
import { GamePlayerPage } from './pages/GamePlayerPage';
import { VotingResultsPage } from './pages/VotingResultsPage';
import { EventShowcasePage } from './pages/EventShowcasePage';
import { JourneyPage } from './pages/JourneyPage';
import { ArchiveReportPage } from './pages/ArchiveReportPage';
import { ChangePasswordPage } from './pages/ChangePasswordPage';
import { EventAdminPage } from './pages/EventAdminPage';
import { EventApplicationsAdminPage } from './pages/EventApplicationsAdminPage';
import { EventApplyPage } from './pages/EventApplyPage';
import { EventPublicPage } from './pages/EventPublicPage';
import { EventsCatalogPage } from './pages/EventsCatalogPage';
import { ForgotPasswordPage } from './pages/ForgotPasswordPage';
import { HomePage } from './pages/HomePage';
import { LoginPage } from './pages/LoginPage';
import { NotificationsPage } from './pages/NotificationsPage';
import { PayoutsPage } from './pages/PayoutsPage';
import { ProfilePage } from './pages/ProfilePage';
import { RegisterPage } from './pages/RegisterPage';
import { ResetPasswordPage } from './pages/ResetPasswordPage';
import { TrainingSessionsPage } from './pages/TrainingSessionsPage';
import { TypographyTestPage } from './pages/TypographyTestPage';

export function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AppShell>
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/events" element={<EventsCatalogPage />} />
            <Route path="/events/:slug" element={<EventPublicPage />} />
            <Route path="/events/:slug/apply" element={<EventApplyPage />} />
            <Route path="/applications/track" element={<ApplicationTrackPage />} />
            <Route path="/certificates/verify" element={<CertificateVerifyPage />} />
            <Route path="/certificates/verify/:code" element={<CertificateVerifyPage />} />
            <Route path="/tipografi-test" element={<TypographyTestPage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />
            <Route path="/activate" element={<ActivatePage />} />
            <Route path="/forgot-password" element={<ForgotPasswordPage />} />
            <Route path="/reset-password" element={<ResetPasswordPage />} />
            <Route
              path="/change-password"
              element={
                <ProtectedRoute allowDuringPasswordChange>
                  <ChangePasswordPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/profile"
              element={
                <ProtectedRoute>
                  <ProfilePage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/notifications"
              element={
                <ProtectedRoute>
                  <NotificationsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/applications/decision"
              element={
                <ProtectedRoute>
                  <ApplicationDecisionPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/events"
              element={
                <ProtectedRoute>
                  <EventAdminPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/events/:eventId/applications"
              element={
                <ProtectedRoute>
                  <EventApplicationsAdminPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/events/:eventId/training"
              element={
                <ProtectedRoute>
                  <TrainingSessionsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/events/:eventId/payouts"
              element={
                <ProtectedRoute>
                  <PayoutsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/events/:eventId/attendance"
              element={
                <ProtectedRoute>
                  <AttendancePage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/events/:eventId/creative-inputs"
              element={
                <ProtectedRoute>
                  <CreativeInputPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/events/:eventId/teams"
              element={
                <ProtectedRoute>
                  <TeamsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/teams/:teamId/heartbeats"
              element={
                <ProtectedRoute>
                  <HeartbeatsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/events/:eventId/submissions"
              element={
                <ProtectedRoute>
                  <SubmissionsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/submissions/:submissionId/play"
              element={
                <ProtectedRoute>
                  <GamePlayerPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/events/:eventId/voting"
              element={
                <ProtectedRoute>
                  <VotingResultsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/events/:eventId/showcase"
              element={
                <ProtectedRoute>
                  <EventShowcasePage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/events/:eventId/journey"
              element={
                <ProtectedRoute>
                  <JourneyPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/events/:eventId/archive"
              element={
                <ProtectedRoute>
                  <ArchiveReportPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/roles"
              element={
                <ProtectedRoute>
                  <AdminRolesPage />
                </ProtectedRoute>
              }
            />
          </Routes>
        </AppShell>
      </AuthProvider>
    </BrowserRouter>
  );
}
