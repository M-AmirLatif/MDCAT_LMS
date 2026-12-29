import { API_BASE_URL } from './api'
import { getAuthToken } from './authStorage'

const VISITOR_KEY = 'ace_visitor_id'
const SESSION_KEY = 'ace_session_id'

const generateId = () => {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID()
  }
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`
}

export const getVisitorId = () => {
  try {
    let id = localStorage.getItem(VISITOR_KEY)
    if (!id) {
      id = generateId()
      localStorage.setItem(VISITOR_KEY, id)
    }
    return id
  } catch {
    return 'anon'
  }
}

export const getSessionId = () => {
  try {
    let id = sessionStorage.getItem(SESSION_KEY)
    if (!id) {
      id = generateId()
      sessionStorage.setItem(SESSION_KEY, id)
    }
    return id
  } catch {
    return 'sess'
  }
}

export const sendActivityEvent = (payload, useKeepalive = false) => {
  try {
    if (typeof window === 'undefined') return
    if (typeof navigator !== 'undefined' && navigator.onLine === false) return

    const token = getAuthToken()
    const body = JSON.stringify({
      visitorId: getVisitorId(),
      sessionId: getSessionId(),
      pageTitle: typeof document !== 'undefined' ? document.title : '',
      ...payload,
    })

    const headers = { 'Content-Type': 'application/json' }
    if (token) headers.Authorization = `Bearer ${token}`

    fetch(`${API_BASE_URL}/activity/track`, {
      method: 'POST',
      headers,
      body,
      keepalive: Boolean(useKeepalive),
      credentials: 'omit',
    }).catch(() => {})
  } catch {
    // Telemetry must never disrupt UI
  }
}
