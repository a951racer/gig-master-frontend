import { BrowserRouter, Routes, Route, Navigate, Outlet } from 'react-router-dom'
import { AuthProvider, useAuth } from '../auth/AuthContext'
import { BandProvider } from '../auth/BandContext'
import ProtectedRoute from './ProtectedRoute'
import NavBar from '../components/NavBar'

import LoginPage from '../pages/auth/LoginPage'
import RegisterPage from '../pages/auth/RegisterPage'
import ForgotPasswordPage from '../pages/auth/ForgotPasswordPage'
import ResetPasswordPage from '../pages/auth/ResetPasswordPage'

// Lazy placeholders — will be replaced as pages are implemented
import { lazy, Suspense } from 'react'
const SongListPage = lazy(() => import('../pages/songs/SongListPage'))
const SongFormPage = lazy(() => import('../pages/songs/SongFormPage'))
const SongDetailPage = lazy(() => import('../pages/songs/SongDetailPage'))
const ChartViewerPage = lazy(() => import('../pages/charts/ChartViewerPage'))
const ChartEditorPage = lazy(() => import('../pages/charts/ChartEditorPage'))
const PlaylistListPage = lazy(() => import('../pages/playlists/PlaylistListPage'))
const PlaylistDetailPage = lazy(() => import('../pages/playlists/PlaylistDetailPage'))
const PlaylistFormPage = lazy(() => import('../pages/playlists/PlaylistFormPage'))
const GigListPage = lazy(() => import('../pages/gigs/GigListPage'))
const GigDetailPage = lazy(() => import('../pages/gigs/GigDetailPage'))
const GigChartsPage = lazy(() => import('../pages/gigs/GigChartsPage'))
const GigFormPage = lazy(() => import('../pages/gigs/GigFormPage'))

// Band member pages
const CreateBandPage = lazy(() => import('../pages/bands/CreateBandPage'))
const JoinBandPage = lazy(() => import('../pages/bands/JoinBandPage'))
const JoinRequestsPage = lazy(() => import('../pages/bands/JoinRequestsPage'))

// Self-service profile page
const ProfilePage = lazy(() => import('../pages/profile/ProfilePage'))

// Band-admin pages (self-gate on currentBand.isAdmin)
const BandAdminPage = lazy(() => import('../pages/band-admin/BandAdminPage'))
const JoinRequestQueuePage = lazy(() => import('../pages/band-admin/JoinRequestQueuePage'))
const BandGenreEditorPage = lazy(() => import('../pages/band-admin/BandGenreEditorPage'))
const InvitesPage = lazy(() => import('../pages/band-admin/InvitesPage'))

// Copy Songs (system admins or admins of 2+ bands; page self-gates)
const CopySongsPage = lazy(() => import('../pages/copy-songs/CopySongsPage'))

// Public invite-accept landing page
const AcceptInvitePage = lazy(() => import('../pages/invites/AcceptInvitePage'))

// Gig Master Live — chromeless performance mode layout (no NavBar shell)
const LiveLayout = lazy(() => import('../pages/live/LiveLayout'))
const LiveGigPicker = lazy(() => import('../pages/live/LiveGigPicker'))
const LiveSetup = lazy(() => import('../pages/live/LiveSetup'))
const LivePerformance = lazy(() => import('../pages/live/LivePerformance'))

// Sysadmin pages (self-gate on role === 'system_administrator')
const AdminPage = lazy(() => import('../pages/admin/AdminPage'))
const UserListPage = lazy(() => import('../pages/admin/users/UserListPage'))
const UserDetailPage = lazy(() => import('../pages/admin/users/UserDetailPage'))
const BandAdminListPage = lazy(() => import('../pages/admin/bands/BandAdminListPage'))
const BandDetailPage = lazy(() => import('../pages/admin/bands/BandDetailPage'))
const SeedGenreListPage = lazy(() => import('../pages/admin/seed-genres/SeedGenreListPage'))

// Auth-aware fallback for unknown routes. Authenticated users go to the app
// home (/songs); everyone else goes to /login. Redirects rather than rendering
// the login form inline (which previously left the NavBar visible on dead
// routes like the removed /admin/genres).
function RootRedirect() {
  const { token, isLoading } = useAuth()
  if (isLoading) {
    return <div className="flex items-center justify-center h-64 text-gray-400">Loading...</div>
  }
  return <Navigate to={token ? '/songs' : '/login'} replace />
}

/**
 * The main app shell: a fixed-viewport flex column that never scrolls at the
 * window level. The NavBar is a non-shrinking row; the content region below
 * fills the rest and scrolls INTERNALLY. Most pages simply scroll within this
 * region (visually identical to the old window scroll); a page can instead
 * fill it exactly and manage its own inner scroll (e.g. SongListPage's
 * scrolling table).
 *
 * This is a react-router layout route element: the matched child route renders
 * through the <Outlet/> below. The Gig Master Live (`/live`) routes are mounted
 * as a SIBLING of this layout (via LiveLayout) so they render WITHOUT this
 * NavBar + scroll-region chrome.
 */
function AppShellLayout() {
  return (
    <div className="h-screen flex flex-col overflow-hidden">
      <NavBar />
      <div
        className="flex-1 min-h-0 overflow-y-auto bg-[#16132a] text-gray-100 bg-cover bg-center bg-no-repeat bg-fixed relative"
        style={{ backgroundImage: "linear-gradient(rgba(22, 19, 42, 0.7), rgba(22, 19, 42, 0.7)), url('/images/app-bg.png')" }}
      >
        <Suspense fallback={<div className="flex items-center justify-center h-64 text-gray-400">Loading...</div>}>
          <Outlet />
        </Suspense>
      </div>
    </div>
  )
}

export default function AppRouter() {
  return (
    <BrowserRouter
      future={{
        v7_startTransition: true,
        v7_relativeSplatPath: true,
      }}
    >
      <AuthProvider>
        <BandProvider>
          <Routes>
            {/* Gig Master Live — chromeless performance mode. Rendered as a
                SIBLING of the app shell (no NavBar / scroll region). Protected
                by the same ProtectedRoute as app routes (Req 1.4); AuthProvider
                + BandProvider above remain available so useAuth/useBand work. */}
            <Route
              path="/live"
              element={
                <ProtectedRoute>
                  <Suspense fallback={<div className="flex items-center justify-center h-screen text-gray-400">Loading...</div>}>
                    <LiveLayout />
                  </Suspense>
                </ProtectedRoute>
              }
            >
              {/* `/live` entry: the touch-first gig picker (Req 1.1–1.3). */}
              <Route index element={<LiveGigPicker />} />
              {/* `/live/gigs/:id`: chart-type setup + Start Gig (Req 2.1–2.3). */}
              <Route path="gigs/:id" element={<LiveSetup />} />
              {/* `/live/gigs/:id/play`: full-screen performance reader
                  (Req 3, 4, 7). Chromeless through LiveLayout. */}
              <Route path="gigs/:id/play" element={<LivePerformance />} />
            </Route>

            {/* Existing app routes — rendered WITH the NavBar shell, unchanged. */}
            <Route element={<AppShellLayout />}>
              {/* Public routes */}
              <Route path="/login" element={<LoginPage />} />
              <Route path="/register" element={<RegisterPage />} />
              <Route path="/forgot-password" element={<ForgotPasswordPage />} />
              <Route path="/reset-password" element={<ResetPasswordPage />} />
              <Route path="/invites/accept" element={<AcceptInvitePage />} />

              {/* Protected routes */}
              <Route path="/songs" element={<ProtectedRoute><SongListPage /></ProtectedRoute>} />
              <Route path="/songs/new" element={<ProtectedRoute><SongFormPage /></ProtectedRoute>} />
              <Route path="/songs/:id/edit" element={<ProtectedRoute><SongFormPage /></ProtectedRoute>} />
              <Route path="/songs/:id" element={<ProtectedRoute><SongDetailPage /></ProtectedRoute>} />
              <Route path="/songs/:id/chart" element={<ProtectedRoute><ChartViewerPage /></ProtectedRoute>} />
              <Route path="/songs/:id/chart/edit" element={<ProtectedRoute><ChartEditorPage /></ProtectedRoute>} />
              <Route path="/playlists" element={<ProtectedRoute><PlaylistListPage /></ProtectedRoute>} />
              <Route path="/playlists/new" element={<ProtectedRoute><PlaylistFormPage /></ProtectedRoute>} />
              <Route path="/playlists/:id" element={<ProtectedRoute><PlaylistDetailPage /></ProtectedRoute>} />
              <Route path="/gigs" element={<ProtectedRoute><GigListPage /></ProtectedRoute>} />
              <Route path="/gigs/new" element={<ProtectedRoute><GigFormPage /></ProtectedRoute>} />
              <Route path="/gigs/:id/edit" element={<ProtectedRoute><GigFormPage /></ProtectedRoute>} />
              <Route path="/gigs/:id/charts" element={<ProtectedRoute><GigChartsPage /></ProtectedRoute>} />
              <Route path="/gigs/:id" element={<ProtectedRoute><GigDetailPage /></ProtectedRoute>} />

              {/* Self-service profile */}
              <Route path="/profile" element={<ProtectedRoute><ProfilePage /></ProtectedRoute>} />

              {/* Band member routes */}
              <Route path="/bands/new" element={<ProtectedRoute><CreateBandPage /></ProtectedRoute>} />
              <Route path="/bands/join" element={<ProtectedRoute><JoinBandPage /></ProtectedRoute>} />
              <Route path="/bands/requests" element={<ProtectedRoute><JoinRequestsPage /></ProtectedRoute>} />

              {/* Copy Songs between bands */}
              <Route path="/copy-songs" element={<ProtectedRoute><CopySongsPage /></ProtectedRoute>} />

              {/* Band-admin routes (pages self-gate on currentBand.isAdmin) */}
              <Route path="/band-admin" element={<ProtectedRoute><BandAdminPage /></ProtectedRoute>}>
                <Route index element={<Navigate to="/band-admin/join-requests" replace />} />
                <Route path="join-requests" element={<JoinRequestQueuePage />} />
                <Route path="genres" element={<BandGenreEditorPage />} />
                <Route path="invites" element={<InvitesPage />} />
              </Route>

              {/* Sysadmin routes (pages self-gate on role) */}
              <Route path="/admin" element={<ProtectedRoute><AdminPage /></ProtectedRoute>}>
                <Route index element={<Navigate to="/admin/users" replace />} />
                <Route path="users" element={<UserListPage />} />
                <Route path="users/:id" element={<UserDetailPage />} />
                <Route path="bands" element={<BandAdminListPage />} />
                <Route path="bands/:id" element={<BandDetailPage />} />
                <Route path="seed-genres" element={<SeedGenreListPage />} />
              </Route>

              {/* Default redirect */}
              <Route path="*" element={<RootRedirect />} />
            </Route>
          </Routes>
        </BandProvider>
      </AuthProvider>
    </BrowserRouter>
  )
}
