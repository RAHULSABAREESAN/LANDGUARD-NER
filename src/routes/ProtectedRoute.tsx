import { Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '../contexts/useAuth'
import type { UserRole } from '../types/auth'

export function ProtectedRoute({ children, role }: { children: React.ReactNode; role?: UserRole }) {
  const { user, loading } = useAuth()
  const location = useLocation()

  if (loading) {
    return <div className="flex min-h-screen items-center justify-center text-sm font-medium text-slate-600">Loading...</div>
  }

  if (!user) {
    return <Navigate to={`/login${role ? `/${role}` : ''}`} replace state={{ from: location.pathname }} />
  }

  if (role && user.role && user.role !== role) {
    return <Navigate to={user.role === 'driver' ? '/driver/dashboard' : user.role === 'owner' ? '/owner/dashboard' : '/government/dashboard'} replace />
  }

  if (role === 'driver' && user.approval_status && user.approval_status !== 'approved') {
    return <Navigate to="/driver/pending" replace />
  }

  return <>{children}</>
}
