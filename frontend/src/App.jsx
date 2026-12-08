import { HelmetProvider } from 'react-helmet-async'
import GoogleAnalytics from './components/GoogleAnalytics'
import { lazy, Suspense, useEffect } from 'react'
import { BrowserRouter as Router, Navigate, Route, Routes, useLocation, useParams } from 'react-router-dom'
import ProtectedRoute from './components/ProtectedRoute'
import NumsPaperKey2026 from './pages/NumsPaperKey2026'
import './App.css'

import './theme.css'

function lazyWithRetry(importer, key) {
  return lazy(async () => {
    try {
      const module = await importer()
      if (typeof window !== 'undefined') {
        sessionStorage.removeItem(`lazy-retry:${key}`)
      }
      return module
    } catch (error) {
      const message = String(error?.message || '')
      const isChunkLoadError =
        /Failed to fetch dynamically imported module|Importing a module script failed|Loading chunk/i.test(message)

      if (typeof window !== 'undefined' && isChunkLoadError) {
        const retryKey = `lazy-retry:${key}`
        const alreadyRetried = sessionStorage.getItem(retryKey) === '1'

        if (!alreadyRetried) {
          sessionStorage.setItem(retryKey, '1')
          window.location.reload()
          return new Promise(() => {})
        }

        sessionStorage.removeItem(retryKey)
      }

      throw error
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

// ==================== EAGER IMPORTS ====================
import { CourseSelection as LazyMcqCourseSelection, ChapterList as LazyMcqChapterList, McqList as LazyMcqMcqList, QuizAttempt as LazyMcqQuizAttempt, QuizResult as LazyMcqQuizResult } from './pages/McqModule'
import { AdminCoursesPage as LazyAdminCoursesPage, AdminStudentsPage as LazyAdminStudentsPage, AdminTeachersPage as LazyAdminTeachersPage, AdminAnnouncementsPage as LazyAdminAnnouncementsPage, AdminReportsPage as LazyAdminReportsPage, AdminSettingsPage as LazyAdminSettingsPage, TeacherStudentsPage as LazyTeacherStudentsPage, TeacherAnalyticsPage as LazyTeacherAnalyticsPage, AdminActivityPage as LazyAdminActivityPage } from './pages/PlatformRolePages'
import TeacherReportedMcqsPage from './pages/TeacherReportedMcqsPage'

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

function App() {
  return (
    <HelmetProvider>
    <Router>
      <ScrollToTop />
      <SocialCommunityModal />
      <GoogleAnalytics />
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

          {/* Public & Student MCQ routes (Guests can browse chapters, practice & attempt tests without login) */}
          <Route element={<AppLayout />}>
            <Route path="/mcqs/:subject" element={<LazyMcqChapterList />} />
            <Route path="/mcqs/:subject/:chapterId" element={<LazyMcqMcqList />} />
            <Route path="/mcqs/:subject/:chapterId/attempt" element={<LazyMcqQuizAttempt />} />
            <Route path="/mcqs/:subject/:chapterId/result" element={<LazyMcqQuizResult />} />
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
            <Route path="/mcqs" element={<LazyMcqCourseSelection />} />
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
    </Router>
    </HelmetProvider>
  )
}

export default App
