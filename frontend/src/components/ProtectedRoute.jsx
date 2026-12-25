import { Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

export default function ProtectedRoute({ children, roles }) {
  const { loading, token, user } = useAuth()
  const location = useLocation()

  if (loading) {
    return (
      <div className="route-loading" role="status" aria-live="polite">
        Loading secure workspace...
      </div>
    )
  }

  if (!token || !user) {
    const nextUrl = `${location.pathname}${location.search}${location.hash}`
    const loginTarget =
      nextUrl && nextUrl !== '/' && nextUrl !== '/login' && nextUrl !== '/register'
        ? `/login?next=${encodeURIComponent(nextUrl)}`
        : '/login'
    return <Navigate to={loginTarget} replace />
  }

  if (Array.isArray(roles) && roles.length > 0) {
    const allowed = roles.includes(user.role)
    if (!allowed) {
      return <Navigate to="/dashboard" replace />
    }
  }

  return children
}
