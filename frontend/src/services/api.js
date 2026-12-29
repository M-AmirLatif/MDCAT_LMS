import axios from 'axios'
import { clearAuth, getAuthToken } from './authStorage'
import { queryClient } from './queryClient'

const FALLBACK_API_BASE_URL = 'https://api.acemdcat.com/api'
const configuredApiBaseUrl = (import.meta.env.VITE_API_BASE_URL || '').trim()
export const API_BASE_URL = configuredApiBaseUrl || FALLBACK_API_BASE_URL
export const AUTH_REQUEST_TIMEOUT_MS = Number(import.meta.env.VITE_AUTH_TIMEOUT_MS || 20000)

export const warmBackend = () => {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) return Promise.resolve(null)
  return networkGet('/health/db', { timeout: 15000 }).catch(() => null)
}

const API = axios.create({
  baseURL: API_BASE_URL,
  timeout: Number(import.meta.env.VITE_API_TIMEOUT_MS || 30000),
})

const networkGet = API.get.bind(API)

const stableSerialize = (value) => {
  if (value === null || value === undefined) return String(value)
  if (Array.isArray(value)) return `[${value.map(stableSerialize).join(',')}]`
  if (typeof value === 'object') {
    return `{${Object.keys(value).sort().map((key) => `${key}:${stableSerialize(value[key])}`).join(',')}}`
  }
  return String(value)
}

const getCacheScope = () => {
  try {
    const rawUser = sessionStorage.getItem('user') || localStorage.getItem('user')
    const user = rawUser ? JSON.parse(rawUser) : null
    return String(user?._id || user?.id || user?.email || 'guest')
  } catch {
    return 'guest'
  }
}

const getStaleTime = (url = '') => {
  // Attempt results are invalidated immediately by every submit mutation. A short
  // window lets the chapter screen warm this request before Start Quiz is clicked.
  if (/latest-attempt/i.test(url)) return 30 * 1000
  if (/notifications|payments|subscriptions|auth\/profile|\/tests\/|\/flashcards\/stats/i.test(url)) return 30 * 1000
  if (/subjects\/summary|\/chapters(?:\?|$)|\/courses(?:\?|$)|public\/stats/i.test(url)) return 5 * 60 * 1000
  return 2 * 60 * 1000
}

const SWR_PREFIX = 'ace_swr_v1:'
const SWR_MAX_AGE_MS = 30 * 60 * 1000
const isSwrEligibleUrl = (url = '') =>
  /public\/stats|subjects\/summary|\/chapters(?:\?|$)|\/courses(?:\?|$)|^\/?blog(?:\/|\?|$)|\/tests\/(?:summary|my|subjects|leaderboard)|\/flashcards\/(?:stats|due)|^\/?notifications(?:\?|$)/i.test(String(url))

export const getCachedApiData = (url, params = {}) => {
  const normalizedUrl = String(url)
  const serializedParams = stableSerialize(params || {})
  const userScope = getCacheScope()
  const queryKey = ['api-get', userScope, normalizedUrl, serializedParams]
  const inMem = queryClient.getQueryData(queryKey)
  if (inMem?.data) return inMem.data
  if (isSwrEligibleUrl(normalizedUrl)) {
    const swr = readSwrCache(`${userScope}:${normalizedUrl}:${serializedParams}`)
    if (swr?.payload?.data) return swr.payload.data
  }
  return null
}

const readSwrCache = (cacheKey) => {
  try {
    const raw = localStorage.getItem(SWR_PREFIX + cacheKey)
    if (!raw) return null
    const parsed = JSON.parse(raw)
    if (!parsed || typeof parsed.ts !== 'number') return null
    if (Date.now() - parsed.ts > SWR_MAX_AGE_MS) {
      localStorage.removeItem(SWR_PREFIX + cacheKey)
      return null
    }
    return parsed
  } catch {
    return null
  }
}

const writeSwrCache = (cacheKey, payload) => {
  try {
    localStorage.setItem(SWR_PREFIX + cacheKey, JSON.stringify({ ts: Date.now(), payload }))
  } catch {
    // Ignore storage quota errors
  }
}

// Central cache for every existing API.get call. This avoids a risky all-at-once
// page rewrite while giving route changes, StrictMode remounts, and refreshes one
// deduplicated, user-scoped source of server data.
API.get = (url, config = {}) => {
  if (config.skipQueryCache) {
    return networkGet(url, config)
  }

  const normalizedUrl = String(url)
  const serializedParams = stableSerialize(config.params || {})
  const userScope = getCacheScope()
  const queryKey = [
    'api-get',
    userScope,
    normalizedUrl,
    serializedParams,
  ]

  const staleTime = getStaleTime(normalizedUrl)
  const swrEligible = isSwrEligibleUrl(normalizedUrl)
  const swrStorageKey = `${userScope}:${normalizedUrl}:${serializedParams}`
  if (swrEligible && !queryClient.getQueryData(queryKey)) {
    const swrEntry = readSwrCache(swrStorageKey)
    if (swrEntry?.payload) {
      queryClient.setQueryData(queryKey, swrEntry.payload, { updatedAt: swrEntry.ts })
    }
  }

  return queryClient.fetchQuery({
    queryKey,
    staleTime,
    queryFn: async () => {
      const response = await networkGet(url, config)
      const result = {
        data: response.data,
        status: response.status,
        statusText: response.statusText,
        headers: response.headers,
      }
      if (swrEligible) {
        writeSwrCache(swrStorageKey, result)
      }
      return result
    },
  })
}

const PUBLIC_ROUTE_PATHS = new Set([
  '/',
  '/login',
  '/register',
  '/verify-email',
  '/forgot-password',
])

const isPublicRequest = (config = {}) => {
  const requestUrl = String(config.url || '')
  return requestUrl.startsWith('/public/') || requestUrl.startsWith('public/')
}

const isPublicPage = () => {
  if (typeof window === 'undefined') return false
  const pathname = window.location.pathname
  if (PUBLIC_ROUTE_PATHS.has(pathname)) return true
  if (pathname.startsWith('/mcqs') && !pathname.endsWith('/result')) return true
  return /^\/(mdcat-|past-papers|flps?|aggregate-calculator|uhs-|kmu-|duhs-|szabmu-|bumhs-|about|contact|privacy-policy|terms|start-free-mdcat-2026|free-mdcat-preparation)/i.test(pathname)
}

export const getUserFriendlyErrorMessage = (error, fallback = 'Something went wrong. Please try again.') => {
  const status = error?.response?.status
  const message = String(error?.response?.data?.error || '').trim()
  const code = String(error?.response?.data?.code || '')

  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return 'You appear to be offline. Check your internet connection and try again.'
  }

  if (error?.code === 'ECONNABORTED') {
    return 'The server took too long to respond. Please try again.'
  }

  if (error?.message === 'Network Error' || error?.code === 'ERR_NETWORK' || !error?.response) {
    return 'The server is temporarily unavailable. Please try again in a moment.'
  }

  if (status === 429) {
    if (error?.response?.data?.code !== 'RATE_LIMITED') {
      return 'Server is busy right now. Please wait a few seconds and try again.'
    }
    const seconds = Number(error?.response?.data?.retryAfterSeconds)
    return Number.isFinite(seconds) && seconds > 0
      ? `Too many attempts. Please wait ${seconds > 60 ? `${Math.ceil(seconds / 60)} minute(s)` : `${seconds} second(s)`} and try again.`
      : 'Too many attempts. Please wait a moment and try again.'
  }

  if (code === 'DB_UNAVAILABLE') {
    return 'The server is still starting up. Please try again in a few seconds.'
  }

  if (status >= 500) {
    return 'A server error occurred: ' + (error?.response?.data?.error || error?.message || 'Unknown');
  }

  if (message) return message
  return fallback
}

// Add token to requests
API.interceptors.request.use((config) => {
  const token = getAuthToken()
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  const method = String(config?.method || 'get').toUpperCase()
  if (['POST', 'PUT', 'DELETE', 'PATCH'].includes(method) && !config.timeout) {
    config.timeout = 45000
  }
  return config
})

// ==================== RESPONSE INTERCEPTOR ====================
// Transient-failure retry.
//
// The previous implementation required `baseURL !== FALLBACK_API_BASE_URL`. In
// production VITE_API_BASE_URL is set to exactly the fallback URL, so that test
// was always false and NOTHING was ever retried — every momentary backend blip
// surfaced to the user. Sign-in was hit hardest because it is a POST and POSTs
// were excluded outright.
//
// Retries now cover: connection failures, timeouts, and 502/503/504 (including
// the API's own "still starting up" 503). Only safe methods plus the two
// session-minting auth POSTs are replayed, so no domain mutation can double-fire.
const RETRYABLE_STATUS = new Set([502, 503, 504])
const MAX_RETRIES = 3
const AUTH_MAX_RETRIES = 3
const RETRY_BASE_DELAY_MS = 350
const AUTH_RETRY_BASE_DELAY_MS = 1000

const REPLAYABLE_POST_PATHS = [/\/auth\/login\/?$/, /\/auth\/google\/?$/, /\/auth\/resend-otp\/?$/, /\/submit(?:\?.*)?$/]

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

const isTransientFailure = (error) => {
  const status = error?.response?.status
  const method = String(error?.config?.method || 'get').toUpperCase()
  return (
    error?.message === 'Network Error' ||
    error?.code === 'ERR_NETWORK' ||
    error?.code === 'ECONNABORTED' ||
    error?.code === 'ETIMEDOUT' ||
    !error?.response ||
    RETRYABLE_STATUS.has(status) ||
    (status === 429 && (method === 'GET' || error?.response?.data?.code !== 'RATE_LIMITED'))
  )
}

const isReplayable = (config, error) => {
  const method = String(config?.method || 'get').toUpperCase()
  if (['GET', 'HEAD', 'OPTIONS', 'PUT', 'PATCH', 'DELETE'].includes(method)) return true
  if (method === 'POST') {
    const url = String(config?.url || '')
    if (REPLAYABLE_POST_PATHS.some((pattern) => pattern.test(url))) {
      return true
    }
    // Register / forgot-password / verify-email can be safely replayed ONLY if the
    // request was blocked before reaching the controller (503 DB_UNAVAILABLE or edge 429).
    const status = error?.response?.status
    if (/\/auth\/(register|verify-email|forgot-password|reset-password)\/?$/.test(url)) {
      if (status === 503 || (status === 429 && error?.response?.data?.code !== 'RATE_LIMITED')) {
        return true
      }
    }
    // Retry non-replayable POSTs only when the connection dropped before a response
    // (e.g. Cloudflare QUIC idle timeout) or the gateway/DB returned 502/503/504.
    const isTimeout = error?.code === 'ECONNABORTED' || error?.code === 'ETIMEDOUT'
    return !isTimeout && (
      error?.message === 'Network Error' ||
      error?.code === 'ERR_NETWORK' ||
      !error?.response ||
      RETRYABLE_STATUS.has(error?.response?.status)
    )
  }
  return false
}

const getRetryDelay = (error, attempt, isAuthRequest = false) => {
  // Honour Retry-After when the server sends one (the readiness gate does).
  const headerValue = Number(error?.response?.headers?.['retry-after'])
  if (Number.isFinite(headerValue) && headerValue > 0) {
    return Math.min(headerValue * 1000, 5000)
  }
  const base = isAuthRequest ? AUTH_RETRY_BASE_DELAY_MS : RETRY_BASE_DELAY_MS
  return Math.min(base * 2 ** (attempt - 1) + Math.random() * 250, 5000)
}

// Maps a mutated endpoint to the cached GET prefixes it can actually affect.
// Anything not listed falls back to invalidating everything, so a new endpoint is
// never silently left with stale data — correctness first, speed where it's safe.
const INVALIDATION_MAP = [
  { pattern: /\/auth\/(login|google|register)/i, affects: null },
  { pattern: /\/auth\/(profile|set-password)/i, affects: ['auth/profile'] },
  { pattern: /\/notifications/i, affects: ['notifications'] },
  { pattern: /\/tests|\/attempts|submit/i, affects: ['tests', 'attempts', 'latest-attempt', 'subjects/summary'] },
  { pattern: /\/assignments/i, affects: ['assignments'] },
  { pattern: /\/mcqs/i, affects: ['mcqs', 'chapters', 'subjects/summary'] },
  { pattern: /\/lectures/i, affects: ['lectures', 'chapters'] },
  { pattern: /\/courses/i, affects: ['courses', 'chapters', 'subjects/summary'] },
  { pattern: /\/live-sessions/i, affects: ['live-sessions'] },
  { pattern: /\/payments|\/subscriptions/i, affects: ['payments', 'subscriptions', 'auth/profile'] },
  { pattern: /\/flashcards/i, affects: ['flashcards'] },
  { pattern: /\/uploads/i, affects: ['uploads'] },
]

const invalidateForMutation = (url) => {
  const target = String(url || '')
  const rule = INVALIDATION_MAP.find((entry) => entry.pattern.test(target))

  // Unknown endpoint, or an auth change that alters the whole user scope:
  // fall back to the old blanket behaviour.
  if (!rule || rule.affects === null) {
    queryClient.invalidateQueries()
    return
  }

  queryClient.invalidateQueries({
    predicate: (query) => {
      const key = query.queryKey
      if (!Array.isArray(key) || key[0] !== 'api-get') return true
      const requestUrl = String(key[2] || '')
      return rule.affects.some((fragment) => requestUrl.includes(fragment))
    },
  })
}

API.interceptors.response.use(
  (response) => {
    const method = String(response?.config?.method || 'get').toLowerCase()
    if (!['get', 'head', 'options'].includes(method)) {
      // Previously this called queryClient.invalidateQueries() with no argument,
      // which threw away EVERY cached query in the app. Marking one notification
      // read forced a refetch of courses, chapters, profile, stats — everything.
      // That was the dominant cause of sluggish navigation.
      invalidateForMutation(response?.config?.url)
    }
    return response
  },
  async (error) => {
    const originalRequest = error.config
    const isOffline = typeof navigator !== 'undefined' && navigator.onLine === false

    if (
      originalRequest &&
      !isOffline &&
      isTransientFailure(error) &&
      isReplayable(originalRequest, error)
    ) {
      const attempt = (originalRequest.__retryCount || 0) + 1
      const isAuthRequest = REPLAYABLE_POST_PATHS.some((p) => p.test(String(originalRequest?.url || '')))
      const maxRetries = isAuthRequest ? AUTH_MAX_RETRIES : MAX_RETRIES
      if (attempt <= maxRetries) {
        originalRequest.__retryCount = attempt
        await sleep(getRetryDelay(error, attempt, isAuthRequest))

        // On network/gateway failures from a cross-origin browser request, fall back
        // to the same-origin Vercel /api proxy on the next attempt (avoids QUIC drops
        // to api.acemdcat.com), or back to FALLBACK_API_BASE_URL if needed.
        if (
          typeof window !== 'undefined' &&
          /^https:\/\/(www\.)?acemdcat\.com$/i.test(window.location.origin) &&
          originalRequest.baseURL !== '/api' &&
          attempt === 2
        ) {
          originalRequest.baseURL = '/api'
          originalRequest.timeout = isAuthRequest ? AUTH_REQUEST_TIMEOUT_MS : (originalRequest.timeout || 25000)
        } else if (
          attempt === maxRetries &&
          FALLBACK_API_BASE_URL &&
          originalRequest.baseURL !== FALLBACK_API_BASE_URL
        ) {
          originalRequest.baseURL = FALLBACK_API_BASE_URL
          originalRequest.timeout = isAuthRequest ? AUTH_REQUEST_TIMEOUT_MS : (originalRequest.timeout || 20000)
        }

        return API.request(originalRequest)
      }
    }

    if (error.response?.status === 401) {
      const isSessionSuperseded = error.response?.data?.error === 'SESSION_SUPERSEDED'
      const shouldRedirectToLogin = !isPublicPage() && !isPublicRequest(originalRequest)

      if (shouldRedirectToLogin) {
        clearAuth()
        if (isSessionSuperseded) {
          // Small delay so the toast appears after redirect
          sessionStorage.setItem('session_superseded', '1')
        }
        window.location.href = '/login'
      } else if (isSessionSuperseded) {
        clearAuth()
      }
    }

    const friendlyMessage = getUserFriendlyErrorMessage(error)
    if (!error.response) {
      error.response = { data: { error: friendlyMessage }, status: 0 }
    } else if (!error.response.data || typeof error.response.data !== 'object') {
      error.response.data = { error: friendlyMessage }
    } else if (error.response.status >= 500) {
      error.response.data.error = friendlyMessage
    }

    return Promise.reject(error)
  },
)

export default API
