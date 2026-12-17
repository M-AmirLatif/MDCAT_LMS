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
  const critical = [queryClient.prefetchQuery(subjectSummaryQuery(user))]
  if (role === 'student') critical.push(queryClient.prefetchQuery(studentPerformanceQuery(user)))
  if (role === 'teacher' || role === 'admin') critical.push(queryClient.prefetchQuery(teacherPerformanceQuery(user)))

  return Promise.allSettled(critical)
}

export const resetPrefetchState = () => prefetchedScopes.clear()
