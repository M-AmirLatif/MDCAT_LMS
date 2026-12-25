import API from './api'

export const userCacheScope = (user) =>
  user?._id || user?.id || user?.email || 'guest'

export const studentPerformanceQuery = (user) => ({
  queryKey: ['student-performance-overview', userCacheScope(user)],
  queryFn: async () => {
    const response = await API.get('/tests/performance-overview', { skipQueryCache: true })
    return response.data?.data || null
  },
  staleTime: 30 * 1000,
  gcTime: 15 * 60 * 1000,
  refetchOnWindowFocus: true,
})

export const teacherPerformanceQuery = (user) => ({
  queryKey: ['teacher-performance-overview', userCacheScope(user)],
  queryFn: async () => {
    const response = await API.get('/tests/performance-overview', { skipQueryCache: true })
    return response.data?.data || null
  },
  staleTime: 15 * 1000,
  gcTime: 10 * 60 * 1000,
  refetchInterval: 30 * 1000,
  refetchOnWindowFocus: true,
})

export const subjectSummaryQuery = (user) => ({
  queryKey: ['mcq-subject-summary-response', userCacheScope(user)],
  queryFn: async () => {
    const response = await API.get('/mcqs/subjects/summary', { skipQueryCache: true })
    return response.data?.subjects || []
  },
  staleTime: 30 * 1000,
  gcTime: 15 * 60 * 1000,
  refetchOnWindowFocus: true,
})
