import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import React, { useEffect, useMemo, useState } from 'react'
import toast from 'react-hot-toast'
import API, { getUserFriendlyErrorMessage } from '../services/api'
import { useAuth } from '../context/AuthContext'
import useAdminPanelData from '../hooks/useAdminPanelData'
import useTeacherAnalyticsData from '../hooks/useTeacherAnalyticsData'
import useThemeMode from '../hooks/useThemeMode'
import {
  AceBarDistributionChart,
  AceMultiSeriesLineChart,
  AceSingleTrendChart,
} from '../components/charts/AceCharts'
import './PlatformPages.css'
import {
  adminTransactions,
  permissionMatrix,
  superAdminLogs,
  teacherAssignments,
} from './platformContent'

const scoreDistribution = []
const multiStudentTrend = []
const PLAN_OPTIONS = ['free', 'monthly', 'quarterly', 'premium', 'enterprise']
const SUBSCRIPTION_OPTIONS = ['none', 'pending', 'active', 'expired', 'cancelled']
const ACCESS_OPTIONS = ['active', 'restricted', 'expired']
const cleanTooltipStyle = (chartTheme) => ({
  background: '#fbfaff',
  color: '#19172e',
  border: '1px solid rgba(124, 92, 255, 0.14)',
  borderRadius: 14,
  boxShadow: chartTheme.isDark ? '0 20px 48px rgba(0, 0, 0, 0.38)' : '0 18px 42px rgba(42,51,86,0.16)',
})

function ChartTooltip({ active, label, payload, chartTheme, valueSuffix = '', valueLabel = 'Value' }) {
  if (!active || !payload?.length) return null
  return (
    <div className="chart-tooltip-clean" style={cleanTooltipStyle(chartTheme)}>
      <div className="chart-tooltip-clean__label">{label}</div>
      {payload
        .filter((entry) => entry.value !== null && typeof entry.value !== 'undefined')
        .map((entry) => (
          <div className="chart-tooltip-clean__row" key={`${entry.name}-${entry.dataKey}`}>
            <span className="chart-tooltip-clean__dot" style={{ background: entry.color || entry.stroke || entry.fill }} />
            <span>{entry.dataKey === 'count' ? valueLabel : entry.name || valueLabel}</span>
            <strong>{Math.round(Number(entry.value) || 0)}{valueSuffix}</strong>
          </div>
        ))}
    </div>
  )
}

const formatTeacherSubjects = (teacher) => {
  const subjects = Array.isArray(teacher?.assignedSubjects) && teacher.assignedSubjects.length
    ? teacher.assignedSubjects
    : teacher?.assignedSubject
      ? [teacher.assignedSubject]
      : []
  return subjects.length ? subjects.join(', ') : 'No subject'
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

const formatTitle = (value = '') =>
  String(value || '')
    .split(/[_\s-]+/)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ')

const formatDate = (value) => {
  if (!value) return 'Not set'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return 'Not set'
  return date.toLocaleDateString()
}

export function TeacherStudentsPage() {
  const chartTheme = useThemeMode()
  const { studentRows, loading } = useTeacherAnalyticsData()
  const selectedStudent = studentRows[0] || null

  return (
    <div className="ace-page">
      <section className="ace-card ace-page-hero">
        <div className="ace-page-hero-copy">
          <div className="ace-kicker">Student Attempts</div>
          <h1 className="ace-page-title">Track chapter performance and intervene fast</h1>
          <p className="ace-page-sub">Monitor student scores, streaks, and risk profiles across your assigned subjects.</p>
        </div>
        <div className="ace-tabs">
          <button className="ace-tab is-active" type="button">All</button>
          <button className="ace-tab" type="button">At Risk</button>
          <button className="ace-tab" type="button">Top Performers</button>
          <button className="ace-tab" type="button">Needs Contact</button>
        </div>
      </section>

      <div className="ace-grid-split">
        <div className="ace-card ace-panel">
          <div className="ace-table-wrap">
            <table className="ace-table">
              <thead>
                <tr><th>Name</th><th>City</th><th>Score</th><th>Streak</th><th>Risk</th></tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan="5">
                      <div className="ace-empty">
                        <div className="ace-spinner" />
                        <p>Loading student rows...</p>
                      </div>
                    </td>
                  </tr>
                ) : studentRows.length > 0 ? (
                  studentRows.map((student) => (
                    <tr key={student.name}>
                      <td>{student.name}</td>
                      <td>{student.city}</td>
                      <td>{student.score}%</td>
                      <td>{student.streak}</td>
                      <td>
                        <span className={`ace-badge ${student.risk === 'High' ? 'ace-badge--coral' : student.risk === 'Medium' ? 'ace-badge--gold' : 'ace-badge--emerald'}`}>
                          {student.risk}
                        </span>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan="5">
                      <div className="ace-empty">
                        <h3>No students yet</h3>
                        <p>Student rows will appear after real learners start practicing.</p>
                      </div>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        <aside className="ace-card ace-panel">
          <div className="ace-panel-head">
            <div>
              <div className="ace-kicker">Student Detail</div>
              <h2 className="ace-panel-title">{selectedStudent?.name || 'No student selected'}</h2>
            </div>
          </div>
          <div style={{ width: '100%' }}>
            {selectedStudent ? (
              <AceSingleTrendChart data={selectedStudent.trend} height={190} />
            ) : null}
          </div>
          <div className="ace-list">
            <div className="ace-list-item"><span>Email</span><strong>{selectedStudent?.email || 'No student selected'}</strong></div>
          </div>
        </aside>
      </div>
    </div>
  )
}

export function TeacherAssignmentsPage() {
  return (
    <div className="workspace-page animate-fade-up">
      <section className="workspace-card">
        <div className="workspace-card-head"><div><div className="label-xs">MCQ Builder</div><h2 className="workspace-card-title">Create and review chapter based MCQ entries</h2></div></div>
        <div className="workspace-card-body">
          <div className="filter-pills">
            <button className="filter-pill filter-pill--active" type="button">Active Bank</button>
            <button className="filter-pill" type="button">Drafts</button>
            <button className="filter-pill" type="button">Reviewed</button>
          </div>
        </div>
      </section>

      <div className="workspace-columns-3">
        {teacherAssignments.map((assignment) => (
          <div key={assignment.title} className="assignment-row" style={{ display: 'block' }}>
            <div className="workspace-card-title-row">
              <strong>{assignment.title}</strong>
              <span className={`state-chip ${assignment.status === 'Active' ? 'state-chip--warning' : assignment.status === 'Submitted' ? 'state-chip--neutral' : 'state-chip--success'}`}>{assignment.status}</span>
            </div>
            <p>{assignment.submissions} practice attempts • Updated {assignment.due}</p>
          </div>
        ))}
        {teacherAssignments.length === 0 ? (
          <div className="empty-state empty-state--compact"><div className="empty-orb" /><h3>No MCQ work yet</h3><p>Created chapters and MCQs will appear here after teachers save real content.</p></div>
        ) : null}
      </div>

      <div className="split-layout">
        <section className="workspace-card">
          <div className="workspace-card-head"><div><div className="label-xs">MCQ Entry</div><h3 className="workspace-card-title">Question builder</h3></div></div>
          <div className="workspace-card-body">
            <p><strong>Question:</strong> No MCQ selected.</p>
            <div className="workspace-card" style={{ marginTop: '16px' }}>
              <div className="workspace-card-body">
                <p>Options will appear after a real MCQ is selected or created.</p>
              </div>
            </div>
          </div>
        </section>

        <aside className="workspace-card">
          <div className="workspace-card-head"><div><div className="label-xs">Explanation</div><h3 className="workspace-card-title">Save final MCQ</h3></div></div>
          <div className="workspace-card-body form-shell">
            <div className="floating-field"><label htmlFor="score">Correct Option</label><input id="score" type="text" placeholder="A, B, C, or D" /></div>
            <div className="floating-field"><label htmlFor="feedback">Explanation</label><textarea id="feedback" placeholder="Write the real explanation for the selected MCQ." rows="5" /></div>
            <button className="btn btn-primary" type="button">Save MCQ</button>
          </div>
        </aside>
      </div>
    </div>
  )
}


function TeacherScoreDistributionChart({ data }) {
  const maxCount = Math.max(1, ...data.map((item) => Number(item.count) || 0))

  return (
    <div className="teacher-simple-bars" role="img" aria-label="Score distribution chart">
      {data.map((item) => {
        const count = Number(item.count) || 0
        const height = Math.max(8, Math.round((count / maxCount) * 100))
        return (
          <div key={item.band} className="teacher-simple-bar-item">
            <div className="teacher-simple-bar-track">
              <div className="teacher-simple-bar-fill" style={{ height: `${height}%` }} />
            </div>
            <strong>{count}</strong>
            <span>{item.band}</span>
          </div>
        )
      })}
    </div>
  )
}

function TeacherMultiStudentChart({ data, lines }) {
  const width = 560
  const height = 330
  const padding = { top: 30, right: 24, bottom: 70, left: 58 }
  const plotWidth = width - padding.left - padding.right
  const plotHeight = height - padding.top - padding.bottom
  const colors = ['#6c47ff', '#ff5f72', '#15b886', '#2f80ed', '#f59e0b']
  const xTickEvery = Math.max(1, Math.ceil(data.length / 5))

  const getPoints = (lineKey) => data
    .map((item, index) => ({
      value: Number(item[lineKey]),
      index,
      label: item.label,
    }))
    .filter((point) => Number.isFinite(point.value))
    .map((point) => ({
      ...point,
      x: padding.left + (data.length > 1 ? (point.index / (data.length - 1)) * plotWidth : plotWidth / 2),
      y: padding.top + plotHeight - (Math.max(0, Math.min(100, point.value)) / 100) * plotHeight,
    }))

  const toSmoothPath = (points) => {
    if (points.length < 2) return ''
    return points.reduce((path, point, index, all) => {
      if (index === 0) return `M ${point.x} ${point.y}`
      const previous = all[index - 1]
      const controlX = previous.x + (point.x - previous.x) / 2
      return `${path} C ${controlX} ${previous.y}, ${controlX} ${point.y}, ${point.x} ${point.y}`
    }, '')
  }

  return (
    <div className="teacher-svg-chart" role="img" aria-label="Multi-student line chart">
      <svg viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="xMidYMid meet">
        {[0, 25, 50, 75, 100].map((tick) => {
          const y = padding.top + plotHeight - (tick / 100) * plotHeight
          return (
            <g key={tick}>
              <line x1={padding.left} x2={width - padding.right} y1={y} y2={y} className="teacher-svg-grid" />
              <text x={padding.left - 16} y={y + 5} textAnchor="end" className="teacher-svg-axis teacher-svg-axis-y">{tick}%</text>
            </g>
          )
        })}
        <line x1={padding.left} x2={width - padding.right} y1={padding.top + plotHeight} y2={padding.top + plotHeight} className="teacher-svg-axis-line" />
        {data.map((item, index) => {
          if (index % xTickEvery !== 0 && index !== data.length - 1) return null
          const x = padding.left + (data.length > 1 ? (index / (data.length - 1)) * plotWidth : plotWidth / 2)
          return (
            <text key={`${item.label}-${index}`} x={x} y={height - 28} textAnchor="middle" className="teacher-svg-axis teacher-svg-axis-x">
              {item.label}
            </text>
          )
        })}
        {lines.map((lineKey, lineIndex) => {
          const points = getPoints(lineKey)
          const path = toSmoothPath(points)
          return (
            <g key={lineKey}>
              {points.length > 1 ? (
                <path
                  d={path}
                  fill="none"
                  stroke={colors[lineIndex % colors.length]}
                  strokeWidth="4.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="teacher-svg-line"
                />
              ) : null}
              {points.map((point) => (
                <circle
                  key={`${lineKey}-${point.index}`}
                  cx={point.x}
                  cy={point.y}
                  r="6"
                  fill={colors[lineIndex % colors.length]}
                  stroke="#fff"
                  strokeWidth="3"
                  className="teacher-svg-point"
                />
              ))}
            </g>
          )
        })}
      </svg>
      <div className="teacher-svg-legend">
        {lines.map((lineKey, index) => (
          <span key={lineKey}><i style={{ background: colors[index % colors.length] }} />{lineKey}</span>
        ))}
      </div>
    </div>
  )
}

export function TeacherAnalyticsPage() {
  const { user } = useAuth()
  const { summary, scoreDistribution, subjectMastery, multiStudentTrend, loading } = useTeacherAnalyticsData()

  const [topFailed, setTopFailed] = React.useState([])
  const [csvData, setCsvData] = React.useState([])
  
  React.useEffect(() => {
    API.get('/mcqs/teacher/analytics', { skipQueryCache: true })
      .then((res) => {
        const data = res.data || {}
        if (data.topFailed) setTopFailed(data.topFailed)
        if (data.csvData) setCsvData(data.csvData)
      })
      .catch((err) => console.error(err))
  }, [])

  const downloadCsv = () => {
    if (!csvData.length) {
      toast.error('No data to export')
      return
    }
    const headers = 'Student Name,Email,Chapter,Score,Percentage,Date\n';
    const rows = csvData.map(r => `"${r.studentName}","${r.studentEmail}","${r.chapter}","${r.score}","${r.percentage}%","${new Date(r.date).toLocaleDateString()}"`).join('\n');
    const blob = new Blob([headers + rows], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'teacher_analytics.csv';
    a.click();
  }
  const teacherSubjects = getAssignedSubjectNames(user)
  const visibleSubjectMastery = teacherSubjects.length
    ? subjectMastery.filter((item) => teacherSubjects.includes(item.subject))
    : subjectMastery
  const trendLines = multiStudentTrend.length > 0
    ? Object.keys(multiStudentTrend.reduce((merged, item) => ({ ...merged, ...item }), {})).filter((key) => key !== 'label')
    : []
  const hasDistribution = scoreDistribution.some((item) => item.count > 0)
  const hasTrend = trendLines.length > 0

  return (
    <div className="ace-page">
      <section className="ace-card ace-page-hero">
        <div className="ace-page-hero-copy">
          <div className="ace-kicker">Teacher Analytics</div>
          <h1 className="ace-page-title">Class Performance &amp; Question Insights</h1>
          <p className="ace-page-sub">Review score distributions, subject mastery, and the most missed MCQs.</p>
        </div>
        <button className="ace-btn ace-btn--emerald" type="button" onClick={downloadCsv}>
          Export Analytics to CSV
        </button>
      </section>

      {topFailed.length > 0 && (
        <section className="ace-card ace-panel">
          <div className="ace-panel-head">
            <div>
              <div className="ace-kicker">Critical Review</div>
              <h2 className="ace-panel-title">Top 5 Most Failed MCQs</h2>
            </div>
          </div>
          <div className="ace-list">
            {topFailed.map((item, index) => (
              <div key={item.id} className="ace-list-item">
                <div style={{ display: 'flex', gap: '14px', alignItems: 'center' }}>
                  <span className="ace-badge ace-badge--coral">#{index + 1}</span>
                  <strong>{item.questionText}</strong>
                </div>
                <span className="ace-badge ace-badge--coral">{item.failCount} Fails</span>
              </div>
            ))}
          </div>
        </section>
      )}

      <div className="ace-stat-grid">
        <div className="ace-card ace-stat-card ace-stat-card--emerald"><span>Class Average</span><strong>{loading ? '...' : `${summary.classAverage}%`}</strong></div>
        <div className="ace-card ace-stat-card ace-stat-card--blue"><span>Submission Rate</span><strong>{loading ? '...' : `${summary.submissionRate}%`}</strong></div>
        <div className="ace-card ace-stat-card ace-stat-card--gold"><span>Live Attendance</span><strong>{loading ? '...' : `${summary.liveAttendance}%`}</strong></div>
        <div className="ace-card ace-stat-card"><span>At Risk</span><strong>{loading ? '...' : summary.atRisk}</strong></div>
      </div>

      <div className="ace-grid-2">
        <div className="ace-card ace-panel">
          <div className="ace-panel-head"><div><div className="ace-kicker">Distribution</div><h2 className="ace-panel-title">Score distribution</h2></div></div>
          <div>
            {hasDistribution ? (
              <AceBarDistributionChart data={scoreDistribution} height={260} />
            ) : (
              <div className="ace-empty">
                <h3>No submissions yet</h3>
                <p>Score distribution will appear after students attempt your MCQ banks.</p>
              </div>
            )}
          </div>
        </div>

        <div className="ace-card ace-panel">
          <div className="ace-panel-head"><div><div className="ace-kicker">Mastery</div><h2 className="ace-panel-title">Subject mastery</h2></div></div>
          <div className="ace-progress-list">
            {visibleSubjectMastery.map((item) => (
              <div key={item.subject} className="ace-progress-row">
                <div className="ace-progress-meta">
                  <strong>{item.subject}</strong>
                  <span>{item.score}%</span>
                </div>
                <div className="ace-progress-track">
                  <div
                    className="ace-progress-fill"
                    style={{
                      width: `${Math.min(100, Math.max(0, Number(item.score) || 0))}%`,
                      background:
                        item.subject === 'Biology'
                          ? 'var(--ace-emerald)'
                          : item.subject === 'Physics'
                            ? 'var(--ace-blue)'
                            : item.subject === 'Chemistry'
                              ? 'var(--ace-gold)'
                              : '#a78bfa',
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="ace-card ace-panel">
        <div className="ace-panel-head"><div><div className="ace-kicker">Comparison</div><h2 className="ace-panel-title">Multi-student line chart</h2></div></div>
        <div>
          {hasTrend ? (
            <AceMultiSeriesLineChart data={multiStudentTrend} lines={trendLines} height={280} />
          ) : (
            <div className="ace-empty">
              <h3>No multi-student trend yet</h3>
              <p>Student comparison will appear after multiple attempts are recorded.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

export function AdminStudentsPage() {
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState('all')
  const [selectedId, setSelectedId] = useState('')
  const [savingField, setSavingField] = useState('')
  const { overview, students, loadingStudents, loadingOverview, error, updateUser } = useAdminPanelData({
    includeStudents: true,
    search,
  })

  const visibleStudents = useMemo(() => {
    return students.filter((student) => {
      if (filter === 'all') return true
      if (filter === 'active') return student.accessStatus === 'active' && student.isActive
      if (filter === 'restricted') return student.accessStatus === 'restricted' || !student.isActive
      if (filter === 'expiring') {
        if (!student.subscriptionEndDate) return false
        const expiry = new Date(student.subscriptionEndDate)
        const now = new Date()
        const weekAhead = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)
        return expiry >= now && expiry <= weekAhead
      }
      return true
    })
  }, [filter, students])

  const selectedStudent =
    visibleStudents.find((student) => student._id === selectedId) ||
    visibleStudents[0] ||
    null

  const saveStudentField = async (studentId, payload, fieldKey) => {
    try {
      setSavingField(`${studentId}:${fieldKey}`)
      await updateUser(studentId, payload)
    } finally {
      setSavingField('')
    }
  }

  return (
    <div className="ace-page">
      <div className="ace-stat-grid">
        <div className="ace-card ace-stat-card ace-stat-card--blue"><span>Total Students</span><strong>{loadingOverview ? '...' : overview.totalStudents}</strong><small>{loadingOverview ? '...' : overview.activeStudents} active accounts</small></div>
        <div className="ace-card ace-stat-card ace-stat-card--emerald"><span>Paid Access</span><strong>{loadingOverview ? '...' : overview.activeSubscriptions}</strong><small>Current active subscriptions</small></div>
        <div className="ace-card ace-stat-card ace-stat-card--gold"><span>Expiring Soon</span><strong>{loadingOverview ? '...' : overview.expiringSoon}</strong><small>Students needing renewal follow-up</small></div>
        <div className="ace-card ace-stat-card"><span>Restricted</span><strong>{loadingOverview ? '...' : overview.restrictedStudents}</strong><small>Accounts requiring admin action</small></div>
      </div>

      <div className="ace-card ace-panel">
        <div className="ace-panel-head">
          <div>
            <div className="ace-kicker">Manage Students</div>
            <h1 className="ace-panel-title">Enrollment and access control</h1>
          </div>
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
          <div className="ace-tabs">
            <button className={`ace-tab ${filter === 'all' ? 'is-active' : ''}`} onClick={() => setFilter('all')} type="button">All</button>
            <button className={`ace-tab ${filter === 'active' ? 'is-active' : ''}`} onClick={() => setFilter('active')} type="button">Active</button>
            <button className={`ace-tab ${filter === 'expiring' ? 'is-active' : ''}`} onClick={() => setFilter('expiring')} type="button">Expiring</button>
            <button className={`ace-tab ${filter === 'restricted' ? 'is-active' : ''}`} onClick={() => setFilter('restricted')} type="button">Restricted</button>
          </div>
          <input className="ace-input" style={{ maxWidth: '280px' }} id="student-search" type="text" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search by name or email" />
        </div>
        {error ? <p style={{ color: 'var(--ace-coral)', margin: 0 }}>{error}</p> : null}
      </div>

      <div className="ace-grid-split">
        <div className="ace-card ace-panel">
          <div className="ace-table-wrap">
            <table className="ace-table">
              <thead>
                <tr><th>Name</th><th>Plan</th><th>Subscription</th><th>Access</th><th>Tests</th><th>Action</th></tr>
              </thead>
              <tbody>
                {visibleStudents.map((student) => (
                  <tr key={student._id} className={selectedStudent?._id === student._id ? 'is-me' : ''} onClick={() => setSelectedId(student._id)} style={{ cursor: 'pointer' }}>
                    <td>
                      <strong>{student.firstName} {student.lastName}</strong>
                      <div style={{ fontSize: '12px', color: 'var(--ace-text-muted)' }}>{student.email}</div>
                    </td>
                    <td>
                      <select className="ace-input" style={{ minHeight: '34px', padding: '4px 8px' }} value={student.subscriptionPlan || 'free'} onChange={(event) => saveStudentField(student._id, { subscriptionPlan: event.target.value }, 'plan')}>
                        {PLAN_OPTIONS.map((option) => <option key={option} value={option}>{formatTitle(option)}</option>)}
                      </select>
                    </td>
                    <td>
                      <select className="ace-input" style={{ minHeight: '34px', padding: '4px 8px' }} value={student.subscriptionStatus || 'none'} onChange={(event) => saveStudentField(student._id, { subscriptionStatus: event.target.value }, 'subscription')}>
                        {SUBSCRIPTION_OPTIONS.map((option) => <option key={option} value={option}>{formatTitle(option)}</option>)}
                      </select>
                    </td>
                    <td>
                      <select className="ace-input" style={{ minHeight: '34px', padding: '4px 8px' }} value={student.accessStatus || 'active'} onChange={(event) => saveStudentField(student._id, { accessStatus: event.target.value }, 'access')}>
                        {ACCESS_OPTIONS.map((option) => <option key={option} value={option}>{formatTitle(option)}</option>)}
                      </select>
                    </td>
                    <td>{student.metrics?.totalTests || 0}</td>
                    <td>
                      <button
                        className="ace-btn ace-btn--glass ace-btn--sm"
                        type="button"
                        onClick={(event) => {
                          event.stopPropagation()
                          saveStudentField(student._id, { isActive: !student.isActive }, 'account')
                        }}
                        disabled={savingField === `${student._id}:account`}
                      >
                        {student.isActive ? 'Deactivate' : 'Activate'}
                      </button>
                    </td>
                  </tr>
                ))}
                {!loadingStudents && visibleStudents.length === 0 ? (
                  <tr><td colSpan="6"><div className="ace-empty"><h3>No students found</h3><p>Student accounts will appear here after registrations and payments start.</p></div></td></tr>
                ) : null}
              </tbody>
            </table>
          </div>
        </div>

        <aside className="ace-card ace-panel">
          <div className="ace-panel-head"><div><div className="ace-kicker">Student Detail</div><h2 className="ace-panel-title">{selectedStudent ? `${selectedStudent.firstName} ${selectedStudent.lastName}` : 'No student selected'}</h2></div></div>
          <div className="ace-list">
            <div className="ace-list-item"><span>Email</span><strong>{selectedStudent?.email || 'No student selected'}</strong></div>
            <div className="ace-list-item"><span>Plan</span><strong>{formatTitle(selectedStudent?.subscriptionPlan || 'free')}</strong></div>
            <div className="ace-list-item"><span>Subscription</span><strong>{formatTitle(selectedStudent?.subscriptionStatus || 'none')}</strong></div>
            <div className="ace-list-item"><span>Access</span><strong>{formatTitle(selectedStudent?.accessStatus || 'active')}</strong></div>
            <div className="ace-list-item"><span>Tests Attempted</span><strong>{selectedStudent?.metrics?.totalTests || 0}</strong></div>
            <div className="ace-list-item"><span>Average Score</span><strong>{selectedStudent?.metrics?.averageScore || 0}%</strong></div>
            <div className="ace-list-item"><span>Total Paid</span><strong>Rs {selectedStudent?.metrics?.totalPaidAmount || 0}</strong></div>
            <div className="ace-list-item"><span>Last Attempt</span><strong>{formatDate(selectedStudent?.metrics?.lastAttemptAt)}</strong></div>
            <div className="ace-list-item"><span>Plan Ends</span><strong>{formatDate(selectedStudent?.subscriptionEndDate)}</strong></div>
            <div className="ace-list-item"><span>Joined</span><strong>{formatDate(selectedStudent?.createdAt)}</strong></div>
          </div>
        </aside>
      </div>
    </div>
  )
}

const ALL_TEACHER_SUBJECTS = ['Biology', 'Chemistry', 'Physics', 'English', 'Logical Reasoning']

export function AdminTeachersPage() {
  const [teachers, setTeachers] = useState([])
  const [statusFilter, setStatusFilter] = useState('all')
  const [selectedTeacherId, setSelectedTeacherId] = useState('')
  const [draftSubjects, setDraftSubjects] = useState([])
  const [loading, setLoading] = useState(true)
  const [savingId, setSavingId] = useState('')

  const load = async () => {
    setLoading(true)
    try {
      const endpoint = statusFilter === 'pending' ? '/admin/teachers/pending' : '/admin/teachers/all'
      const res = await API.get(endpoint, {
        params: statusFilter !== 'all' && statusFilter !== 'pending' ? { status: statusFilter } : {},
        skipQueryCache: true,
      })
      const list = res.data.teachers || []
      setTeachers(list)
      setSelectedTeacherId((prev) => (list.some((t) => t._id === prev) ? prev : (list[0]?._id || '')))
    } catch (error) {
      toast.error(getUserFriendlyErrorMessage(error, 'We could not load teacher requests.'))
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
  }, [statusFilter])

  const selectedTeacher = teachers.find((t) => t._id === selectedTeacherId) || teachers[0] || null

  useEffect(() => {
    if (!selectedTeacher) {
      setDraftSubjects([])
      return
    }
    const current = Array.isArray(selectedTeacher.assignedSubjects) && selectedTeacher.assignedSubjects.length
      ? selectedTeacher.assignedSubjects
      : selectedTeacher.assignedSubject
        ? [selectedTeacher.assignedSubject]
        : []
    setDraftSubjects(current)
  }, [selectedTeacher?._id, selectedTeacher?.assignedSubject, selectedTeacher?.assignedSubjects])

  const toggleDraftSubject = (subjectName) => {
    setDraftSubjects((prev) =>
      prev.includes(subjectName)
        ? prev.filter((item) => item !== subjectName)
        : [...prev, subjectName]
    )
  }

  const saveTeacherSubjects = async (teacher) => {
    if (!draftSubjects.length) {
      toast.error('Please select at least one subject for this teacher.')
      return
    }
    setSavingId(teacher._id)
    try {
      const res = await API.patch(`/admin/teachers/${teacher._id}/subjects`, {
        assignedSubjects: draftSubjects,
      })
      const updated = res.data?.teacher
      if (updated) {
        setTeachers((prev) => prev.map((t) => (t._id === updated._id ? updated : t)))
      }
      toast.success('Teacher subject access updated.')
    } catch (error) {
      toast.error(getUserFriendlyErrorMessage(error, 'Could not update teacher subjects.'))
    } finally {
      setSavingId('')
    }
  }

  const approve = async (teacher) => {
    setSavingId(teacher._id)
    try {
      const payload = teacher._id === selectedTeacher?._id && draftSubjects.length
        ? { assignedSubjects: draftSubjects }
        : undefined
      await API.patch(`/admin/teachers/${teacher._id}/approve`, payload)
      toast.success('Teacher approved.')
      load()
    } catch (error) {
      toast.error(getUserFriendlyErrorMessage(error, 'Could not approve teacher.'))
    } finally {
      setSavingId('')
    }
  }

  const reject = async (teacher) => {
    const rejectionReason = window.prompt('Optional rejection reason:', teacher.rejectionReason || '')
    if (rejectionReason === null) return
    setSavingId(teacher._id)
    try {
      await API.patch(`/admin/teachers/${teacher._id}/reject`, { rejectionReason })
      toast.success('Teacher rejected.')
      load()
    } catch (error) {
      toast.error(getUserFriendlyErrorMessage(error, 'Could not reject teacher.'))
    } finally {
      setSavingId('')
    }
  }

  const restrict = async (teacher) => {
    const restrictionReason = window.prompt('Optional restriction reason:', teacher.rejectionReason || '')
    if (restrictionReason === null) return
    setSavingId(teacher._id)
    try {
      await API.patch(`/admin/teachers/${teacher._id}/restrict`, { restrictionReason })
      toast.success('Teacher restricted.')
      load()
    } catch (error) {
      toast.error(getUserFriendlyErrorMessage(error, 'Could not restrict teacher.'))
    } finally {
      setSavingId('')
    }
  }

  const removeTeacher = async (teacher) => {
    const confirmed = window.confirm(
      `Remove ${teacher.firstName} ${teacher.lastName} (${teacher.email})? If they sign up again with this email, they will need admin approval.`
    )
    if (!confirmed) return
    setSavingId(teacher._id)
    try {
      await API.delete(`/admin/teachers/${teacher._id}`)
      toast.success('Teacher removed.')
      if (selectedTeacherId === teacher._id) {
        setSelectedTeacherId('')
      }
      load()
    } catch (error) {
      toast.error(getUserFriendlyErrorMessage(error, 'Could not remove teacher.'))
    } finally {
      setSavingId('')
    }
  }

  const remainingSubjects = ALL_TEACHER_SUBJECTS.filter((s) => !draftSubjects.includes(s))

  return (
    <div className="ace-page">
      <div className="ace-grid-split">
        <div className="ace-card ace-panel">
          <div className="ace-panel-head">
            <div><div className="ace-kicker">Teacher Queue</div><h1 className="ace-panel-title">Teacher approvals &amp; subject access</h1></div>
            <div className="ace-tabs">
              {['all', 'pending', 'active', 'restricted', 'rejected'].map((status) => (
                <button key={status} className={`ace-tab ${statusFilter === status ? 'is-active' : ''}`} type="button" onClick={() => setStatusFilter(status)}>{formatTitle(status)}</button>
              ))}
            </div>
          </div>
          <div className="ace-list">
            {loading ? <div className="ace-empty"><div className="ace-spinner" /><p>Loading teachers...</p></div> : null}
            {!loading && teachers.map((teacher) => {
              const isSelected = selectedTeacher?._id === teacher._id
              return (
                <div
                  key={teacher._id}
                  className="ace-list-item"
                  onClick={() => setSelectedTeacherId(teacher._id)}
                  style={{
                    flexDirection: 'column',
                    alignItems: 'stretch',
                    cursor: 'pointer',
                    borderColor: isSelected ? '#004B3A' : undefined,
                    background: isSelected ? 'rgba(0, 75, 58, 0.06)' : undefined,
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '10px' }}>
                    <strong>{teacher.firstName} {teacher.lastName}</strong>
                    <span className={`ace-badge ${teacher.status === 'active' ? 'ace-badge--emerald' : teacher.status === 'rejected' || teacher.status === 'restricted' ? 'ace-badge--coral' : 'ace-badge--gold'}`}>{formatTitle(teacher.status)}</span>
                  </div>
                  <p>{teacher.email} - {formatTeacherSubjects(teacher)} - Registered {formatDate(teacher.createdAt)}</p>
                  <div className="ace-actions" onClick={(e) => e.stopPropagation()}>
                    {teacher.status === 'pending' ? (
                      <>
                        <button className="ace-btn ace-btn--emerald ace-btn--sm" type="button" disabled={savingId === teacher._id} onClick={() => approve(teacher)}>Approve</button>
                        <button className="ace-btn ace-btn--ghost ace-btn--sm" type="button" disabled={savingId === teacher._id} onClick={() => reject(teacher)}>Reject</button>
                      </>
                    ) : teacher.status === 'active' ? (
                      <>
                        <button className="ace-btn ace-btn--glass ace-btn--sm" type="button" onClick={() => setSelectedTeacherId(teacher._id)}>Manage Subjects</button>
                        <button className="ace-btn ace-btn--ghost ace-btn--sm" style={{ color: 'var(--ace-coral)', border: '1.5px solid rgba(255, 90, 54, 0.55)' }} type="button" disabled={savingId === teacher._id} onClick={() => restrict(teacher)}>Restrict</button>
                      </>
                    ) : teacher.status === 'restricted' || teacher.status === 'rejected' ? (
                      <>
                        <button className="ace-btn ace-btn--emerald ace-btn--sm" type="button" disabled={savingId === teacher._id} onClick={() => approve(teacher)}>Approve Again</button>
                        <button className="ace-btn ace-btn--ghost ace-btn--sm" style={{ color: 'var(--ace-coral)', border: '1.5px solid rgba(255, 90, 54, 0.55)' }} type="button" disabled={savingId === teacher._id} onClick={() => removeTeacher(teacher)}>Remove</button>
                      </>
                    ) : null}
                  </div>
                </div>
              )
            })}
            {!loading && teachers.length === 0 ? (
              <div className="ace-empty"><h3>No teachers yet</h3><p>Teacher accounts and approvals will appear here.</p></div>
            ) : null}
          </div>
        </div>

        <aside className="ace-card ace-panel">
          <div className="ace-panel-head"><div><div className="ace-kicker">Teacher Detail</div><h2 className="ace-panel-title">{selectedTeacher ? `${selectedTeacher.firstName} ${selectedTeacher.lastName}` : 'No teacher selected'}</h2></div></div>
          <div className="ace-list">
            <div className="ace-list-item"><span>Email</span><strong>{selectedTeacher?.email || 'No data'}</strong></div>
            <div className="ace-list-item"><span>Approval status</span><strong>{formatTitle(selectedTeacher?.status || 'No data')}</strong></div>
            <div className="ace-list-item"><span>Assigned subjects</span><strong>{formatTeacherSubjects(selectedTeacher)}</strong></div>
            <div className="ace-list-item"><span>Registered</span><strong>{formatDate(selectedTeacher?.createdAt)}</strong></div>
          </div>

          {selectedTeacher ? (
            <div style={{ display: 'grid', gap: '12px', marginTop: '8px', padding: '14px', borderRadius: '12px', border: '1px solid #cbd5e1', background: '#f8fafc' }}>
              <div>
                <div className="ace-kicker" style={{ color: '#004B3A' }}>Subject Access Manager</div>
                <p style={{ margin: '4px 0 0', fontSize: '12.5px', color: '#475569' }}>
                  Granted ({draftSubjects.length}): <strong>{draftSubjects.length ? draftSubjects.join(', ') : 'None'}</strong>
                  {' · '}
                  Left ({remainingSubjects.length}): <strong>{remainingSubjects.length ? remainingSubjects.join(', ') : 'All assigned'}</strong>
                </p>
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                {ALL_TEACHER_SUBJECTS.map((subj) => {
                  const active = draftSubjects.includes(subj)
                  return (
                    <button
                      key={subj}
                      type="button"
                      onClick={() => toggleDraftSubject(subj)}
                      style={{
                        padding: '6px 12px',
                        borderRadius: '999px',
                        fontSize: '12.5px',
                        fontWeight: 700,
                        cursor: 'pointer',
                        border: active ? '1.5px solid #004B3A' : '1.5px solid #cbd5e1',
                        background: active ? '#004B3A' : '#ffffff',
                        color: active ? '#ffffff' : '#334155',
                      }}
                    >
                      {active ? `✓ ${subj}` : `+ ${subj}`}
                    </button>
                  )
                })}
              </div>
              <button
                className="ace-btn ace-btn--emerald ace-btn--sm"
                type="button"
                disabled={savingId === selectedTeacher._id}
                onClick={() => saveTeacherSubjects(selectedTeacher)}
              >
                {savingId === selectedTeacher._id ? 'Saving...' : 'Save Subject Access'}
              </button>
            </div>
          ) : null}

          {selectedTeacher?.status === 'pending' ? (
            <button className="ace-btn ace-btn--emerald" type="button" disabled={savingId === selectedTeacher._id} onClick={() => approve(selectedTeacher)}>Approve Teacher</button>
          ) : null}
          {selectedTeacher?.status === 'active' ? (
            <button className="ace-btn ace-btn--glass" style={{ color: 'var(--ace-coral)', border: '1.5px solid rgba(255, 90, 54, 0.55)' }} type="button" disabled={savingId === selectedTeacher._id} onClick={() => restrict(selectedTeacher)}>Restrict Teacher</button>
          ) : null}
          {selectedTeacher?.status === 'restricted' || selectedTeacher?.status === 'rejected' ? (
            <>
              <button className="ace-btn ace-btn--emerald" type="button" disabled={savingId === selectedTeacher._id} onClick={() => approve(selectedTeacher)}>Approve Again</button>
              <button className="ace-btn ace-btn--glass" style={{ color: 'var(--ace-coral)', border: '1.5px solid rgba(255, 90, 54, 0.55)' }} type="button" disabled={savingId === selectedTeacher._id} onClick={() => removeTeacher(selectedTeacher)}>Remove Teacher</button>
            </>
          ) : null}
        </aside>
      </div>
    </div>
  )
}
export function AdminCoursesPage() {
  return (
    <div className="ace-page">
      <section className="ace-card ace-panel">
        <div className="ace-panel-head"><div><div className="ace-kicker">MCQ Moderation</div><h1 className="ace-panel-title">Edit chapter metadata and moderate question quality</h1></div></div>
        <div className="ace-form">
          <div className="ace-form-grid">
            <div className="ace-field"><label htmlFor="course-name">Subject</label><select className="ace-input" id="course-name" defaultValue=""><option value="">Select subject</option><option>Biology</option><option>Chemistry</option><option>Physics</option><option>English</option></select></div>
            <div className="ace-field"><label htmlFor="teacher">Assigned Teacher</label><select className="ace-input" id="teacher" defaultValue=""><option value="">Select real teacher</option></select></div>
          </div>
          <div className="ace-field"><label htmlFor="description">Moderation Notes</label><textarea className="ace-textarea" id="description" rows="6" placeholder="Add moderation notes for a real teacher upload." /></div>
          <div className="ace-toggle-row"><span>Publish toggle</span><span className="ace-toggle is-on" /></div>
          <div className="ace-actions"><button className="ace-btn ace-btn--emerald" type="button">Save Changes</button><button className="ace-btn ace-btn--glass" type="button">Archive Question</button></div>
        </div>
      </section>
    </div>
  )
}

export function AdminAnnouncementsPage() {
  return (
    <div className="ace-page">
      <section className="ace-card ace-panel">
        <div className="ace-panel-head"><div><div className="ace-kicker">Announcements</div><h1 className="ace-panel-title">Targeted broadcast composer</h1></div></div>
        <div className="ace-form">
          <div className="ace-actions">
            <span className="ace-badge ace-badge--emerald">Students</span>
            <span className="ace-badge ace-badge--blue">Teachers</span>
            <span className="ace-badge ace-badge--gold">Admins</span>
          </div>
          <div className="ace-field"><label htmlFor="announcement-title">Title</label><input className="ace-input" id="announcement-title" type="text" placeholder="Enter announcement title" /></div>
          <div className="ace-field"><label htmlFor="announcement-body">Message</label><textarea className="ace-textarea" id="announcement-body" rows="6" placeholder="Write a real announcement before publishing." /></div>
          <div className="ace-form-grid">
            <div className="ace-field"><label htmlFor="schedule">Schedule</label><input className="ace-input" id="schedule" type="datetime-local" /></div>
            <div className="ace-field"><label htmlFor="channel">Channel Mix</label><select className="ace-input" id="channel" defaultValue=""><option value="">Select channels</option><option>Push + Email + In-App</option><option>Push only</option></select></div>
          </div>
          <button className="ace-btn ace-btn--emerald" type="button">Publish Announcement</button>
        </div>
      </section>
    </div>
  )
}

export function AdminReportsPage() {
  return (
    <div className="ace-page">
      <div className="ace-grid-3">
        {['Enrollment', 'Revenue', 'Attendance', 'Performance', 'Refunds'].map((report) => (
          <div key={report} className="ace-card ace-panel">
            <div className="ace-kicker">{report}</div>
            <h2 className="ace-panel-title">{report} Report</h2>
            <p style={{ margin: 0, fontSize: '13.5px', color: 'var(--ace-text-muted)' }}>Generate PDF or CSV output for management review.</p>
            <div className="ace-actions">
              <button className="ace-btn ace-btn--emerald ace-btn--sm" type="button">Generate</button>
              <button className="ace-btn ace-btn--glass ace-btn--sm" type="button">Download CSV</button>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

export function AdminSettingsPage() {
  return (
    <div className="ace-page">
      <div className="ace-grid-2">
        <section className="ace-card ace-panel">
          <div className="ace-panel-head"><div><div className="ace-kicker">Branding</div><h2 className="ace-panel-title">Platform identity</h2></div></div>
          <div className="ace-form">
            <div className="ace-field"><label htmlFor="brand-name">Brand Name</label><input className="ace-input" id="brand-name" type="text" defaultValue="MDCAT LMS" /></div>
            <div className="ace-actions"><span className="ace-badge ace-badge--neutral">{'{{student_name}}'}</span><span className="ace-badge ace-badge--neutral">{'{{exam_date}}'}</span><span className="ace-badge ace-badge--neutral">{'{{plan_name}}'}</span></div>
          </div>
        </section>
        <section className="ace-card ace-panel">
          <div className="ace-panel-head"><div><div className="ace-kicker">Gateways</div><h2 className="ace-panel-title">API keys</h2></div></div>
          <div className="ace-form">
            <div className="ace-field"><label htmlFor="jazzcash">JazzCash Key</label><input className="ace-input" id="jazzcash" type="password" placeholder="Add real gateway key in environment variables" /></div>
            <div className="ace-field"><label htmlFor="easypaisa">EasyPaisa Key</label><input className="ace-input" id="easypaisa" type="password" placeholder="Add real gateway key in environment variables" /></div>
            <div className="ace-toggle-row"><div><strong>Maintenance Mode</strong><p>Temporarily limit platform access.</p></div><span className="ace-toggle" /></div>
          </div>
        </section>
      </div>
    </div>
  )
}

export function SuperAdminAdminsPage() {
  return (
    <div className="workspace-page animate-fade-up">
      <div className="workspace-card">
        <div className="workspace-card-head"><div><div className="label-xs">Manage Admins</div><h2 className="workspace-card-title">Roles and permission matrix</h2></div><button className="btn btn-primary" type="button">Invite Admin</button></div>
        <div className="workspace-card-body">
          <table className="simple-table matrix-table">
            <thead><tr><th>Permission</th><th>Student</th><th>Teacher</th><th>Admin</th></tr></thead>
            <tbody>
              {permissionMatrix.map((row) => (
                <tr key={row[0]}>{row.map((cell) => <td key={cell}>{cell}</td>)}</tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}

export function SuperAdminSettingsPage() {
  return (
    <div className="workspace-page animate-fade-up">
      <div className="workspace-card">
        <div className="workspace-card-head"><div><div className="label-xs">Platform Settings</div><h2 className="workspace-card-title">Feature flags, backups, and role permissions</h2></div></div>
        <div className="workspace-card-body form-shell">
          <div className="maintenance-toggle"><div><strong>Global Maintenance Mode</strong><p>Large red toggle for scheduled downtime and incident response.</p></div><span className="toggle toggle--on" /></div>
          <div className="settings-grid">
            <div className="workspace-card"><div className="workspace-card-body"><strong>Backup / Restore</strong><p>Nightly snapshot retention: 30 days.</p><button className="btn btn-secondary btn-sm" type="button">Run Backup</button></div></div>
            <div className="workspace-card"><div className="workspace-card-body"><strong>API Key Rotation</strong><p>Rotate gateway and internal service secrets.</p><button className="btn btn-danger btn-sm" type="button">Rotate Keys</button></div></div>
          </div>
        </div>
      </div>
    </div>
  )
}

export function SuperAdminLogsPage() {
  return (
    <div className="workspace-page animate-fade-up">
      <div className="workspace-section-grid">
        <div className="workspace-card">
          <div className="workspace-card-head"><div><div className="label-xs">Error Rate</div><h2 className="workspace-card-title">Area chart</h2></div></div>
          <div className="workspace-card-body chart-panel">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={[{ hour: '18:00', errors: 2 }, { hour: '19:00', errors: 4 }, { hour: '20:00', errors: 7 }, { hour: '21:00', errors: 3 }]}>
                <defs><linearGradient id="logArea" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#ff6b6b" stopOpacity={0.3} /><stop offset="100%" stopColor="#ff6b6b" stopOpacity={0.03} /></linearGradient></defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(108,71,255,0.08)" />
                <XAxis dataKey="hour" axisLine={false} tickLine={false} />
                <YAxis axisLine={false} tickLine={false} />
                <Tooltip />
                <Area type="monotone" dataKey="errors" stroke="#ff6b6b" fill="url(#logArea)" strokeWidth={3} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
        <div className="workspace-card">
          <div className="workspace-card-head"><div><div className="label-xs">Filters</div><h3 className="workspace-card-title">Severity</h3></div></div>
          <div className="workspace-card-body filter-pills">
            <button className="filter-pill filter-pill--active" type="button">All</button>
            <button className="filter-pill" type="button">Critical</button>
            <button className="filter-pill" type="button">Warning</button>
            <button className="filter-pill" type="button">Info</button>
          </div>
        </div>
      </div>

      <div className="workspace-card">
        <div className="workspace-card-head"><div><div className="label-xs">Logs</div><h2 className="workspace-card-title">System log stream</h2></div><button className="btn btn-secondary btn-sm" type="button">Export CSV</button></div>
        <div className="workspace-card-body list-stack">
          {superAdminLogs.map((log) => (
            <div key={log.message} className="log-row">
              <span className={`severity-badge ${log.severity === 'Critical' ? 'severity-badge--critical' : log.severity === 'Warning' ? 'severity-badge--warning' : 'severity-badge--info'}`}>{log.severity}</span>
              <div>
                <strong>{log.service}</strong>
                <div className="log-text">{log.message}</div>
                <small>{log.time}</small>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

export function SuperAdminDangerZonePage() {
  return (
    <div className="workspace-page animate-fade-up">
      <div className="danger-banner">
        <strong>Danger Zone:</strong>
        <span>These actions can affect every user, every course, or the full billing system.</span>
      </div>
      <div className="danger-grid">
        {['Force logout all sessions', 'Disable payment gateway', 'Restore full backup'].map((action) => (
          <div key={action} className="danger-card">
            <h3 className="workspace-card-title">{action}</h3>
            <p>Mandatory checkbox and type-to-confirm flow required before execution.</p>
            <div className="inline-actions">
              <label><input type="checkbox" /> I understand the impact</label>
            </div>
            <div className="floating-field" style={{ marginTop: '16px' }}><label htmlFor={action}>Type CONFIRM</label><input id={action} type="text" defaultValue="" /></div>
            <button className="btn btn-danger" style={{ marginTop: '16px' }} type="button">Open Confirm Modal</button>
          </div>
        ))}
      </div>
    </div>
  )
}

export function SuperAdminPaymentsPage() {
  return (
    <div className="workspace-page animate-fade-up">
      <div className="workspace-columns-3">
        <div className="pricing-card"><div className="label-xs">Master Gateway Control</div><h3 className="workspace-card-title">No gateway data</h3><p>Real payment route health will appear after integration.</p></div>
        <div className="pricing-card"><div className="label-xs">Payout Management</div><h3 className="workspace-card-title">Rs 0 pending</h3><p>Teacher settlements will appear after real revenue starts.</p></div>
        <div className="pricing-card"><div className="label-xs">Refund Escalations</div><h3 className="workspace-card-title">0 open</h3><p>Refund rows will appear after real transactions.</p></div>
      </div>

      <div className="workspace-card">
        <div className="workspace-card-head"><div><div className="label-xs">Transactions</div><h3 className="workspace-card-title">All gateway activity</h3></div></div>
        <div className="workspace-card-body">
          <table className="simple-table">
            <thead><tr><th>Student</th><th>Amount</th><th>Method</th><th>Status</th><th>Date</th></tr></thead>
            <tbody>
              {adminTransactions.map((row) => (
                <tr key={`${row.student}-${row.date}-super`}>
                  <td>{row.student}</td>
                  <td>{row.amount}</td>
                  <td>{row.method}</td>
                  <td>{row.status}</td>
                  <td>{row.date}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}

export function SuperAdminAnnouncementsPage() {
  return (
    <div className="workspace-page animate-fade-up">
      <div className="danger-banner">
        <strong>Emergency Alert:</strong>
        <span>Forced push notification and red banner style for platform-wide incidents.</span>
      </div>
      <section className="workspace-card">
        <div className="workspace-card-head"><div><div className="label-xs">Platform-wide Broadcast</div><h2 className="workspace-card-title">Cross-role announcement composer</h2></div></div>
        <div className="workspace-card-body form-shell">
          <div className="chip-list"><span className="variable-chip">Students</span><span className="variable-chip">Teachers</span><span className="variable-chip">Admins</span><span className="variable-chip">Emergency Alert</span></div>
          <div className="floating-field"><label htmlFor="sa-title">Title</label><input id="sa-title" type="text" placeholder="Enter platform-wide alert title" /></div>
          <div className="floating-field"><label htmlFor="sa-body">Message</label><textarea id="sa-body" rows="6" placeholder="Write a real emergency announcement before sending." /></div>
          <button className="btn btn-danger" type="button">Send Emergency Alert</button>
        </div>
      </section>
    </div>
  )
}

export function AdminActivityPage() {
  const [activeView, setActiveView] = useState('overview') // overview | users | feed | submissions
  const [range, setRange] = useState('today')
  const [granularity, setGranularity] = useState('day') // day | week | month
  const [roleFilter, setRoleFilter] = useState('all')
  const [categoryFilter, setCategoryFilter] = useState('all')
  const [subject, setSubject] = useState('all')
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [feedPage, setFeedPage] = useState(1)

  const [analyticsLoading, setAnalyticsLoading] = useState(true)
  const [analytics, setAnalytics] = useState({
    distinctSummary: { today: 0, yesterday: 0, week: 0, month: 0, total: 0 },
    rangeStats: { distinctInRange: 0, pageViews: 0, timeSpentSeconds: 0, mcqsSolved: 0, teacherActions: 0 },
    timeline: [],
    topPages: [],
    userSummaries: [],
    events: [],
    pagination: { page: 1, limit: 30, total: 0, pages: 1 },
  })

  const [loading, setLoading] = useState(true)
  const [data, setData] = useState({
    stats: {
      activeStudentsToday: 0,
      activeStudentsWeek: 0,
      testsToday: 0,
      totalRegistered: 0,
      registeredToday: 0,
    },
    activities: [],
    pagination: { page: 1, limit: 25, total: 0, pages: 1 },
  })

  // Student drill-down state
  const [selectedStudentId, setSelectedStudentId] = useState(null)
  const [studentDetail, setStudentDetail] = useState(null)
  const [loadingDetail, setLoadingDetail] = useState(false)

  // Full user/teacher/visitor timeline modal state
  const [selectedUserKey, setSelectedUserKey] = useState(null)
  const [userTimeline, setUserTimeline] = useState(null)
  const [loadingUserTimeline, setLoadingUserTimeline] = useState(false)

  const fetchAnalytics = async () => {
    try {
      setAnalyticsLoading(true)
      const res = await API.get('/admin/activity-analytics', {
        params: {
          range,
          granularity,
          role: roleFilter,
          category: categoryFilter,
          search: search.trim() || undefined,
          page: feedPage,
          limit: 30,
        },
        skipQueryCache: true,
      })
      if (res.data?.success) {
        setAnalytics(res.data)
      }
    } catch (err) {
      toast.error(getUserFriendlyErrorMessage(err, 'Could not fetch site activity analytics.'))
    } finally {
      setAnalyticsLoading(false)
    }
  }

  const fetchActivity = async () => {
    try {
      setLoading(true)
      const res = await API.get('/admin/student-activity', {
        params: {
          page,
          limit: 25,
          range,
          subject,
          search: search.trim() || undefined,
        },
        skipQueryCache: true,
      })
      if (res.data?.success) {
        setData(res.data)
      }
    } catch (err) {
      toast.error(getUserFriendlyErrorMessage(err, 'Could not fetch student activity.'))
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchAnalytics()
  }, [range, granularity, roleFilter, categoryFilter, feedPage])

  useEffect(() => {
    fetchActivity()
  }, [page, range, subject])

  useEffect(() => {
    const timer = setTimeout(() => {
      setPage(1)
      setFeedPage(1)
      fetchAnalytics()
      fetchActivity()
    }, 400)
    return () => clearTimeout(timer)
  }, [search])

  const openStudentDetail = async (studentId) => {
    if (!studentId) return
    setSelectedStudentId(studentId)
    setLoadingDetail(true)
    try {
      const res = await API.get(`/admin/students/${studentId}/activity`)
      if (res.data?.success) {
        setStudentDetail(res.data)
      }
    } catch (err) {
      toast.error(getUserFriendlyErrorMessage(err, 'Failed to load student activity details.'))
    } finally {
      setLoadingDetail(false)
    }
  }

  const closeStudentDetail = () => {
    setSelectedStudentId(null)
    setStudentDetail(null)
  }

  const openUserTimeline = async (key) => {
    if (!key) return
    setSelectedUserKey(key)
    setLoadingUserTimeline(true)
    try {
      const res = await API.get(`/admin/activity-user/${encodeURIComponent(key)}`, { skipQueryCache: true })
      if (res.data?.success) {
        setUserTimeline(res.data)
      }
    } catch (err) {
      toast.error(getUserFriendlyErrorMessage(err, 'Failed to load user timeline.'))
    } finally {
      setLoadingUserTimeline(false)
    }
  }

  const closeUserTimeline = () => {
    setSelectedUserKey(null)
    setUserTimeline(null)
  }

  const stats = data.stats || data.metrics || {}
  const activities = data.activities || []
  const pagination = data.pagination || {}
  const distinctSummary = analytics.distinctSummary || {}
  const rangeStats = analytics.rangeStats || {}
  const feedPagination = analytics.pagination || {}

  const formatDateTime = (value) => {
    if (!value) return 'N/A'
    const d = new Date(value)
    if (Number.isNaN(d.getTime())) return 'N/A'
    return d.toLocaleString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    })
  }

  const formatDuration = (seconds) => {
    const total = Math.round(Number(seconds) || 0)
    if (total <= 0) return '0s'
    const hrs = Math.floor(total / 3600)
    const mins = Math.floor((total % 3600) / 60)
    const secs = total % 60
    if (hrs > 0) return `${hrs}h ${mins}m`
    if (mins > 0) return `${mins}m ${secs}s`
    return `${secs}s`
  }

  const roleBadgeClass = (role) => {
    if (role === 'teacher') return 'ace-badge--gold'
    if (role === 'student') return 'ace-badge--emerald'
    if (role === 'admin') return 'ace-badge--blue'
    return 'ace-badge--neutral'
  }

  return (
    <div className="ace-page">
      <div className="ace-stat-grid">
        <div className="ace-card ace-stat-card ace-stat-card--blue">
          <span>Distinct Visitors Today</span>
          <strong>{analyticsLoading && !analytics.timeline.length ? '...' : distinctSummary.today || 0}</strong>
          <small>Yesterday: {distinctSummary.yesterday || 0} &bull; Active Students: {stats.activeStudentsToday || 0}</small>
        </div>

        <div className="ace-card ace-stat-card ace-stat-card--emerald">
          <span>Distinct Users (7d / 30d)</span>
          <strong>{distinctSummary.week || 0} / {distinctSummary.month || 0}</strong>
          <small>All-time distinct tracked: {distinctSummary.total || 0}</small>
        </div>

        <div className="ace-card ace-stat-card ace-stat-card--gold">
          <span>MCQs Solved ({range})</span>
          <strong>{rangeStats.mcqsSolved || 0}</strong>
          <small>Time on site: {formatDuration(rangeStats.timeSpentSeconds)} &bull; Tests today: {stats.testsToday || 0}</small>
        </div>

        <div className="ace-card ace-stat-card">
          <span>Page Visits &amp; Teacher Actions</span>
          <strong>{rangeStats.pageViews || 0} / {rangeStats.teacherActions || 0}</strong>
          <small>Registered: {stats.totalRegistered || 0} (+{stats.registeredToday || 0} today)</small>
        </div>
      </div>

      <div className="ace-card ace-panel">
        <div className="ace-panel-head">
          <div>
            <div className="ace-kicker">Complete Website, Student &amp; Teacher Audit</div>
            <h1 className="ace-panel-title">Real-Time Activity, Visits &amp; Time Tracking</h1>
          </div>
          <button
            className="ace-btn ace-btn--glass ace-btn--sm"
            onClick={() => { fetchAnalytics(); fetchActivity() }}
            disabled={analyticsLoading || loading}
            type="button"
          >
            {analyticsLoading || loading ? 'Refreshing...' : 'Refresh All'}
          </button>
        </div>

        <div
          style={{
            background: '#f0fdf4',
            border: '1.5px solid #86efac',
            borderRadius: 14,
            padding: '10px 12px',
            marginBottom: 12,
          }}
        >
          <div className="ace-tabs">
            {[
              { key: 'overview', label: 'Daily / Weekly / Monthly & Top Pages' },
              { key: 'users', label: `Users & Teachers (${analytics.userSummaries?.length || 0})` },
              { key: 'feed', label: `Live Minor Activity (${feedPagination.total || 0})` },
              { key: 'submissions', label: `MCQ Test Submissions (${pagination.total || 0})` },
            ].map((tab) => (
              <button
                key={tab.key}
                className={`ace-tab ${activeView === tab.key ? 'is-active' : ''}`}
                onClick={() => setActiveView(tab.key)}
                type="button"
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            gap: 12,
            alignItems: 'center',
            justifyContent: 'space-between',
            background: '#f8fafc',
            border: '1.5px solid #cbd5e1',
            borderRadius: 14,
            padding: '12px 14px',
          }}
        >
          <div className="ace-tabs">
            {[
              { key: 'today', label: 'Today' },
              { key: 'yesterday', label: 'Yesterday' },
              { key: '7d', label: 'Last 7 Days' },
              { key: '30d', label: 'Last 30 Days' },
              { key: 'all', label: 'All Time' },
            ].map((item) => (
              <button
                key={item.key}
                className={`ace-tab ${range === item.key ? 'is-active' : ''}`}
                onClick={() => { setRange(item.key); setPage(1); setFeedPage(1) }}
                type="button"
              >
                {item.label}
              </button>
            ))}
          </div>

          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
            {activeView !== 'submissions' ? (
              <>
                <select
                  className="ace-input"
                  style={{ width: 'auto', minWidth: '140px', border: '1.5px solid #94a3b8', background: '#ffffff' }}
                  value={roleFilter}
                  onChange={(e) => { setRoleFilter(e.target.value); setFeedPage(1) }}
                >
                  <option value="all">All Roles</option>
                  <option value="student">Students</option>
                  <option value="teacher">Teachers</option>
                  <option value="guest">Guests</option>
                  <option value="admin">Admins</option>
                </select>

                <select
                  className="ace-input"
                  style={{ width: 'auto', minWidth: '165px', border: '1.5px solid #94a3b8', background: '#ffffff' }}
                  value={categoryFilter}
                  onChange={(e) => { setCategoryFilter(e.target.value); setFeedPage(1) }}
                >
                  <option value="all">All Activities</option>
                  <option value="page_view">Page Visits</option>
                  <option value="mcq_practice">MCQ Practice</option>
                  <option value="teacher_action">Teacher Actions</option>
                  <option value="auth">Logins &amp; Signups</option>
                  <option value="flashcard">Flashcards</option>
                  <option value="report">MCQ Reports</option>
                </select>
              </>
            ) : (
              <select
                className="ace-input"
                style={{ width: 'auto', minWidth: '180px', border: '1.5px solid #94a3b8', background: '#ffffff' }}
                value={subject}
                onChange={(e) => { setSubject(e.target.value); setPage(1) }}
              >
                <option value="all">All Subjects</option>
                <option value="biology">Biology</option>
                <option value="chemistry">Chemistry</option>
                <option value="physics">Physics</option>
                <option value="english">English</option>
                <option value="flp">Full Length Papers (FLPs)</option>
                <option value="past_paper">Past Papers</option>
              </select>
            )}

            <input
              className="ace-input"
              style={{ minWidth: 230, width: 'auto', border: '1.5px solid #94a3b8', background: '#ffffff' }}
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search user, email, page, action..."
            />
          </div>
        </div>

        {activeView === 'overview' && (
          <div style={{ display: 'grid', gap: 20, marginTop: 16 }}>
            <div style={{ border: '1.5px solid #86efac', borderRadius: 14, overflow: 'hidden', background: '#ffffff' }}>
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  flexWrap: 'wrap',
                  gap: 8,
                  padding: '12px 16px',
                  background: 'linear-gradient(90deg, #ecfdf5 0%, #f8fafc 100%)',
                  borderBottom: '1.5px solid #bbf7d0',
                }}
              >
                <h3 style={{ margin: 0, fontSize: 16, color: '#064e3b' }}>Distinct Users &amp; Activity by {granularity === 'day' ? 'Day' : granularity === 'week' ? 'Week' : 'Month'}</h3>
                <div className="ace-tabs">
                  {[
                    { key: 'day', label: 'Daily' },
                    { key: 'week', label: 'Weekly' },
                    { key: 'month', label: 'Monthly' },
                  ].map((g) => (
                    <button
                      key={g.key}
                      className={`ace-tab ${granularity === g.key ? 'is-active' : ''}`}
                      onClick={() => setGranularity(g.key)}
                      type="button"
                    >
                      {g.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="ace-table-wrap" style={{ border: 'none', borderRadius: 0 }}>
                <table className="ace-table">
                  <thead>
                    <tr style={{ background: '#f0fdf4' }}>
                      <th>Period</th>
                      <th>Distinct Users</th>
                      <th>Registered</th>
                      <th>Page Visits</th>
                      <th>MCQs Solved</th>
                      <th>Time Spent</th>
                      <th>Teacher Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {analytics.timeline.length === 0 ? (
                      <tr><td colSpan={7} style={{ textAlign: 'center', color: 'var(--ace-text-muted)' }}>No activity recorded for this range yet.</td></tr>
                    ) : analytics.timeline.map((row) => (
                      <tr key={row.period}>
                        <td><strong>{row.period}</strong></td>
                        <td><span className="ace-badge ace-badge--blue">{row.distinctUsers}</span></td>
                        <td>{row.registeredUsers}</td>
                        <td>{row.pageViews}</td>
                        <td><strong>{row.mcqsSolved}</strong></td>
                        <td>{formatDuration(row.timeSpentSeconds)}</td>
                        <td>{row.teacherActions}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div style={{ border: '1.5px solid #93c5fd', borderRadius: 14, overflow: 'hidden', background: '#ffffff' }}>
              <div
                style={{
                  padding: '12px 16px',
                  background: 'linear-gradient(90deg, #eff6ff 0%, #f8fafc 100%)',
                  borderBottom: '1.5px solid #bfdbfe',
                }}
              >
                <h3 style={{ margin: 0, fontSize: 16, color: '#1e3a8a' }}>Most Visited Pages</h3>
              </div>
              <div className="ace-table-wrap" style={{ border: 'none', borderRadius: 0 }}>
                <table className="ace-table">
                  <thead>
                    <tr style={{ background: '#eff6ff' }}>
                      <th>Page URL</th>
                      <th>Visits</th>
                      <th>Distinct Visitors</th>
                      <th>Total Time Spent</th>
                      <th>MCQs Solved</th>
                    </tr>
                  </thead>
                  <tbody>
                    {analytics.topPages.length === 0 ? (
                      <tr><td colSpan={5} style={{ textAlign: 'center', color: 'var(--ace-text-muted)' }}>No page visits recorded for this range yet.</td></tr>
                    ) : analytics.topPages.map((pg) => (
                      <tr key={pg.path}>
                        <td><code style={{ fontSize: 12.5 }}>{pg.path}</code></td>
                        <td><strong>{pg.visits}</strong></td>
                        <td>{pg.distinctUsers}</td>
                        <td>{formatDuration(pg.totalTimeSeconds)}</td>
                        <td>{pg.mcqsSolved}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {activeView === 'users' && (
          <div style={{ border: '1.5px solid #fcd34d', borderRadius: 14, overflow: 'hidden', background: '#ffffff', marginTop: 16 }}>
            <div style={{ padding: '12px 16px', background: 'linear-gradient(90deg, #fefce8 0%, #f8fafc 100%)', borderBottom: '1.5px solid #fde68a' }}>
              <h3 style={{ margin: 0, fontSize: 16, color: '#78350f' }}>Users &amp; Teachers Activity Summary (Click any row for full timeline)</h3>
            </div>
            <div className="ace-table-wrap" style={{ border: 'none', borderRadius: 0 }}>
              <table className="ace-table">
                <thead>
                  <tr style={{ background: '#fefce8' }}>
                    <th>User / Visitor</th>
                    <th>Role</th>
                    <th>Page Visits</th>
                    <th>MCQs Solved</th>
                    <th>Time Spent</th>
                    <th>Teacher Actions</th>
                    <th>Last Page &amp; Action</th>
                    <th>Last Active</th>
                  </tr>
                </thead>
                <tbody>
                  {analytics.userSummaries.length === 0 ? (
                    <tr><td colSpan={8} style={{ textAlign: 'center', color: 'var(--ace-text-muted)' }}>No user activity recorded for this range yet.</td></tr>
                  ) : analytics.userSummaries.map((u) => (
                    <tr key={u._id} style={{ cursor: 'pointer' }} onClick={() => openUserTimeline(u._id)}>
                      <td>
                        <strong style={{ color: 'var(--ace-blue)', textDecoration: 'underline' }}>
                          {u.userName || (u.role === 'guest' ? `Guest (${String(u.visitorId || '').slice(0, 8)})` : 'User')}
                        </strong>
                        {u.userEmail ? <div style={{ fontSize: 12, color: 'var(--ace-text-muted)' }}>{u.userEmail}</div> : null}
                      </td>
                      <td><span className={`ace-badge ${roleBadgeClass(u.role)}`} style={{ textTransform: 'capitalize' }}>{u.role}</span></td>
                      <td>{u.pageViews}</td>
                      <td><strong>{u.mcqsSolved}</strong></td>
                      <td>{formatDuration(u.timeSpentSeconds)}</td>
                      <td>{u.teacherActions}</td>
                      <td>
                        <div style={{ fontSize: 12.5 }}>{u.lastPath || '-'}</div>
                        <small style={{ color: 'var(--ace-text-muted)' }}>{u.lastAction || ''}</small>
                      </td>
                      <td style={{ fontSize: 12.5 }}>{formatDateTime(u.lastActiveAt)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {activeView === 'feed' && (
          <div style={{ border: '1.5px solid #cbd5e1', borderRadius: 14, overflow: 'hidden', background: '#ffffff', marginTop: 16 }}>
            <div style={{ padding: '12px 16px', background: 'linear-gradient(90deg, #f1f5f9 0%, #f8fafc 100%)', borderBottom: '1.5px solid #cbd5e1' }}>
              <h3 style={{ margin: 0, fontSize: 16, color: '#0f172a' }}>Live Minor Activity Feed</h3>
            </div>
            <div className="ace-table-wrap" style={{ border: 'none', borderRadius: 0 }}>
              <table className="ace-table">
                <thead>
                  <tr style={{ background: '#f1f5f9' }}>
                    <th>Time</th>
                    <th>User / Visitor</th>
                    <th>Role</th>
                    <th>Category</th>
                    <th>Activity Details</th>
                    <th>Page</th>
                    <th>MCQs</th>
                  </tr>
                </thead>
                <tbody>
                  {analytics.events.length === 0 ? (
                    <tr><td colSpan={7} style={{ textAlign: 'center', color: 'var(--ace-text-muted)' }}>No events found for this filter.</td></tr>
                  ) : analytics.events.map((ev) => (
                    <tr key={ev._id}>
                      <td style={{ fontSize: 12.5, whiteSpace: 'nowrap' }}>{formatDateTime(ev.createdAt)}</td>
                      <td>
                        <button
                          type="button"
                          onClick={() => openUserTimeline(ev.userId ? `u:${ev.userId}` : `v:${ev.visitorId}`)}
                          style={{
                            background: 'none',
                            border: 'none',
                            padding: 0,
                            textAlign: 'left',
                            cursor: 'pointer',
                            color: 'var(--ace-blue)',
                            fontWeight: 700,
                            fontSize: '13.5px',
                            textDecoration: 'underline',
                          }}
                          title="Click to view full user timeline"
                        >
                          {ev.userName || `Guest (${String(ev.visitorId || '').slice(0, 8)})`}
                        </button>
                        {ev.userEmail ? <div style={{ fontSize: 11.5, color: 'var(--ace-text-muted)' }}>{ev.userEmail}</div> : null}
                      </td>
                      <td><span className={`ace-badge ${roleBadgeClass(ev.role)}`} style={{ textTransform: 'capitalize' }}>{ev.role}</span></td>
                      <td><span className="ace-badge ace-badge--neutral">{ev.category}</span></td>
                      <td style={{ fontSize: 13 }}>{ev.details || ev.action}</td>
                      <td><code style={{ fontSize: 12 }}>{ev.path || '-'}</code></td>
                      <td>{ev.mcqsSolved > 0 ? <strong>{ev.mcqsSolved}</strong> : '-'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {feedPagination.pages > 1 ? (
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px 16px', borderTop: '1px solid #e2e8f0', background: '#f8fafc' }}>
                <span style={{ fontSize: '13px', color: 'var(--ace-text-muted)' }}>
                  Page {feedPagination.page} of {feedPagination.pages} ({feedPagination.total} events)
                </span>
                <div className="ace-actions">
                  <button className="ace-btn ace-btn--glass ace-btn--sm" disabled={feedPage <= 1} onClick={() => setFeedPage((p) => Math.max(1, p - 1))} type="button">Previous</button>
                  <button className="ace-btn ace-btn--glass ace-btn--sm" disabled={feedPage >= feedPagination.pages} onClick={() => setFeedPage((p) => p + 1)} type="button">Next</button>
                </div>
              </div>
            ) : null}
          </div>
        )}

        {activeView === 'submissions' && (
          <>
        {loading && !activities.length ? (
          <div className="ace-empty">
            <div className="ace-spinner" />
            <p>Loading activity logs...</p>
          </div>
        ) : activities.length === 0 ? (
          <div className="ace-empty">
            <h3>No activity records found</h3>
            <p>
              {range === 'today' ? 'No students have submitted tests yet today.' : 'Try changing the date range or search query.'}
            </p>
          </div>
        ) : (
          <div className="ace-table-wrap">
            <table className="ace-table">
              <thead>
                <tr>
                  <th>Date &amp; Time</th>
                  <th>Student Name &amp; Email</th>
                  <th>Subject</th>
                  <th>Chapter / Topic</th>
                  <th>Score / MCQs</th>
                  <th>Accuracy</th>
                  <th>Duration</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {activities.map((item) => {
                  const pct = Math.round(item.percentage || item.accuracy || 0)
                  const badgeClass = pct >= 70 ? 'ace-badge--emerald' : pct >= 50 ? 'ace-badge--gold' : 'ace-badge--coral'
                  return (
                    <tr key={item._id || item.id}>
                      <td style={{ whiteSpace: 'nowrap' }}>
                        <strong>{formatDateTime(item.submittedAt || item.timestamp)}</strong>
                      </td>
                      <td>
                        <strong>
                          {item.studentName || `${item.student?.firstName || ''} ${item.student?.lastName || ''}`.trim() || item.studentEmail || item.student?.email || 'Student'}
                        </strong>
                        <div style={{ fontSize: '12px', color: 'var(--ace-text-muted)' }}>
                          {item.studentEmail || item.student?.email || 'N/A'}
                        </div>
                        {(item.studentCreatedAt || item.student?.createdAt) ? (
                          <div style={{ fontSize: '11.5px', color: 'var(--ace-text-subtle)' }}>
                            Joined: {formatDate(item.studentCreatedAt || item.student?.createdAt)}
                          </div>
                        ) : null}
                      </td>
                      <td>
                        <span className="ace-badge ace-badge--blue" style={{ textTransform: 'capitalize' }}>
                          {item.subject || item.course?.category || 'General'}
                        </span>
                      </td>
                      <td>
                        <div style={{ maxWidth: 220, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }} title={item.chapterName || item.topic || 'General Practice'}>
                          <strong>{item.chapterName || item.topic || 'General Practice'}</strong>
                        </div>
                      </td>
                      <td>
                        {item.finalScore ?? item.score ?? 0} / {item.totalQuestions || 0}
                      </td>
                      <td>
                        <span className={`ace-badge ${badgeClass}`}>
                          {pct}%
                        </span>
                      </td>
                      <td style={{ color: 'var(--ace-text-muted)' }}>
                        {formatDuration(item.timeSpentSeconds)}
                      </td>
                      <td>
                        <button
                          className="ace-btn ace-btn--glass ace-btn--sm"
                          onClick={() => openStudentDetail(item.studentId || item.student?._id || item._id)}
                          type="button"
                        >
                          Full Timeline
                        </button>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}

        {pagination.pages > 1 ? (
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: 12, borderTop: '1px solid var(--ace-border-subtle)' }}>
            <span style={{ fontSize: '13px', color: 'var(--ace-text-muted)' }}>
              Showing page {pagination.page} of {pagination.pages} ({pagination.total} total submissions)
            </span>
            <div className="ace-actions">
              <button
                className="ace-btn ace-btn--glass ace-btn--sm"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                type="button"
              >
                Previous
              </button>
              <button
                className="ace-btn ace-btn--glass ace-btn--sm"
                disabled={page >= pagination.pages}
                onClick={() => setPage((p) => p + 1)}
                type="button"
              >
                Next
              </button>
            </div>
          </div>
        ) : null}
          </>
        )}
      </div>

      {selectedUserKey ? (
        <div className="ace-modal-backdrop" onClick={closeUserTimeline}>
          <div className="ace-modal-card" style={{ maxWidth: 840 }} onClick={(e) => e.stopPropagation()}>
            <div className="ace-modal-head">
              <div>
                <div className="ace-kicker">Complete User / Teacher Timeline</div>
                <h3>{userTimeline?.summary?.userName || 'Visitor Activity'}</h3>
                <p style={{ margin: '4px 0 0', color: 'var(--ace-text-muted)', fontSize: '13px' }}>
                  {userTimeline?.summary?.userEmail || ''} {userTimeline?.summary?.role ? `• Role: ${userTimeline.summary.role}` : ''}
                </p>
              </div>
              <button className="ace-btn ace-btn--ghost ace-btn--sm" onClick={closeUserTimeline} type="button">
                Close
              </button>
            </div>

            {loadingUserTimeline ? (
              <div className="ace-empty">
                <div className="ace-spinner" />
                <p>Loading timeline...</p>
              </div>
            ) : userTimeline ? (
              <div style={{ display: 'grid', gap: 16 }}>
                <div className="ace-stat-grid">
                  <div className="ace-card ace-stat-card ace-stat-card--blue">
                    <span>Pages Visited</span>
                    <strong>{userTimeline.summary?.pageViews || 0}</strong>
                  </div>
                  <div className="ace-card ace-stat-card ace-stat-card--emerald">
                    <span>Total Time Spent</span>
                    <strong>{formatDuration(userTimeline.summary?.timeSpentSeconds)}</strong>
                  </div>
                  <div className="ace-card ace-stat-card ace-stat-card--gold">
                    <span>MCQs Solved</span>
                    <strong>{userTimeline.summary?.mcqsSolved || 0}</strong>
                  </div>
                  <div className="ace-card ace-stat-card">
                    <span>Teacher Actions</span>
                    <strong>{userTimeline.summary?.teacherActions || 0}</strong>
                  </div>
                </div>

                {userTimeline.pageBreakdown?.length ? (
                  <div>
                    <h4 style={{ margin: '0 0 8px', fontSize: 14 }}>Pages Visited &amp; Time Per Page</h4>
                    <div className="ace-table-wrap" style={{ maxHeight: 200, overflowY: 'auto' }}>
                      <table className="ace-table">
                        <thead>
                          <tr>
                            <th>Page</th>
                            <th>Visits</th>
                            <th>Time Spent</th>
                            <th>MCQs</th>
                          </tr>
                        </thead>
                        <tbody>
                          {userTimeline.pageBreakdown.map((p) => (
                            <tr key={p.path}>
                              <td><code style={{ fontSize: 12 }}>{p.path}</code></td>
                              <td>{p.visits}</td>
                              <td>{formatDuration(p.timeSpentSeconds)}</td>
                              <td>{p.mcqsSolved}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                ) : null}

                <div>
                  <h4 style={{ margin: '0 0 8px', fontSize: 14 }}>Recent Activity Log ({userTimeline.events?.length || 0})</h4>
                  <div className="ace-list" style={{ maxHeight: 260, overflowY: 'auto' }}>
                    {(userTimeline.events || []).map((ev) => (
                      <div key={ev._id} className="ace-list-item">
                        <div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                            <span className="ace-badge ace-badge--neutral">{ev.category}</span>
                            <strong>{ev.details || ev.action}</strong>
                          </div>
                          <small>{formatDateTime(ev.createdAt)} &bull; <code>{ev.path || '-'}</code></small>
                        </div>
                        {ev.mcqsSolved > 0 ? <span className="ace-badge ace-badge--emerald">{ev.mcqsSolved} MCQs</span> : null}
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            ) : null}
          </div>
        </div>
      ) : null}

      {selectedStudentId ? (
        <div className="ace-modal-backdrop" onClick={closeStudentDetail}>
          <div className="ace-modal-card" style={{ maxWidth: 780 }} onClick={(e) => e.stopPropagation()}>
            <div className="ace-modal-head">
              <div>
                <div className="ace-kicker">Student Complete Activity Record</div>
                <h3>
                  {studentDetail?.student?.name || (studentDetail?.student?.firstName ? `${studentDetail.student.firstName} ${studentDetail.student.lastName || ''}`.trim() : studentDetail?.student?.email || 'Student Timeline')}
                </h3>
                <p style={{ margin: '4px 0 0', color: 'var(--ace-text-muted)', fontSize: '13px' }}>
                  {studentDetail?.student?.email || ''} {studentDetail?.student?.createdAt ? `• Registered on: ${formatDateTime(studentDetail.student.createdAt)}` : ''}
                </p>
              </div>
              <button className="ace-btn ace-btn--ghost ace-btn--sm" onClick={closeStudentDetail} type="button">
                Close
              </button>
            </div>

            {loadingDetail ? (
              <div className="ace-empty">
                <div className="ace-spinner" />
                <p>Loading student activity history...</p>
              </div>
            ) : studentDetail ? (
              <div style={{ display: 'grid', gap: '16px' }}>
                <div className="ace-stat-grid">
                  <div className="ace-card ace-stat-card ace-stat-card--blue">
                    <span>Total Tests Taken</span>
                    <strong>{studentDetail.metrics?.totalTests || 0}</strong>
                  </div>
                  <div className="ace-card ace-stat-card ace-stat-card--emerald">
                    <span>Total MCQs Solved</span>
                    <strong>{studentDetail.metrics?.totalQuestions || 0}</strong>
                  </div>
                  <div className="ace-card ace-stat-card ace-stat-card--gold">
                    <span>Average Score</span>
                    <strong>{Math.round(studentDetail.metrics?.avgPercentage || 0)}%</strong>
                  </div>
                  <div className="ace-card ace-stat-card">
                    <span>Best Score</span>
                    <strong>{studentDetail.metrics?.bestPercentage || 0}%</strong>
                  </div>
                </div>

                <h4 style={{ margin: 0, fontSize: '15px', color: 'var(--ace-text-primary)' }}>
                  All Test Submissions ({studentDetail.history?.length || studentDetail.sessions?.length || 0})
                </h4>

                {(!studentDetail.history?.length && !studentDetail.sessions?.length) ? (
                  <p style={{ color: 'var(--ace-text-muted)' }}>No test sessions recorded for this student yet.</p>
                ) : (
                  <div className="ace-list" style={{ maxHeight: 380, overflowY: 'auto' }}>
                    {(studentDetail.history || studentDetail.sessions || []).map((session, idx) => (
                      <div key={session._id || session.id || idx} className="ace-list-item">
                        <div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                            <span className="ace-badge ace-badge--blue" style={{ textTransform: 'capitalize' }}>
                              {session.subject || 'Test'}
                            </span>
                            <strong>{session.chapterName || session.topic || 'General MCQs'}</strong>
                          </div>
                          <small>
                            {formatDateTime(session.submittedAt)} &bull; Duration: {formatDuration(session.timeSpentSeconds)}
                          </small>
                        </div>

                        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                          <strong style={{ fontSize: '13.5px' }}>
                            {session.finalScore ?? session.score ?? 0} / {session.totalQuestions || 0} MCQs
                          </strong>
                          <span className={`ace-badge ${session.percentage >= 70 ? 'ace-badge--emerald' : session.percentage >= 50 ? 'ace-badge--gold' : 'ace-badge--coral'}`}>
                            {session.percentage}%
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ) : null}
          </div>
        </div>
      ) : null}
    </div>
  )
}
