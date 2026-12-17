import { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import toast from 'react-hot-toast'
import { useGoogleSignIn } from '../hooks/useGoogleSignIn'
import { useAuth } from '../context/AuthContext'
import API, { getUserFriendlyErrorMessage } from '../services/api'
import ThemeToggle from '../components/ThemeToggle'
import './Auth.css'
import '../styles/public-auth.css'

const roles = [
  { key: 'student', label: 'Student', hint: 'Practice MCQs' },
  { key: 'teacher', label: 'Teacher', hint: 'Manage subjects' },
]

const subjects = ['Biology', 'Chemistry', 'Physics', 'English']

function UserIcon() {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" aria-hidden="true">
      <circle cx="12" cy="8" r="4" stroke="currentColor" strokeWidth="2" />
      <path d="M5 20c0-3.5 3.1-6 7-6s7 2.5 7 6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </svg>
  )
}

function MailIcon() {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" aria-hidden="true">
      <path d="M4 7h16v10H4V7Zm0 0 8 6 8-6" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
    </svg>
  )
}

function LockIcon() {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" aria-hidden="true">
      <path d="M7 10V8a5 5 0 1 1 10 0v2" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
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
      <path d="M10 34 20 14l10 20h-4.5l-5.5-11.5L14.5 34H10Z" fill="url(#aceLogoGradReg)" />
      <defs>
        <linearGradient id="aceLogoGradReg" x1="10" y1="14" x2="30" y2="34" gradientUnits="userSpaceOnUse">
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

export default function Register() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const nextPath = searchParams.get('next')
  const { login } = useAuth()
  const googleSignIn = useGoogleSignIn({ remember: true, nextPath, mode: 'signup' })
  const [role, setRole] = useState('student')
  const [form, setForm] = useState({
    firstName: '',
    lastName: '',
    email: '',
    password: '',
    assignedSubjects: [],
  })
  const [submitting, setSubmitting] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const [pendingMessage, setPendingMessage] = useState('')

  const setField = (field, value) => {
    setForm((current) => ({ ...current, [field]: value }))
  }

  const toggleTeacherSubject = (subject) => {
    setForm((current) => {
      const currentSubjects = current.assignedSubjects || []
      const nextSubjects = currentSubjects.includes(subject)
        ? currentSubjects.filter((item) => item !== subject)
        : [...currentSubjects, subject]
      return { ...current, assignedSubjects: nextSubjects }
    })
  }

  const submit = async (event) => {
    event.preventDefault()
    setPendingMessage('')
    if (role === 'teacher' && !form.assignedSubjects.length) {
      toast.error('Select at least one subject for teacher access.')
      return
    }
    setSubmitting(true)
    try {
      const res = await API.post('/auth/register', {
        ...form,
        role,
        assignedSubjects: role === 'teacher' ? form.assignedSubjects : undefined,
      })

      if (role === 'teacher') {
        setPendingMessage(res.data.message || 'Your teacher account is pending admin approval.')
        toast.success('Teacher request submitted.')
        return
      }

      if (res.data.token && res.data.user) {
        if (res.data.user?.role === 'student') {
          sessionStorage.setItem('pending_social_popup_after_login', '1')
        }
        login(res.data.token, res.data.user, true)
        navigate(nextPath || '/dashboard', { replace: true })
      } else {
        toast.success('Account created. Please log in.')
        navigate(nextPath ? `/login?next=${encodeURIComponent(nextPath)}` : '/login', { replace: true })
      }
    } catch (error) {
      toast.error(getUserFriendlyErrorMessage(error, 'Registration failed.'))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="ace-auth-page ace-auth-page--register">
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
            <span aria-hidden="true">🚀</span> Start Your Journey Today
          </div>
          <h1 className="ace-auth-headline">
            Create Your
            <br />
            <span>AceMDCAT</span> Account
          </h1>
          <p className="ace-auth-lead">
            Join thousands of students preparing
            <br />
            for MDCAT with confidence.
          </p>

          <div className="ace-auth-hero-stage">
            <ul className="ace-auth-check-list">
              <li>
                <span className="ace-auth-check-badge" aria-hidden="true">✓</span>
                <span>Access premium MCQs</span>
              </li>
              <li>
                <span className="ace-auth-check-badge" aria-hidden="true">✓</span>
                <span>Track your performance</span>
              </li>
              <li>
                <span className="ace-auth-check-badge" aria-hidden="true">✓</span>
                <span>Get personalized insights</span>
              </li>
            </ul>

            <div className="ace-auth-visual ace-auth-visual--register" aria-hidden="true">
              <img
                src="/ace-auth-register-dark.webp"
                alt=""
                decoding="async"
                className="ace-auth-visual-img ace-auth-visual-img--dark"
              />
              <img
                src="/ace-auth-register-light.webp"
                alt=""
                decoding="async"
                className="ace-auth-visual-img ace-auth-visual-img--light"
              />
            </div>
          </div>
        </section>

        <section className="ace-auth-card-col">
          <div className="ace-auth-card">
            <h2 className="ace-auth-card-title">Create Account</h2>
            <p className="ace-auth-card-sub">Choose your role to get started</p>

            <div className="ace-auth-seg-tabs ace-auth-seg-tabs--two" role="tablist" aria-label="Choose registration role">
              {roles.map((item) => (
                <button
                  key={item.key}
                  type="button"
                  role="tab"
                  aria-selected={role === item.key}
                  className={`ace-auth-seg-tab ${role === item.key ? 'is-active' : ''}`}
                  onClick={() => setRole(item.key)}
                >
                  {item.label}
                </button>
              ))}
            </div>

            {pendingMessage ? (
              <div className="ace-auth-form">
                <div className="auth-success-message">{pendingMessage}</div>
                <Link className="ace-auth-submit-btn" to="/login">
                  Go to login →
                </Link>
              </div>
            ) : (
              <form className="ace-auth-form" onSubmit={submit} autoComplete="off">
                <div className="ace-auth-name-row">
                  <div className="ace-auth-input-box">
                    <span className="ace-auth-input-icon" aria-hidden="true">
                      <UserIcon />
                    </span>
                    <input
                      aria-label="First Name"
                      value={form.firstName}
                      onChange={(event) => setField('firstName', event.target.value)}
                      placeholder="First Name"
                      autoComplete="given-name"
                      required
                    />
                  </div>
                  <div className="ace-auth-input-box">
                    <span className="ace-auth-input-icon" aria-hidden="true">
                      <UserIcon />
                    </span>
                    <input
                      aria-label="Last Name"
                      value={form.lastName}
                      onChange={(event) => setField('lastName', event.target.value)}
                      placeholder="Last Name"
                      autoComplete="family-name"
                    />
                  </div>
                </div>

                <div className="ace-auth-input-box">
                  <span className="ace-auth-input-icon" aria-hidden="true">
                    <MailIcon />
                  </span>
                  <input
                    type="email"
                    aria-label="Email Address"
                    value={form.email}
                    onChange={(event) => setField('email', event.target.value)}
                    placeholder="Email Address"
                    autoComplete="off"
                    required
                  />
                </div>

                <div className="ace-auth-input-box">
                  <span className="ace-auth-input-icon" aria-hidden="true">
                    <LockIcon />
                  </span>
                  <input
                    type={showPassword ? 'text' : 'password'}
                    aria-label="Password"
                    value={form.password}
                    onChange={(event) => setField('password', event.target.value)}
                    placeholder="Password"
                    autoComplete="new-password"
                    minLength={6}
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

                {role === 'teacher' ? (
                  <div className="ace-auth-subjects-box">
                    <span>Assigned subjects</span>
                    <div className="auth-subject-checkgrid">
                      {subjects.map((subject) => {
                        const checked = form.assignedSubjects.includes(subject)
                        return (
                          <button
                            key={subject}
                            className={`auth-subject-chip ${checked ? 'auth-subject-chip--active' : ''}`}
                            type="button"
                            onClick={() => toggleTeacherSubject(subject)}
                            aria-pressed={checked}
                          >
                            {subject}
                          </button>
                        )
                      })}
                    </div>
                  </div>
                ) : null}

                <button className="ace-auth-submit-btn" type="submit" disabled={submitting}>
                  {submitting
                    ? 'Creating...'
                    : role === 'teacher'
                      ? 'Request Teacher Access →'
                      : 'Register Account →'}
                </button>
              </form>
            )}

            <div className="auth-google-block auth-google-block--register" hidden={role !== 'student' || Boolean(pendingMessage)}>
              <div className="ace-auth-divider">or sign up with</div>
              {googleSignIn.configured ? (
                <>
                  <button
                    className="auth-google-custom-btn"
                    type="button"
                    onClick={googleSignIn.signIn}
                    disabled={googleSignIn.loading}
                  >
                    <GoogleIcon />
                    <span>{googleSignIn.loading ? 'Connecting to Google...' : 'Sign up with Google'}</span>
                  </button>
                  {googleSignIn.error ? <span className="auth-google-error-text">{googleSignIn.error}</span> : null}
                </>
              ) : (
                <button className="auth-google-custom-btn auth-google-custom-btn--disabled" type="button" disabled>
                  <GoogleIcon />
                  <span>Continue with Google</span>
                </button>
              )}
            </div>

            <p className="ace-auth-card-footer">
              Already have an account?{' '}
              <Link to={nextPath ? `/login?next=${encodeURIComponent(nextPath)}` : '/login'}>
                Login here
              </Link>
            </p>
          </div>
        </section>
      </main>
    </div>
  )
}

