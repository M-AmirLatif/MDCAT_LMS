import {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
} from 'react'
import API from '../services/api'
import {
  clearAuth,
  getAuthToken,
  getAuthUser,
  setAuth,
  setStoredUser,
} from '../services/authStorage'
import { clearApiCache } from '../services/queryClient'
import { prefetchAppData, resetPrefetchState } from '../services/prefetchAppData'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => getAuthUser())
  const [token, setToken] = useState(() => getAuthToken())
  // Show loading only when we have a token but no cached user (edge case)
  const [loading, setLoading] = useState(
    () => !!getAuthToken() && !getAuthUser(),
  )

  useEffect(() => {
    let alive = true
    const verifyAuth = async () => {
      if (!token) {
        setLoading(false)
        return
      }
      try {
        prefetchAppData(user)
        const res = await API.get('/auth/profile')
        if (!alive) return
        setUser(res.data.user)
        setStoredUser(res.data.user)
      } catch (error) {
        if (!alive) return

        // Only sign out when the server actually rejected the credentials.
        // A bare catch here used to log the user out on ANY failure, including a
        // momentary network blip or a cold-start 503 — so a successful login was
        // immediately undone and the user was bounced back to /login. That was a
        // large part of the "login works sometimes" behaviour.
        const status = error?.response?.status
        if (status === 401 || status === 403) {
          logout()
        } else {
          // Transient/offline failure: keep the cached session and let the user
          // continue. The next authenticated request will re-validate.
          console.warn(
            'Could not verify session (keeping cached session):',
            error?.message || status,
          )
        }
      } finally {
        if (alive) setLoading(false)
      }
    }
    verifyAuth()

    let lastSyncAt = Date.now()
    const syncOnFocus = async () => {
      if (!alive || !token) return
      if (Date.now() - lastSyncAt < 30000) return
      lastSyncAt = Date.now()
      try {
        const res = await API.get('/auth/profile', { skipQueryCache: true })
        if (!alive || !res.data?.user) return
        setUser(res.data.user)
        setStoredUser(res.data.user)
      } catch {
        // Ignore transient focus sync errors
      }
    }

    window.addEventListener('focus', syncOnFocus)
    return () => {
      alive = false
      window.removeEventListener('focus', syncOnFocus)
    }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const login = useCallback((tokenValue, userData, remember = true) => {
    clearApiCache()
    setAuth({ token: tokenValue, user: userData, remember })
    setToken(tokenValue)
    setUser(userData)
    prefetchAppData(userData, { force: true })
  }, [])

  const logout = useCallback(() => {
    clearApiCache()
    resetPrefetchState()
    clearAuth()
    setToken(null)
    setUser(null)
  }, [])

  const updateUser = useCallback((updatedUser) => {
    setUser(updatedUser)
    setStoredUser(updatedUser)
  }, [])

  const isAuthenticated = !!token && !!user
  const needsPasswordSetup =
    isAuthenticated && user?.needsPasswordSetup === true
  const isTeacher =
    user?.role === 'teacher' ||
    user?.role === 'admin'
  const isAdmin = user?.role === 'admin'

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        loading,
        isAuthenticated,
        needsPasswordSetup,
        isTeacher,
        isAdmin,
        login,
        logout,
        updateUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return context
}

export default AuthContext
