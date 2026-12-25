import API from './api'
import { queryClient } from './queryClient'
import {
  studentPerformanceQuery,
  subjectSummaryQuery,
  teacherPerformanceQuery,
} from './dataQueries'

const prefetchedScopes = new Set()

export const prefetchAppData = (user, { force = false } = {}) => {
  if (!user) return Promise.resolve()

  // Only warm dashboard-level queries on login (force) or when landing on /dashboard.
  // Firing 10+ background requests on deep pages (e.g. MCQ workspace, admin tables)
  // saturates the single Hostinger Node process and slows down the active page's data.
  if (!force && typeof window !== 'undefined' && window.location.pathname !== '/dashboard') {
    return Promise.resolve()
  }

  const scope = user._id || user.id || user.email
  if (!scope || (!force && prefetchedScopes.has(String(scope)))) return Promise.resolve()
  prefetchedScopes.add(String(scope))

  const role = user.role?.name || user.role || 'student'
  const critical = []
  if (role === 'student') {
    critical.push(queryClient.prefetchQuery(subjectSummaryQuery(user)))
    critical.push(queryClient.prefetchQuery(studentPerformanceQuery(user)))
  } else if (role === 'teacher') {
    critical.push(queryClient.prefetchQuery(subjectSummaryQuery(user)))
    critical.push(queryClient.prefetchQuery(teacherPerformanceQuery(user)))
  } else if (role === 'admin') {
    critical.push(API.get('/admin/overview').catch(() => null))
  }

  return Promise.allSettled(critical)
}

export const resetPrefetchState = () => prefetchedScopes.clear()
