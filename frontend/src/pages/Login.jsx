import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import toast from 'react-hot-toast'
import API, { AUTH_REQUEST_TIMEOUT_MS, getUserFriendlyErrorMessage } from '../services/api'
import { useAuth } from '../context/AuthContext'
import { getDefaultRouteForRole, getRoleLabel } from '../lib/platform'
import { useGoogleSignIn } from '../hooks/useGoogleSignIn'
import {
  clearRememberedCredentials,
  getRememberedCredentials,
  setRememberedCredentials,
} from '../services/authStorage'
import ThemeToggle from '../components/ThemeToggle'
import './Auth.css'
import '../styles/public-auth.css'

const loginRoles = [
  { key: 'student', label: 'Student', hint: 'Practice MCQs' },
  { key: 'teacher', label: 'Teacher', hint: 'Manage MCQs' },
  { key: 'admin', label: 'Admin', hint: 'Operations' },
]

function MailIcon() {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" fill="none" aria-hidden="true">
      <path
        d="M4 7h16v10H4V7Zm0 0 8 6 8-6"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinejoin="round"
        strokeLinecap="round"
      />
    </svg>
  )
}

function LockIcon() {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" fill="none" aria-hidden="true">
      <path
        d="M7 10V8a5 5 0 1 1 10 0v2"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <rect x="5" y="10" width="14" height="10" rx="3" stroke="currentColor" strokeWidth="2" />
      <circle cx="12" cy="15" r="1.4" fill="currentColor" />
    </svg>
  )
}

function EyeIcon({ open }) {
  if (open) {
    return (
      <svg viewBox="0 0 24 24" width="18" height="18" fill="none" aria-hidden="true">
        <path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6-10-6-10-6Z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        <circle cx="12" cy="12" r="3" stroke="currentColor" strokeWidth="2" />
      </svg>
    )
  }
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" aria-hidden="true">
      <path d="M17.94 17.94A10.94 10.94 0 0 1 12 19c-6.5 0-10-7-10-7a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c6.5 0 10 8 10 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M2 2l20 20" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </svg>
  )
}

function AceBrandLogo() {
  return (
    <svg viewBox="0 0 40 40" width="34" height="34" fill="none" aria-hidden="true">
      <path d="M20 4 6 10.5 20 17l14-6.5L20 4Z" fill="#18d6a3" />
      <path d="M11 13.5v5.5c0 2.6 4 4.8 9 4.8s9-2.2 9-4.8v-5.5" stroke="#38bdf8" strokeWidth="2.2" strokeLinecap="round" />
      <path d="M10 34 20 14l10 20h-4.5l-5.5-11.5L14.5 34H10Z" fill="url(#aceLogoGradLogin)" />
      <defs>
        <linearGradient id="aceLogoGradLogin" x1="10" y1="14" x2="30" y2="34" gradientUnits="userSpaceOnUse">
          <stop stopColor="#18d6a3" />
          <stop offset="1" stopColor="#2563eb" />
        </linearGradient>
      </defs>
    </svg>
  )
}

function GoogleIcon() {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
      <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z" fill="#4285F4" />
      <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" />
      <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05" />
      <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335" />
    </svg>
  )
}

export default function Login() {
  const rememberedCredentials = getRememberedCredentials()
  const [searchParams] = useSearchParams()
  const requestedRole = searchParams.get('role') || 'student'
  const nextPath = searchParams.get('next')
  const [formData, setFormData] = useState({
    email: '',
    password: '',
  })
  const [remember, setRemember] = useState(rememberedCredentials.remember)
  const [loading, setLoading] = useState(false)
  const [loginStatus, setLoginStatus] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const emailInputRef = useRef(null)
  const passwordInputRef = useRef(null)
  const navigate = useNavigate()
  const { login } = useAuth()
  const googleSignIn = useGoogleSignIn({ remember, nextPath, mode: 'signin', expectedRole: requestedRole })

  // Progressive feedback: if login takes > 4s, show a status message so students
  // know the app isn't frozen (common on Hostinger cold-starts).
  useEffect(() => {
    if (!loading) {
      setLoginStatus('')
      return
    }
    const timer = window.setTimeout(() => {
      setLoginStatus('Still connecting, servers may be waking up…')
    }, 4000)
    return () => window.clearTimeout(timer)
  }, [loading])

  const [inputsLocked, setInputsLocked] = useState(true)
  const unlockInputs = () => {
    if (inputsLocked) setInputsLocked(false)
    emailInputRef.current?.removeAttribute('readonly')
    passwordInputRef.current?.removeAttribute('readonly')
  }

  // Show toast if user was forcibly logged out from another device
  useMemo(() => {
    if (sessionStorage.getItem('session_superseded')) {
      sessionStorage.removeItem('session_superseded')
      setTimeout(() => {
        toast('Your account was signed in on another device. Please log in again.', {
          icon: '🔒',
          duration: 6000,
          style: { background: '#1a1640', color: '#f0eeff', border: '1px solid rgba(139, 111, 255, 0.3)' },
        })
      }, 300)
    }
  }, [])

  const accentClass = useMemo(() => {
    if (requestedRole === 'teacher') return 'auth-shell--teal'
    if (requestedRole === 'admin') return 'auth-shell--amber'
    return ''
  }, [requestedRole])

  const roleLabel = getRoleLabel(requestedRole)
  const emailValid = /\S+@\S+\.\S+/.test(formData.email)
  const passwordValid = formData.password.trim().length > 0

  const switchRole = (role) => {
    const params = new URLSearchParams(searchParams)
    if (role === 'student') params.delete('role')
    else params.set('role', role)
    const query = params.toString()
    navigate(`/login${query ? `?${query}` : ''}`, { replace: true })
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    setLoading(true)

    try {
      const response = await API.post('/auth/login', formData, {
        timeout: AUTH_REQUEST_TIMEOUT_MS,
      })
      const user = response.data.user

      if (user?.role !== requestedRole) {
        toast.error(`This account is a ${getRoleLabel(user?.role)} account, not ${roleLabel}.`)
        setLoading(false)
        return
      }

      if (user?.needsPasswordSetup) {
        if (remember && formData.email) setRememberedCredentials({ email: formData.email, remember })
        else clearRememberedCredentials()
        login(response.data.token, user, remember)
        navigate('/set-password', { replace: true })
        return
      }

      if (remember && formData.email) setRememberedCredentials({ email: formData.email, remember })
      else clearRememberedCredentials()

      if ((user?.role || requestedRole) === 'student') {
        sessionStorage.setItem('pending_social_popup_after_login', '1')
      }
      login(response.data.token, user, remember)
      navigate(nextPath || getDefaultRouteForRole(user?.role || requestedRole))
    } catch (error) {
      const status = error.response?.status
      const message = error.response?.data?.error

      if (status === 403 && message?.includes('Google sign-in')) {
        toast.error(message)
      } else {
        toast.error(getUserFriendlyErrorMessage(error, 'Unable to sign you in right now. Please try again.'))
      }
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className={`ace-auth-page ${accentClass}`}>
      <div className="ace-auth-bg" aria-hidden="true" />
      <header className="ace-auth-topbar">
        <Link to="/" className="ace-auth-logo">
          <AceBrandLogo />
          <span className="ace-auth-logo-text">AceMDCAT</span>
        </Link>
        <ThemeToggle variant="auth-label" />
      </header>

      <main className="ace-auth-main">
        <section className="ace-auth-hero">
          <div className="ace-auth-badge">
            <span aria-hidden="true">⚡</span> Pakistan&apos;s #1 MDCAT Prep Platform
          </div>
          <h1 className="ace-auth-headline">
            Your MDCAT
            <br />
            Success <span>Partner</span>
          </h1>
          <p className="ace-auth-lead">
            Prepare smart. Practice more.
            <br />
            Achieve your dream.
          </p>

          <div className="ace-auth-hero-stage">
            <ul className="ace-auth-feature-list">
              <li>
                <span className="ace-auth-feat-icon ace-auth-feat-icon--teal" aria-hidden="true">📘</span>
                <span>Expert Content</span>
              </li>
              <li>
                <span className="ace-auth-feat-icon ace-auth-feat-icon--blue" aria-hidden="true">📝</span>
                <span>Real MCQs</span>
              </li>
              <li>
                <span className="ace-auth-feat-icon ace-auth-feat-icon--purple" aria-hidden="true">📊</span>
                <span>Detailed Analytics</span>
              </li>
              <li>
                <span className="ace-auth-feat-icon ace-auth-feat-icon--cyan" aria-hidden="true">📈</span>
                <span>Track Progress</span>
              </li>
            </ul>

            <div className="ace-auth-visual" aria-hidden="true">
              <img
                src="/ace-auth-login-dark.webp"
                alt=""
                decoding="async"
                className="ace-auth-visual-img ace-auth-visual-img--dark"
              />
              <img
                src="/ace-auth-login-light.webp"
                alt=""
                decoding="async"
                className="ace-auth-visual-img ace-auth-visual-img--light"
              />
            </div>
          </div>

          <Link
            to={nextPath ? `/register?next=${encodeURIComponent(nextPath)}` : '/register'}
            className="ace-auth-bottom-cta"
          >
            <span className="ace-auth-bottom-cta-icon" aria-hidden="true">
              <svg viewBox="0 0 24 24" width="18" height="18" fill="none">
                <circle cx="9" cy="8" r="3" stroke="#18d6a3" strokeWidth="2" />
                <path d="M3.5 19c0-2.8 2.4-4.8 5.5-4.8s5.5 2 5.5 4.8" stroke="#18d6a3" strokeWidth="2" strokeLinecap="round" />
                <circle cx="16.5" cy="9" r="2.4" stroke="#38bdf8" strokeWidth="1.8" />
                <path d="M16 14.5c2.4.2 4.5 1.8 4.5 4.2" stroke="#38bdf8" strokeWidth="1.8" strokeLinecap="round" />
              </svg>
            </span>
            <span className="ace-auth-bottom-cta-text">
              Join Thousands of Students
              <small>on AceMDCAT</small>
            </span>
            <span className="ace-auth-bottom-cta-arrow" aria-hidden="true">→</span>
          </Link>
        </section>

        <section className="ace-auth-card-col">
          <div className="ace-auth-card">
            <h2 className="ace-auth-card-title">Welcome Back!</h2>
            <p className="ace-auth-card-sub">Sign in to continue your journey</p>

            <div className="ace-auth-seg-tabs" role="tablist" aria-label="Choose login role">
              {loginRoles.map((role) => (
                <button
                  key={role.key}
                  type="button"
                  role="tab"
                  aria-selected={requestedRole === role.key}
                  className={`ace-auth-seg-tab ${requestedRole === role.key ? 'is-active' : ''}`}
                  onClick={() => switchRole(role.key)}
                >
                  {role.label}
                </button>
              ))}
            </div>

            <form
              className="ace-auth-form"
              onSubmit={handleSubmit}
              autoComplete="on"
              onMouseEnter={unlockInputs}
              onTouchStart={unlockInputs}
            >
              <div className={`ace-auth-input-box ${emailValid ? 'is-valid' : ''}`}>
                <span className="ace-auth-input-icon" aria-hidden="true">
                  <MailIcon />
                </span>
                <input
                  ref={emailInputRef}
                  id="email"
                  name="email"
                  type="email"
                  aria-label="Email Address"
                  value={formData.email}
                  readOnly={inputsLocked}
                  onPointerDown={unlockInputs}
                  onFocus={unlockInputs}
                  onChange={(event) =>
                    setFormData((current) => ({ ...current, email: event.target.value }))
                  }
                  placeholder="Email Address"
                  autoComplete="username"
                  required
                />
              </div>

              <div className={`ace-auth-input-box ${passwordValid ? 'is-valid' : ''}`}>
                <span className="ace-auth-input-icon" aria-hidden="true">
                  <LockIcon />
                </span>
                <input
                  ref={passwordInputRef}
                  id="password"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  aria-label="Password"
                  value={formData.password}
                  readOnly={inputsLocked}
                  onPointerDown={unlockInputs}
                  onFocus={unlockInputs}
                  onChange={(event) =>
                    setFormData((current) => ({ ...current, password: event.target.value }))
                  }
                  placeholder="Password"
                  autoComplete="current-password"
                  required
                />
                <button
                  className="ace-auth-eye-btn"
                  type="button"
                  onClick={() => setShowPassword((current) => !current)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  title={showPassword ? 'Hide password' : 'Show password'}
                >
                  <EyeIcon open={showPassword} />
                </button>
              </div>

              <div className="ace-auth-options-row">
                <label className="ace-auth-check">
                  <input
                    type="checkbox"
                    checked={remember}
                    onChange={(event) => setRemember(event.target.checked)}
                  />
                  <span>Remember this device</span>
                </label>
                <Link className="ace-auth-forgot" to="/forgot-password">
                  Forgot password?
                </Link>
              </div>

              <button className="ace-auth-submit-btn" type="submit" disabled={loading}>
                {loading ? 'Signing in...' : 'Sign In →'}
              </button>

              {loginStatus ? (
                <p className="ace-auth-status-msg">{loginStatus}</p>
              ) : null}

              <div className="auth-google-block">
                <div className="ace-auth-divider">or continue with</div>
                {googleSignIn.configured ? (
                  <>
                    <div ref={googleSignIn.buttonRef} className="auth-google-rendered-button" />
                    {googleSignIn.loading ? (
                      <span className="auth-google-loading">Preparing Google sign-in...</span>
                    ) : null}
                    {googleSignIn.error ? (
                      <button
                        className="auth-secondary auth-google-retry"
                        type="button"
                        onClick={googleSignIn.retry}
                        disabled={googleSignIn.loading}
                      >
                        Retry Google sign-in
                      </button>
                    ) : null}
                  </>
                ) : (
                  <button className="auth-google-custom-btn auth-google-custom-btn--disabled" type="button" disabled>
                    <GoogleIcon />
                    <span>Continue with Google</span>
                  </button>
                )}
              </div>

              <p className="ace-auth-card-footer">
                Don&apos;t have an account?{' '}
                <Link to={nextPath ? `/register?next=${encodeURIComponent(nextPath)}` : '/register'}>
                  Register now
                </Link>
              </p>
            </form>
          </div>
        </section>
      </main>
    </div>
  )
}
