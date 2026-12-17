import { useCallback, useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import toast from 'react-hot-toast'
import API, { AUTH_REQUEST_TIMEOUT_MS, getUserFriendlyErrorMessage } from '../services/api'
import { useAuth } from '../context/AuthContext'
import { getDefaultRouteForRole, getRoleLabel } from '../lib/platform'

const GOOGLE_CLIENT_ID =
  (typeof import.meta !== 'undefined'
    ? import.meta.env?.VITE_GOOGLE_CLIENT_ID
    : '') || ''

let scriptLoadPromise = null

function loadGoogleScript() {
  if (scriptLoadPromise) return scriptLoadPromise
  if (window.google?.accounts?.id) {
    scriptLoadPromise = Promise.resolve()
    return scriptLoadPromise
  }

  scriptLoadPromise = new Promise((resolve, reject) => {
    const existing = document.querySelector('script[src*="accounts.google.com/gsi/client"]')
    if (existing) {
      if (window.google?.accounts?.id) {
        resolve()
        return
      }
      existing.addEventListener('load', resolve, { once: true })
      existing.addEventListener('error', () => reject(new Error('Failed to load Google sign-in script')), { once: true })
      return
    }

    const script = document.createElement('script')
    script.src = 'https://accounts.google.com/gsi/client'
    script.async = true
    script.defer = true
    script.onload = resolve
    script.onerror = () => {
      scriptLoadPromise = null
      reject(new Error('Failed to load Google sign-in script'))
    }
    document.head.appendChild(script)
  })

  return scriptLoadPromise
}

export function useGoogleSignIn({
  remember = true,
  nextPath = null,
  mode = 'signin',
  expectedRole = null,
} = {}) {
  const { login } = useAuth()
  const navigate = useNavigate()
  const [ready, setReady] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const containerRef = useRef(null)
  const initializedRef = useRef(false)
  const lastWidthRef = useRef(0)

  const configured = !!GOOGLE_CLIENT_ID

  const renderGoogleButton = useCallback(() => {
    if (!initializedRef.current || !window.google?.accounts?.id) return
    if (!containerRef.current) return

    const measuredWidth = Math.floor(containerRef.current.getBoundingClientRect().width || 0)
    const width = Math.min(Math.max(measuredWidth ? measuredWidth - 24 : 260, 200), 300)
    lastWidthRef.current = width

    containerRef.current.replaceChildren()
    window.google.accounts.id.renderButton(containerRef.current, {
      type: 'standard',
      theme: 'outline',
      size: 'large',
      text: mode === 'signup' ? 'signup_with' : 'continue_with',
      shape: 'rectangular',
      width,
    })
  }, [mode])

  const handleCredentialResponse = useCallback(
    async (response) => {
      if (!response?.credential && !response?.access_token) {
        toast.error('Google sign-in could not be completed. Please try again.')
        return
      }

      setLoading(true)
      try {
        const res = await API.post('/auth/google', {
          ...(response?.credential ? { credential: response.credential } : {}),
          ...(response?.access_token ? { accessToken: response.access_token } : {}),
          mode,
        }, {
          timeout: AUTH_REQUEST_TIMEOUT_MS,
        })
        const { token, user } = res.data

        // Role gate. `expectedRole` comes from the ?role= query param and
        // defaults to 'student', so an admin/teacher signing in from the plain
        // /login URL used to fail this check, hit the bare `return` below, and
        // stay on the login page with no navigation — the token was discarded
        // silently. Sign the user in and send them to their own dashboard
        // instead of dead-ending; only warn on a genuine mismatch.
        if (mode === 'signin' && expectedRole && user?.role !== expectedRole) {
          toast(
            `Signing you in as ${getRoleLabel(user?.role)}.`,
            { icon: 'i' },
          )
          if (user?.role === 'student') {
            sessionStorage.setItem('pending_social_popup_after_login', '1')
          }
          login(token, user, remember)
          navigate(getDefaultRouteForRole(user?.role), { replace: true })
          return
        }

        if (user?.role === 'student') {
          sessionStorage.setItem('pending_social_popup_after_login', '1')
        }
        if (mode === 'signup') {
          if (user.needsPasswordSetup) {
            login(token, user, remember)
            toast.success(`Welcome, ${user.firstName}! Please set a password to finish setup.`)
            navigate('/set-password', { replace: true })
          } else {
            toast('You already have an account. Logging you in instead.', {
              icon: 'i',
            })
            login(token, user, remember)
            navigate(nextPath || getDefaultRouteForRole(user.role), { replace: true })
          }
        } else if (user.needsPasswordSetup) {
          login(token, user, remember)
          toast('Please complete your account setup by setting a password.')
          navigate('/set-password', { replace: true })
        } else {
          login(token, user, remember)
          navigate(nextPath || getDefaultRouteForRole(user.role), { replace: true })
        }
      } catch (requestError) {
        const status = requestError.response?.status
        if (mode === 'signin' && status === 404) {
          toast.error('No account was found for this Google account. Please sign up first.')
          navigate('/register', { replace: true })
        } else {
          toast.error(getUserFriendlyErrorMessage(requestError, 'Google sign-in is unavailable right now. Please try again.'))
        }
      } finally {
        setLoading(false)
      }
    },
    [expectedRole, login, mode, navigate, nextPath, remember],
  )

  const initializeGoogle = useCallback(async () => {
    if (!configured) return

    setLoading(true)
    setError('')

    try {
      await loadGoogleScript()
      if (!window.google?.accounts?.id) {
        throw new Error('Google sign-in is unavailable right now.')
      }

      window.google.accounts.id.initialize({
        client_id: GOOGLE_CLIENT_ID,
        callback: handleCredentialResponse,
        auto_select: false,
        cancel_on_tap_outside: true,
        // Chrome/Edge are phasing out third-party cookies, which the legacy One
        // Tap flow depends on. Without opting into FedCM the account chooser can
        // still appear and then never deliver a credential to the callback —
        // the user picks an account and nothing happens at all.
        use_fedcm_for_prompt: true,
      })

      initializedRef.current = true
      setReady(true)
      requestAnimationFrame(() => renderGoogleButton())
    } catch (renderError) {
      console.error('Google Sign-In init error:', renderError)
      setReady(false)
      setError('Google sign-in is temporarily unavailable. Please retry.')
    } finally {
      setLoading(false)
    }
  }, [configured, handleCredentialResponse, renderGoogleButton])

  const buttonRef = useCallback((node) => {
    containerRef.current = node
  }, [])

  const retry = useCallback(() => {
    initializedRef.current = false
    setReady(false)
    setError('')
    initializeGoogle()
  }, [initializeGoogle])

  const signIn = useCallback(async () => {
    if (!configured) return

    setError('')
    setLoading(true)
    try {
      await loadGoogleScript()

      if (window.google?.accounts?.oauth2?.initTokenClient) {
        const tokenClient = window.google.accounts.oauth2.initTokenClient({
          client_id: GOOGLE_CLIENT_ID,
          scope: 'openid email profile',
          callback: (tokenResponse) => {
            if (tokenResponse?.error || !tokenResponse?.access_token) {
              setLoading(false)
              if (tokenResponse?.error !== 'access_denied' && tokenResponse?.error !== 'popup_closed_by_user') {
                toast.error('Google sign-in could not be completed. Please try again.')
              }
              return
            }
            handleCredentialResponse(tokenResponse)
          },
          error_callback: () => {
            setLoading(false)
          },
        })
        tokenClient.requestAccessToken({ prompt: 'select_account' })
        return
      }

      if (!window.google?.accounts?.id) {
        throw new Error('Google sign-in is unavailable right now.')
      }

      window.google.accounts.id.prompt((notification) => {
        if (
          notification?.isNotDisplayed?.() ||
          notification?.isSkippedMoment?.()
        ) {
          setLoading(false)
          setError('Google sign-in is not available in this browser session. Please try again.')
        }
      })
    } catch (signInError) {
      setLoading(false)
      console.error('Google Sign-In prompt error:', signInError)
      setError('Google sign-in is temporarily unavailable. Please retry.')
    }
  }, [configured, handleCredentialResponse])

  useEffect(() => {
    if (!configured || !ready) return
    renderGoogleButton()

    const el = containerRef.current
    if (!el || typeof ResizeObserver === 'undefined') return undefined
    const observer = new ResizeObserver((entries) => {
      const nextWidth = Math.floor(entries[0]?.contentRect?.width || 0)
      if (!nextWidth) return
      const clamped = Math.min(Math.max(nextWidth - 24, 200), 300)
      if (Math.abs(clamped - lastWidthRef.current) > 40) {
        renderGoogleButton()
      }
    })
    observer.observe(el)
    return () => observer.disconnect()
  }, [configured, ready, renderGoogleButton])

  useEffect(() => {
    if (!configured) return
    initializeGoogle()
  }, [configured, initializeGoogle])

  return { buttonRef, ready, loading, configured, error, retry, signIn }
}
