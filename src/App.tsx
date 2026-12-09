import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { AuthProvider } from './contexts/AuthContext'
import { useAuth } from './contexts/useAuth'
import LoginPage from './pages/LoginPage'
import ForgotPasswordPage from './pages/ForgotPasswordPage'
import ResetPasswordPage from './pages/ResetPasswordPage'
import MFAPage from './pages/MFAPage'
import DashboardPage from './pages/DashboardPage'
import { ProtectedRoute } from './routes/ProtectedRoute'
import LandingPage from './pages/LandingPage'
import PortalLoginPage from './pages/PortalLoginPage'
import RoleDashboardPage from './pages/RoleDashboardPage'
import WorkflowPage from './pages/WorkflowPage'
import CreateTransportPage from './pages/CreateTransportPage'
import DriverNavigationPage from './pages/DriverNavigationPage'
import DriverObstaclePage from './pages/DriverObstaclePage'
import DriverAssignmentPage from './pages/DriverAssignmentPage'

function AppRoutes() {
  const { user, loading, pendingMfa } = useAuth()

  if (loading) {
    return <div className="flex min-h-screen items-center justify-center text-sm font-medium text-slate-600">Loading authentication...</div>
  }

  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={user ? <Navigate to="/dashboard" replace /> : <LoginPage />} />
        <Route path="/login/:role" element={<PortalLoginPage />} />
        <Route path="/forgot-password" element={<ForgotPasswordPage />} />
        <Route path="/reset-password" element={<ResetPasswordPage />} />
        <Route path="/mfa" element={pendingMfa ? <MFAPage /> : <Navigate to="/login" replace />} />
        <Route
          path="/dashboard"
          element={
            <ProtectedRoute>
              <DashboardPage />
            </ProtectedRoute>
          }
        />
        <Route path="/driver/dashboard" element={<ProtectedRoute role="driver"><RoleDashboardPage role="driver" /></ProtectedRoute>} />
        <Route path="/owner/dashboard" element={<ProtectedRoute role="owner"><RoleDashboardPage role="owner" /></ProtectedRoute>} />
        <Route path="/government/dashboard" element={<ProtectedRoute role="government"><RoleDashboardPage role="government" /></ProtectedRoute>} />
        <Route path="/driver/pending" element={<ProtectedRoute role="driver"><div className="flex min-h-screen items-center justify-center p-6 text-center"><div><h1 className="text-2xl font-bold text-slate-900">Account awaiting approval</h1><p className="mt-2 text-slate-600">Your account is awaiting approval from your transport owner.</p></div></div></ProtectedRoute>} />
        <Route path="/driver/report-obstacle" element={<ProtectedRoute role="driver"><DriverObstaclePage /></ProtectedRoute>} />
        <Route path="/driver/navigation" element={<ProtectedRoute role="driver"><DriverNavigationPage /></ProtectedRoute>} />
        <Route path="/owner/create-transport" element={<ProtectedRoute role="owner"><CreateTransportPage /></ProtectedRoute>} />
        <Route path="/owner/assignments" element={<ProtectedRoute role="owner"><DriverAssignmentPage /></ProtectedRoute>} />
        <Route path="/owner/driver-approvals" element={<ProtectedRoute role="owner"><WorkflowPage /></ProtectedRoute>} />
        <Route path="/owner/vehicles" element={<ProtectedRoute role="owner"><WorkflowPage /></ProtectedRoute>} />
        <Route path="/owner/obstacles" element={<ProtectedRoute role="owner"><WorkflowPage /></ProtectedRoute>} />
        <Route path="/government/rescue" element={<ProtectedRoute role="government"><WorkflowPage /></ProtectedRoute>} />
        <Route path="/driver/:mode" element={<ProtectedRoute role="driver"><WorkflowPage /></ProtectedRoute>} />
        <Route path="/owner/:mode" element={<ProtectedRoute role="owner"><WorkflowPage /></ProtectedRoute>} />
        <Route path="/government/:mode" element={<ProtectedRoute role="government"><WorkflowPage /></ProtectedRoute>} />
        <Route path="/" element={<LandingPage />} />
      </Routes>
    </BrowserRouter>
  )
}

export default function App() {
  return (
    <AuthProvider>
      <AppRoutes />
    </AuthProvider>
  )
}
