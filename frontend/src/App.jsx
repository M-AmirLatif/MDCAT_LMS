import { HelmetProvider } from 'react-helmet-async'
import GoogleAnalytics from './components/GoogleAnalytics'
import { sendActivityEvent } from './services/activityTracker'
import { lazy, Suspense, useEffect } from 'react'
import { BrowserRouter as Router, Navigate, Route, Routes, useLocation, useParams } from 'react-router-dom'
import ProtectedRoute from './components/ProtectedRoute'
import ErrorBoundary from './components/ErrorBoundary'
import API, { warmBackend } from './services/api'
const NumsPaperKey2026 = lazyWithRetry(() => import('./pages/NumsPaperKey2026'), 'nums-key-2026')
import './App.css'

import './theme.css'

function hardReloadWithCacheBust() {
  const url = new URL(window.location.href)
  url.searchParams.set('_cb', String(Date.now()))
  window.location.replace(url.toString())
}

function lazyWithRetry(importer, key) {
  return lazy(async () => {
    const retryDelays = [400, 1000]
    let lastError

    for (let attempt = 0; attempt <= retryDelays.length; attempt += 1) {
      try {
        const module = await importer()
        if (!module || !module.default) {
          throw new Error('Chunk module missing default export')
        }
        if (typeof window !== 'undefined') {
          sessionStorage.removeItem(`lazy-retry:${key}`)
        }
        return module
      } catch (error) {
        lastError = error
        const message = String(error?.message || '')
        const isChunkLoadError =
          /Failed to fetch dynamically imported module|Importing a module script failed|Loading chunk|error loading dynamically imported module|missing default export|reading 'default'/i.test(message)

        if (!isChunkLoadError) {
          throw error
        }

        if (attempt < retryDelays.length) {
          await new Promise((resolve) => setTimeout(resolve, retryDelays[attempt]))
          continue
        }

        if (typeof window !== 'undefined') {
          const retryKey = `lazy-retry:${key}`
          const alreadyRetried = sessionStorage.getItem(retryKey) === '1'

          if (!alreadyRetried) {
            sessionStorage.setItem(retryKey, '1')
            hardReloadWithCacheBust()
            return new Promise(() => {})
          }

          sessionStorage.removeItem(retryKey)
        }
      }
    }

    throw lastError
  })
}

if (typeof window !== 'undefined') {
  window.addEventListener('vite:preloadError', (event) => {
    event.preventDefault()
    const key = 'lazy-retry:preload'
    if (sessionStorage.getItem(key) !== '1') {
      sessionStorage.setItem(key, '1')
      hardReloadWithCacheBust()
    }
  })
}

// ==================== LAZY ROUTE IMPORTS ====================
// Each page is loaded only when its route is visited, splitting the initial
// bundle from ~one mega-chunk into per-route chunks.  Recharts, McqModule,
// and role-specific pages are the biggest wins â€” they stay out of the
// critical path until actually needed.

// Eager imports for critical public pages to guarantee instant load times without the blue fallback screen
import Home from './pages/Home'
import Login from './pages/Login'
import Register from './pages/Register'

import AppLayout from './components/layout/AppLayout'
import SocialCommunityModal from './components/SocialCommunityModal'
import VerifyEmail from './pages/VerifyEmail'
import ForgotPassword from './pages/ForgotPassword'
import SetPassword from './pages/SetPassword'

// Lazy-loaded authenticated & secondary routes for faster mobile Core Web Vitals (LCP/INP)
const PlatformDashboard = lazyWithRetry(() => import('./pages/PlatformDashboard'), 'dashboard')
const PlatformPerformance = lazyWithRetry(() => import('./pages/PlatformPerformance'), 'performance')
const PlatformFlashcards = lazyWithRetry(() => import('./components/PlatformFlashcards'), 'flashcards')
const PlatformLeaderboard = lazyWithRetry(() => import('./pages/PlatformLeaderboard'), 'leaderboard')
const PlatformLiveClasses = lazyWithRetry(() => import('./pages/PlatformLiveClasses'), 'live-classes')
const PlatformPayments = lazyWithRetry(() => import('./pages/PlatformPayments'), 'payments')
const PlatformNotifications = lazyWithRetry(() => import('./pages/PlatformNotifications'), 'notifications')
const PlatformProfile = lazyWithRetry(() => import('./pages/PlatformProfile'), 'profile')

// Individual course/lecture/test & secondary pages
const CourseDetail = lazyWithRetry(() => import('./pages/CourseDetail'), 'course-detail')
const LecturePlayer = lazyWithRetry(() => import('./pages/LecturePlayer'), 'lecture-player')
const MCQTest = lazyWithRetry(() => import('./pages/MCQTest'), 'mcq-test')
const TestReview = lazyWithRetry(() => import('./pages/TestReview'), 'test-review')
const NotFound = lazyWithRetry(() => import('./pages/NotFound'), 'not-found')
const BlogList = lazyWithRetry(() => import('./pages/BlogList'), 'blog-list')
const BlogPost = lazyWithRetry(() => import('./pages/BlogPost'), 'blog-post')
const AdminBlog = lazyWithRetry(() => import('./pages/AdminBlog'), 'admin-blog')
const AggregateCalculator = lazyWithRetry(() => import('./pages/AggregateCalculator'), 'aggregate-calc')
const MdcatSyllabus2026 = lazyWithRetry(() => import('./pages/MdcatSyllabus2026'), 'syllabus-2026')
const MdcatMeritLists = lazyWithRetry(() => import('./pages/MdcatMeritLists'), 'merit-lists')
const RegionalMdcatPage = lazyWithRetry(() => import('./pages/RegionalMdcatPage'), 'regional-mdcat')

// ==================== SUSPENSE FALLBACK ====================
function RouteFallback() {
  return (
    <div className="route-loading" role="status" aria-live="polite">
      Loading...
    </div>
  )
}

function ScrollToTop() {
  const location = useLocation()

  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'auto' })
    document.getElementById('app-content')?.scrollTo({ top: 0, left: 0, behavior: 'auto' })
  }, [location.pathname, location.search])

  return null
}

// Lazy-loaded MCQ & Role-Specific pages (keeps KaTeX, MCQRenderer & Admin code off the homepage)
const LazyMcqCourseSelection = lazyWithRetry(() => import('./pages/McqModule').then((m) => ({ default: m.CourseSelection })), 'mcq-courses')
const LazyMcqChapterList = lazyWithRetry(() => import('./pages/McqModule').then((m) => ({ default: m.ChapterList })), 'mcq-chapters')
const LazyMcqMcqList = lazyWithRetry(() => import('./pages/McqModule').then((m) => ({ default: m.McqList })), 'mcq-list')
const LazyMcqQuizAttempt = lazyWithRetry(() => import('./pages/McqModule').then((m) => ({ default: m.QuizAttempt })), 'mcq-attempt')
const LazyMcqQuizResult = lazyWithRetry(() => import('./pages/McqModule').then((m) => ({ default: m.QuizResult })), 'mcq-result')

const LazyAdminCoursesPage = lazyWithRetry(() => import('./pages/PlatformRolePages').then((m) => ({ default: m.AdminCoursesPage })), 'admin-courses')
const LazyAdminStudentsPage = lazyWithRetry(() => import('./pages/PlatformRolePages').then((m) => ({ default: m.AdminStudentsPage })), 'admin-students')
const LazyAdminTeachersPage = lazyWithRetry(() => import('./pages/PlatformRolePages').then((m) => ({ default: m.AdminTeachersPage })), 'admin-teachers')
const LazyAdminAnnouncementsPage = lazyWithRetry(() => import('./pages/PlatformRolePages').then((m) => ({ default: m.AdminAnnouncementsPage })), 'admin-announcements')
const LazyAdminReportsPage = lazyWithRetry(() => import('./pages/PlatformRolePages').then((m) => ({ default: m.AdminReportsPage })), 'admin-reports')
const LazyAdminSettingsPage = lazyWithRetry(() => import('./pages/PlatformRolePages').then((m) => ({ default: m.AdminSettingsPage })), 'admin-settings')
const LazyTeacherStudentsPage = lazyWithRetry(() => import('./pages/PlatformRolePages').then((m) => ({ default: m.TeacherStudentsPage })), 'teacher-students')
const LazyTeacherAnalyticsPage = lazyWithRetry(() => import('./pages/PlatformRolePages').then((m) => ({ default: m.TeacherAnalyticsPage })), 'teacher-analytics')
const LazyAdminActivityPage = lazyWithRetry(() => import('./pages/PlatformRolePages').then((m) => ({ default: m.AdminActivityPage })), 'admin-activity')
const TeacherReportedMcqsPage = lazyWithRetry(() => import('./pages/TeacherReportedMcqsPage'), 'teacher-reported')

function PastPaperRedirect() {
  const { chapterId } = useParams()
  return <Navigate to={`/mcqs/past-papers/${chapterId}`} replace />
}

function PastPaperAttemptRedirect() {
  const { chapterId } = useParams()
  return <Navigate to={`/mcqs/past-papers/${chapterId}/attempt`} replace />
}

function PastPaperResultRedirect() {
  const { chapterId } = useParams()
  return <Navigate to={`/mcqs/past-papers/${chapterId}/result`} replace />
}

function FlpRedirect() {
  const { chapterId } = useParams()
  return <Navigate to={`/mcqs/flps/${chapterId}`} replace />
}

function FlpAttemptRedirect() {
  const { chapterId } = useParams()
  const location = useLocation()
  return <Navigate to={`/mcqs/flps/${chapterId}/attempt${location.search}`} replace />
}

function FlpResultRedirect() {
  const { chapterId } = useParams()
  const location = useLocation()
  return <Navigate to={`/mcqs/flps/${chapterId}/result${location.search}`} replace />
}

function AppRoutes() {
  const location = useLocation()

  useEffect(() => {
    warmBackend()
  }, [])

  return (
    <ErrorBoundary resetKey={`${location.pathname}${location.search}`}>
      <Suspense fallback={<RouteFallback />}>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/start-free-mdcat-2026" element={<Home />} />
          <Route path="/free-mdcat-preparation" element={<Home />} />
          <Route path="/mdcat-biology-mcqs" element={<Home />} />
          <Route path="/mdcat-chemistry-mcqs" element={<Home />} />
          <Route path="/mdcat-physics-mcqs" element={<Home />} />
          <Route path="/mdcat-english-mcqs" element={<Home />} />
          <Route path="/about" element={<Home />} />
          <Route path="/contact" element={<Home />} />
          <Route path="/privacy-policy" element={<Home />} />
          <Route path="/terms" element={<Home />} />
          <Route path="/aggregate-calculator" element={<AggregateCalculator />} />
          <Route path="/mdcat-2026-syllabus" element={<MdcatSyllabus2026 />} />
          <Route path="/mdcat-merit-lists" element={<MdcatMeritLists />} />
          <Route path="/uhs-mdcat-punjab" element={<RegionalMdcatPage board="uhs" />} />
          <Route path="/kmu-mdcat-kpk" element={<RegionalMdcatPage board="kmu" />} />
          <Route path="/duhs-sindh-mdcat" element={<RegionalMdcatPage board="sindh" />} />
          <Route path="/szabmu-mdcat-islamabad" element={<RegionalMdcatPage board="szabmu" />} />
          <Route path="/bumhs-mdcat-balochistan" element={<RegionalMdcatPage board="bumhs" />} />
          <Route path="/mdcat-tips" element={<BlogList />} />
          <Route path="/mdcat-tips/:slug" element={<BlogPost />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/verify-email" element={<VerifyEmail />} />
          <Route path="/forgot-password" element={<ForgotPassword />} />
          <Route
            path="/set-password"
            element={
              <ProtectedRoute>
                <SetPassword />
              </ProtectedRoute>
            }
          />

          {/* Dedicated SEO Answer Key & Solved Paper Landing Pages */}
          <Route path="/past-papers/nums-2026-answer-key" element={<NumsPaperKey2026 />} />
          <Route path="/past-papers/nums-mdcat-2026-paper" element={<NumsPaperKey2026 />} />
          <Route path="/past-papers/:chapterId/answer-key" element={<NumsPaperKey2026 />} />
          <Route path="/past-papers" element={<Navigate to="/mcqs/past-papers" replace />} />
          <Route path="/past-papers/:chapterId" element={<PastPaperRedirect />} />
          <Route path="/past-papers/:chapterId/attempt" element={<PastPaperAttemptRedirect />} />
          <Route path="/past-papers/:chapterId/result" element={<PastPaperResultRedirect />} />

          {/* FLPs Convenience Redirects */}
          <Route path="/flps" element={<Navigate to="/mcqs/flps" replace />} />
          <Route path="/flp" element={<Navigate to="/mcqs/flps" replace />} />
          <Route path="/flps/:chapterId" element={<FlpRedirect />} />
          <Route path="/flps/:chapterId/attempt" element={<FlpAttemptRedirect />} />
          <Route path="/flps/:chapterId/result" element={<FlpResultRedirect />} />

          {/* Public MCQ routes (Guests can browse subjects, chapters, practice & attempt tests without login; results require login) */}
          <Route element={<AppLayout />}>
            <Route path="/mcqs" element={<LazyMcqCourseSelection />} />
            <Route path="/mcqs/:subject" element={<LazyMcqChapterList />} />
            <Route path="/mcqs/:subject/:chapterId" element={<LazyMcqMcqList />} />
            <Route path="/mcqs/:subject/:chapterId/attempt" element={<LazyMcqQuizAttempt />} />
          </Route>

          <Route
            element={
              <ProtectedRoute>
                <AppLayout />
              </ProtectedRoute>
            }
          >
            <Route path="/dashboard" element={<PlatformDashboard />} />
            <Route path="/courses" element={<LazyMcqCourseSelection />} />
            <Route path="/mcqs/:subject/:chapterId/result" element={<LazyMcqQuizResult />} />
            <Route path="/student/mcqs" element={<LazyMcqCourseSelection />} />
            <Route path="/teacher/mcqs" element={<LazyMcqCourseSelection />} />
            <Route path="/performance" element={<PlatformPerformance />} />
            <Route path="/flashcards" element={<PlatformFlashcards />} />
            <Route path="/leaderboard" element={<PlatformLeaderboard />} />
            <Route path="/live-sessions" element={<PlatformLiveClasses />} />
            <Route path="/payments" element={<PlatformPayments />} />
            <Route path="/notifications" element={<PlatformNotifications />} />
            <Route path="/profile/edit" element={<PlatformProfile />} />

            <Route path="/course/:courseId" element={<CourseDetail />} />
            <Route path="/lecture/:lectureId" element={<LecturePlayer />} />
            <Route path="/course/:courseId/mcqs" element={<MCQTest />} />
            <Route path="/test-review/:sessionId" element={<TestReview />} />

            <Route
              path="/teacher/courses"
              element={
                <ProtectedRoute roles={['teacher', 'admin']}>
                  <LazyMcqCourseSelection />
                </ProtectedRoute>
              }
            />
            <Route
              path="/teacher/courses/create"
              element={
                <ProtectedRoute roles={['teacher', 'admin']}>
                  <LazyAdminCoursesPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/teacher/courses/:courseId/edit"
              element={
                <ProtectedRoute roles={['teacher', 'admin']}>
                  <LazyAdminCoursesPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/teacher/students"
              element={
                <ProtectedRoute roles={['teacher', 'admin']}>
                  <LazyTeacherStudentsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/teacher/assignments"
              element={
                <ProtectedRoute roles={['teacher', 'admin']}>
                  <Navigate to="/teacher/mcqs" replace />
                </ProtectedRoute>
              }
            />
            <Route
              path="/teacher/analytics"
              element={
                <ProtectedRoute roles={['teacher', 'admin']}>
                  <LazyTeacherAnalyticsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/teacher/reported-mcqs"
              element={
                <ProtectedRoute roles={['teacher', 'admin']}>
                  <TeacherReportedMcqsPage />
                </ProtectedRoute>
              }
            />

            <Route
              path="/admin"
              element={
                <ProtectedRoute roles={['admin']}>
                  <PlatformDashboard />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/reported-mcqs"
              element={
                <ProtectedRoute roles={['admin']}>
                  <TeacherReportedMcqsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/activity"
              element={
                <ProtectedRoute roles={['admin']}>
                  <LazyAdminActivityPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/students"
              element={
                <ProtectedRoute roles={['admin']}>
                  <LazyAdminStudentsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/teachers"
              element={
                <ProtectedRoute roles={['admin']}>
                  <LazyAdminTeachersPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/courses"
              element={
                <ProtectedRoute roles={['admin']}>
                  <Navigate to="/dashboard" replace />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/payments"
              element={
                <ProtectedRoute roles={['admin']}>
                  <PlatformPayments />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/announcements"
              element={
                <ProtectedRoute roles={['admin']}>
                  <LazyAdminAnnouncementsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/reports"
              element={
                <ProtectedRoute roles={['admin']}>
                  <LazyAdminReportsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/settings"
              element={
                <ProtectedRoute roles={['admin']}>
                  <LazyAdminSettingsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/blog"
              element={
                <ProtectedRoute roles={['admin']}>
                  <AdminBlog />
                </ProtectedRoute>
              }
            />
          </Route>

          <Route path="*" element={<NotFound />} />
        </Routes>
      </Suspense>
    </ErrorBoundary>
  )
}

function ActivityTracker() {
  const location = useLocation()

  useEffect(() => {
    const currentPath = `${location.pathname}${location.search || ''}`
    let activeStart = document.visibilityState === 'visible' ? Date.now() : null

    sendActivityEvent({
      category: 'page_view',
      action: 'page_visit',
      path: currentPath,
      details: `Visited ${currentPath}`,
    })

    const flushActiveTime = (useKeepalive = false) => {
      if (activeStart === null) return 0
      const elapsedSec = Math.round((Date.now() - activeStart) / 1000)
      activeStart = document.visibilityState === 'visible' ? Date.now() : null
      if (elapsedSec >= 2) {
        sendActivityEvent(
          {
            category: 'heartbeat',
            action: 'time_spent',
            path: currentPath,
            durationSeconds: Math.min(elapsedSec, 3600),
            details: `Spent ${elapsedSec}s on ${currentPath}`,
          },
          useKeepalive
        )
      }
      return elapsedSec
    }

    const onVisibilityChange = () => {
      if (document.visibilityState === 'hidden') {
        flushActiveTime(true)
        activeStart = null
      } else {
        activeStart = Date.now()
      }
    }

    const onPageHide = () => flushActiveTime(true)

    const heartbeatTimer = setInterval(() => {
      if (document.visibilityState === 'visible') {
        flushActiveTime(false)
      }
    }, 30000)

    document.addEventListener('visibilitychange', onVisibilityChange)
    window.addEventListener('pagehide', onPageHide)

    return () => {
      clearInterval(heartbeatTimer)
      document.removeEventListener('visibilitychange', onVisibilityChange)
      window.removeEventListener('pagehide', onPageHide)
      flushActiveTime(true)
    }
  }, [location.pathname, location.search])

  return null
}

function App() {
  useEffect(() => {
    const preloadCoreRoutes = () => {
      import('./pages/McqModule').catch(() => {})
      import('./pages/PlatformDashboard').catch(() => {})
      import('./pages/PlatformPerformance').catch(() => {})
      import('./pages/AggregateCalculator').catch(() => {})
      import('./pages/MdcatSyllabus2026').catch(() => {})
      import('./pages/BlogList').catch(() => {})
      API.get('/mcqs/subjects/summary').catch(() => {})
      API.get('/public/stats').catch(() => {})
    }
    if (typeof window !== 'undefined' && 'requestIdleCallback' in window) {
      const id = window.requestIdleCallback(preloadCoreRoutes, { timeout: 2500 })
      return () => window.cancelIdleCallback(id)
    }
    const timer = setTimeout(preloadCoreRoutes, 900)
    return () => clearTimeout(timer)
  }, [])

  return (
    <HelmetProvider>
    <Router>
      <ScrollToTop />
      <SocialCommunityModal />
      <GoogleAnalytics />
      <ActivityTracker />
      <AppRoutes />
    </Router>
    </HelmetProvider>
  )
}

export default App
