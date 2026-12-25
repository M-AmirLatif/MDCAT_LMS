import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import {
  Area,
  AreaChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { useAuth } from '../context/AuthContext'
import useAdminPanelData from '../hooks/useAdminPanelData'
import useMcqSubjectSummary from '../hooks/useMcqSubjectSummary'
import useTeacherAnalyticsData from '../hooks/useTeacherAnalyticsData'
import { AceSubjectPieChart } from '../components/charts/AceCharts'
import StudentDashboard from './dashboard/StudentDashboard'
import './PlatformPages.css'
import { getSubjectStyle } from './platformContent'

function SubjectGlyph({ subject }) {
  const strokes = {
    Biology: 'M12 4c-4 0-7 3.5-7 8 0 3.8 2.2 6.5 7 8 4.8-1.5 7-4.2 7-8 0-4.5-3-8-7-8Zm0 0v16M8 9c1.2 1.4 2.4 2.1 4 2.1 1.7 0 2.9-.7 4-2.1',
    Chemistry: 'M10 3v6l-5.6 8.8A2 2 0 0 0 6.1 21h11.8a2 2 0 0 0 1.7-3.2L14 9V3M8.5 13h7',
    Physics: 'M12 3v4M12 17v4M4 12H0m24 0h-4M5.6 5.6 2.8 2.8m18.4 18.4-2.8-2.8M18.4 5.6l2.8-2.8M5.6 18.4l-2.8 2.8M12 8a4 4 0 1 1 0 8 4 4 0 0 1 0-8Z',
    English: 'M5 5.5A2.5 2.5 0 0 1 7.5 3H19v16H7.5A2.5 2.5 0 0 0 5 21.5v-16ZM9 7h6M9 11h6M9 15h4',
    'Logical Reasoning': 'M9 18h6m-4 3h2M12 2a7 7 0 0 0-4.5 12.3c.7.6 1.5 1.7 1.5 2.7h6c0-1 .8-2.1 1.5-2.7A7 7 0 0 0 12 2Z',
    FLPs: 'M9 5H7a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-2M9 5a2 2 0 0 0 2 2h2a2 2 0 0 0 2-2M9 5a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2m-6 9 2 2 4-4',
    'Full Length Papers': 'M9 5H7a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-2M9 5a2 2 0 0 0 2 2h2a2 2 0 0 0 2-2M9 5a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2m-6 9 2 2 4-4',
    'Past Papers': 'M9 12h6m-6 4h6m2 5H7a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5.586a1 1 0 0 1 .707.293l5.414 5.414a1 1 0 0 1 .293.707V19a2 2 0 0 1-2 2Z',
  }

  return (
    <svg viewBox="0 0 24 24" width="22" height="22" fill="none" aria-hidden="true">
      <path d={strokes[subject] || strokes.FLPs} stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

const isPaperSubject = (name = '', id = '') => {
  const lowerName = String(name || '').toLowerCase()
  const lowerId = String(id || '').toLowerCase()
  return (
    lowerName.includes('past paper') ||
    lowerName.includes('flp') ||
    lowerName.includes('full length') ||
    lowerId.includes('past-paper') ||
    lowerId.includes('flp')
  )
}

const getUnitLabel = (count, subjectName, subjectId) => {
  const n = Number(count) || 0
  const isPaper = isPaperSubject(subjectName, subjectId)
  if (isPaper) {
    return `${n} ${n === 1 ? 'Paper' : 'Papers'}`
  }
  return `${n} ${n === 1 ? 'Chapter' : 'Chapters'}`
}

const getAssignedSubjectNames = (user) => {
  if (user?.role !== 'teacher') return []
  const assigned = Array.isArray(user.assignedSubjects) && user.assignedSubjects.length
    ? user.assignedSubjects
    : user.assignedSubject
      ? [user.assignedSubject]
      : []
  return assigned.map((subject) => String(subject || '').trim()).filter(Boolean)
}

const chartTheme = {
  tooltipBg: '#171333',
  tooltipText: '#ffffff',
}

function TeacherDashboard() {
  const { user } = useAuth()
  const { subjects, totals, teacherSummary, loading: loadingSubjects } = useMcqSubjectSummary()
  const { summary, studentRows, loading: loadingAnalytics } = useTeacherAnalyticsData()
  const teacherSubjects = getAssignedSubjectNames(user)
  const visibleSubjects = teacherSubjects.length
    ? subjects.filter(
        (subject) =>
          teacherSubjects.includes(subject.name || subject.subject) ||
          subject.id === 'flps' ||
          subject.id === 'past-papers'
      )
    : subjects
  const visibleTeacherSummary = teacherSubjects.length
    ? teacherSummary.filter(
        (item) =>
          teacherSubjects.includes(item.subject) ||
          item.subject === 'FLPs' ||
          item.subject === 'Past Papers'
      )
    : teacherSummary
  const visibleTotalMcqs = visibleSubjects.reduce((sum, subject) => sum + (Number(subject.totalMcqs) || 0), 0)
  const visibleTotalChapters = visibleSubjects.reduce((sum, subject) => sum + (Number(subject.totalChapters) || 0), 0)
  const totalMcqs = teacherSubjects.length ? visibleTotalMcqs : totals.totalMcqs
  const totalChapters = teacherSubjects.length ? visibleTotalChapters : totals.totalChapters
  const dashboardStudents = studentRows.slice(0, 5)

  const isLoading = loadingSubjects || loadingAnalytics

  return (
    <div className="ace-page">
      <section className="ace-card ace-page-hero">
        <div className="ace-page-hero-copy">
          <div className="ace-kicker">Teacher Dashboard</div>
          <h1 className="ace-page-title">Manage MDCAT chapters, MCQs, and explanations</h1>
          <p className="ace-page-sub">Track uploads, monitor student attempts, and manage only your approved MDCAT subject banks.</p>
          <div className="ace-actions" style={{ marginTop: '8px' }}>
            <Link className="ace-btn ace-btn--emerald" to="/teacher/mcqs">Open MCQ Management</Link>
            <Link className="ace-btn ace-btn--glass" to="/teacher/analytics">View Analytics</Link>
          </div>
        </div>
        <div className="ace-actions">
          <div className="ace-card ace-stat-card ace-stat-card--emerald" style={{ minWidth: '170px' }}>
            <span>Total Uploaded MCQs</span>
            <strong>{isLoading ? '...' : totalMcqs}</strong>
            <small>Live chapter bank count</small>
          </div>
          <div className="ace-card ace-stat-card ace-stat-card--blue" style={{ minWidth: '170px' }}>
            <span>Student Attempts</span>
            <strong>{isLoading ? '...' : summary.totalAttempts}</strong>
            <small>Live submissions</small>
          </div>
        </div>
      </section>

      <div className="ace-stat-grid">
        <div className="ace-card ace-stat-card ace-stat-card--emerald"><span>Total MCQs</span><strong>{isLoading ? '...' : totalMcqs}</strong><small>Live count across subjects, FLPs &amp; past papers</small></div>
        <div className="ace-card ace-stat-card ace-stat-card--blue"><span>Total Chapters</span><strong>{isLoading ? '...' : totalChapters}</strong><small>Chapter count across MDCAT subjects</small></div>
        <div className="ace-card ace-stat-card ace-stat-card--gold"><span>Student Attempts</span><strong>{isLoading ? '...' : summary.totalAttempts}</strong><small>Real chapter submissions from students</small></div>
        <div className="ace-card ace-stat-card"><span>Average Score</span><strong>{isLoading ? '...' : `${summary.classAverage}%`}</strong><small>Average across recorded submissions</small></div>
      </div>

      <section className="ace-card ace-panel">
        <div className="ace-panel-head">
          <div>
            <div className="ace-kicker">Assigned MDCAT Subject Banks</div>
            <h2 className="ace-panel-title">Teacher access is limited to assigned subjects</h2>
          </div>
        </div>
        <div className="ace-stat-grid">
          {visibleSubjects.map((subject) => {
            const style = getSubjectStyle(subject.name)
            return (
              <article key={subject.id} className="ace-card ace-panel" style={{ padding: '18px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                  <span className={`subject-focus-icon subject-focus-icon--${subject.id}`}>
                    <SubjectGlyph subject={subject.name} />
                  </span>
                  <div>
                    <div className="ace-kicker" style={{ color: style.accent }}>{subject.name}</div>
                    <strong style={{ color: 'var(--ace-text-primary)', fontSize: '15px' }}>{getUnitLabel(subject.totalChapters, subject.name, subject.id)}</strong>
                  </div>
                </div>
                <div className="ace-list-item">
                  <span>Total MCQs</span>
                  <strong>{subject.totalMcqs}</strong>
                </div>
                <Link className="ace-btn ace-btn--glass ace-btn--sm" to={`/mcqs/${subject.id}`}>Manage Bank</Link>
              </article>
            )
          })}
        </div>
      </section>

      <div className="ace-grid-2">
        <div className="ace-card ace-panel">
          <div className="ace-panel-head"><div><div className="ace-kicker">MCQ Coverage</div><h2 className="ace-panel-title">MCQs by subject</h2></div></div>
          <div className="ace-list">
            {visibleTeacherSummary.map((item) => (
              <div key={item.subject} className="ace-list-item">
                <div>
                  <strong>{item.subject}</strong>
                  <p>{item.uploadedBy}</p>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <span className="ace-badge ace-badge--neutral">{getUnitLabel(item.chapters, item.subject)}</span>
                  <small>{item.mcqs} MCQs</small>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="ace-card ace-panel">
          <div className="ace-panel-head"><div><div className="ace-kicker">Recent Upload Focus</div><h2 className="ace-panel-title">Where students need support</h2></div></div>
          <div className="ace-list">
            {dashboardStudents.map((student) => (
              <div key={student.name} className="ace-list-item">
                <div>
                  <strong>{student.name}</strong>
                  <p>{student.city} - Current score {student.score}% - {student.streak}</p>
                </div>
                <span className={`ace-badge ${student.risk === 'High' ? 'ace-badge--coral' : student.risk === 'Medium' ? 'ace-badge--gold' : 'ace-badge--emerald'}`}>
                  {student.risk}
                </span>
              </div>
            ))}
            {dashboardStudents.length === 0 ? (
              <div className="ace-empty">
                <h3>No student attempts yet</h3>
                <p>Student support insights will appear after real practice sessions.</p>
              </div>
            ) : null}
          </div>
        </div>
      </div>
    </div>
  )
}

function AdminDashboard() {
  const { subjects = [], totals = { totalMcqs: 0 }, loading: loadingSubjects } = useMcqSubjectSummary()
  const { overview = {}, recentStudents = [], loadingOverview } = useAdminPanelData()
  const safeSubjects = Array.isArray(subjects) ? subjects : []
  const safeRecentStudents = Array.isArray(recentStudents) ? recentStudents : []
  const adminTotalMcqs = Math.max(Number(overview.totalMcqs) || 0, Number(totals.totalMcqs) || 0)
  const subjectMix = safeSubjects.map((subject) => ({
    name: subject.name,
    value: Number(subject.totalMcqs) || 0,
    fill:
      subject.name === 'Biology'
        ? '#18D6A3'
        : subject.name === 'Chemistry'
          ? '#A78BFA'
          : subject.name === 'Physics'
            ? '#3285FF'
            : subject.name === 'English'
              ? '#FFC857'
              : subject.name === 'Logical Reasoning'
                ? '#06B6D4'
                : subject.name === 'FLPs'
                  ? '#8B5CF6'
                  : '#FF5C7A',
  }))

  return (
    <div className="ace-page">
      <section className="ace-card ace-page-hero">
        <div className="ace-page-hero-copy">
          <div className="ace-kicker">Admin Dashboard</div>
          <h1 className="ace-page-title">Control student access, subscriptions, and MCQ quality</h1>
          <p className="ace-page-sub">Operations overview: student access, subscription visibility, payment follow-up, and live MCQ coverage across Biology, Chemistry, Physics, and English.</p>
        </div>
        <div className="ace-actions">
          <div className="ace-card ace-stat-card ace-stat-card--emerald" style={{ minWidth: '170px' }}>
            <span>Active Subscriptions</span>
            <strong>{loadingOverview ? '...' : overview.activeSubscriptions}</strong>
            <small>Current paid access</small>
          </div>
          <div className="ace-card ace-stat-card ace-stat-card--gold" style={{ minWidth: '170px' }}>
            <span>Pending Payments</span>
            <strong>{loadingOverview ? '...' : overview.pendingPayments}</strong>
            <small>Manual review queue</small>
          </div>
        </div>
      </section>

      <div className="ace-stat-grid">
        <div className="ace-card ace-stat-card ace-stat-card--blue"><span>Total Students</span><strong>{loadingOverview ? '...' : overview.totalStudents}</strong><small>{loadingOverview ? '...' : overview.activeStudents} active accounts</small></div>
        <div className="ace-card ace-stat-card ace-stat-card--emerald"><span>Total MCQs</span><strong>{loadingOverview && loadingSubjects ? '...' : adminTotalMcqs}</strong><small>Subjects, FLPs &amp; Past Papers</small></div>
        <div className="ace-card ace-stat-card ace-stat-card--emerald"><span>Active Subscriptions</span><strong>{loadingOverview ? '...' : overview.activeSubscriptions}</strong><small>{loadingOverview ? '...' : overview.expiringSoon} expiring within 7 days</small></div>
        <div className="ace-card ace-stat-card ace-stat-card--gold"><span>Total Attempts</span><strong>{loadingOverview ? '...' : overview.totalAttempts}</strong><small>Real chapter submissions from students</small></div>
        <div className="ace-card ace-stat-card"><span>Monthly Revenue</span><strong>{loadingOverview ? '...' : `Rs ${overview.monthlyRevenue || 0}`}</strong><small>{loadingOverview ? '...' : overview.pendingPayments} payments still pending review</small></div>
      </div>

      <div className="ace-grid-2">
        <div className="ace-card ace-panel">
          <div className="ace-panel-head"><div><div className="ace-kicker">Content Mix</div><h2 className="ace-panel-title">MCQs by subject</h2></div></div>
          <div>
            {subjectMix.some((item) => item.value > 0) ? (
              <AceSubjectPieChart data={subjectMix} height={240} />
            ) : (
              <div className="ace-empty">
                <h3>No MCQs uploaded yet</h3>
                <p>Subject distribution will render after real MCQs are approved.</p>
              </div>
            )}
          </div>
        </div>

        <div className="ace-card ace-panel">
          <div className="ace-panel-head"><div><div className="ace-kicker">Student Access</div><h2 className="ace-panel-title">Newest student accounts</h2></div></div>
          <div className="ace-list">
            {safeRecentStudents.map((student) => (
              <div key={student._id} className="ace-list-item">
                <div>
                  <strong>{student.firstName} {student.lastName}</strong>
                  <p>{student.email} - {student.subscriptionPlan} plan - {student.metrics?.totalTests || 0} tests</p>
                </div>
                <span className={`ace-badge ${student.accessStatus === 'active' ? 'ace-badge--emerald' : student.accessStatus === 'restricted' ? 'ace-badge--gold' : 'ace-badge--neutral'}`}>
                  {student.accessStatus}
                </span>
              </div>
            ))}
            {safeRecentStudents.length === 0 ? (
              <div className="ace-empty">
                <h3>No students yet</h3>
                <p>New student accounts and access states will appear here after registration begins.</p>
              </div>
            ) : null}
          </div>
        </div>
      </div>
    </div>
  )
}

export default function PlatformDashboard() {
  const { user } = useAuth()
  const role = user?.role || 'student'
  const firstName = user?.firstName || 'Student'

  const content = useMemo(() => {
    if (role === 'teacher') return <TeacherDashboard user={user} />
    if (role === 'admin') return <AdminDashboard />
    return <StudentDashboard firstName={firstName} user={user} />
  }, [firstName, role, user])

  return content
}













