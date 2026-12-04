import { useAuth } from '../context/AuthContext'
import useMcqSubjectSummary from '../hooks/useMcqSubjectSummary'
import useStudentPerformanceData from '../hooks/useStudentPerformanceData'
import { AceOverallTrendChart, AceSubjectTrendChart } from '../components/charts/AceCharts'
import './PlatformPages.css'
import { mdcatSubjects } from './platformContent'

function StatIcon({ tone }) {
  return (
    <span className="stat-tile-icon" style={{ background: `rgba(${tone === 'purple' ? '108,71,255' : tone === 'teal' ? '29,184,132' : tone === 'amber' ? '245,158,11' : '255,107,107'},0.12)` }}>
      <svg viewBox="0 0 24 24" width="16" height="16" fill="none" aria-hidden="true">
        <path d="M5 18V8m5 10V5m5 13v-7m4 7V9" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      </svg>
    </span>
  )
}


const SUBJECT_SERIES = [
  { key: 'Biology', color: '#00b894' },
  { key: 'Chemistry', color: '#8b5cf6' },
  { key: 'Physics', color: '#0ea5e9' },
  { key: 'English', color: '#f97316' },
]

const clampPercent = (value) => Math.max(0, Math.min(100, Number(value) || 0))

function buildPath(points) {
  if (points.length < 2) {
    return points.map((point) => `M ${point.x} ${point.y}`).join(' ')
  }

  return points.slice(1).reduce((path, point, index) => {
    const previous = points[index]
    const midX = (previous.x + point.x) / 2
    return `${path} C ${midX} ${previous.y}, ${midX} ${point.y}, ${point.x} ${point.y}`
  }, `M ${points[0].x} ${points[0].y}`)
}

function PerformanceSvgChart({ data, mode = 'subjects', average = 0, legendValues = {} }) {
  const width = 620
  const height = 340
  const padding = { top: 24, right: 46, bottom: 56, left: 68 }
  const chartWidth = width - padding.left - padding.right
  const chartHeight = height - padding.top - padding.bottom
  const rows = data.length || 1
  const series = mode === 'overall' ? [{ key: 'Overall', color: '#7c5cff' }] : SUBJECT_SERIES
  const allValues = data.flatMap((row) => series.map((item) => clampPercent(row[item.key])).filter((value) => Number.isFinite(value)))
  const peakValue = Math.max(clampPercent(average), ...allValues, 1)
  const displayMax = peakValue <= 25 ? 25 : peakValue <= 50 ? 50 : peakValue <= 75 ? 75 : 100
  const xFor = (index) => padding.left + (rows === 1 ? chartWidth / 2 : (index / (rows - 1)) * chartWidth)
  const yFor = (value) => padding.top + chartHeight - (Math.min(clampPercent(value), displayMax) / displayMax) * chartHeight
  const ticks = [0, displayMax * 0.25, displayMax * 0.5, displayMax * 0.75, displayMax]
  const averageY = yFor(average)
  const labelStep = Math.max(1, Math.ceil(rows / 4))
  const shouldShowLabel = (index) => index === 0 || index === rows - 1 || (index % labelStep === 0 && rows - 1 - index > labelStep)

  return (
    <div className={`performance-svg-chart performance-svg-chart--${mode}`} role="img" aria-label={mode === 'overall' ? 'Combined accuracy chart' : 'Subject performance chart'}>
      <svg viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="xMidYMid meet">
        {ticks.map((tick) => {
          const y = yFor(tick)
          return (
            <g key={tick}>
              <line className="performance-svg-grid" x1={padding.left} x2={width - padding.right} y1={y} y2={y} />
              <text className="performance-svg-axis" x={padding.left - 12} y={y + 4} textAnchor="end">{Math.round(tick)}%</text>
            </g>
          )
        })}
        {average > 0 ? (
          <>
            <line className="performance-svg-average" x1={padding.left} x2={width - padding.right} y1={averageY} y2={averageY} />
            <text className="performance-svg-average-label" x={width - padding.right - 4} y={Math.max(18, averageY - 12)} textAnchor="end">Overall {average}%</text>
          </>
        ) : null}
        {series.map((item) => {
          const points = data
            .map((row, index) => {
              const value = row[item.key]
              if (!Number.isFinite(Number(value))) return null
              return { x: xFor(index), y: yFor(value), value: clampPercent(value), label: row.attemptLabel || `A${index + 1}` }
            })
            .filter(Boolean)
          if (!points.length) return null
          const path = buildPath(points)
          const baseline = padding.top + chartHeight
          const areaPath = mode === 'overall' && points.length
            ? `${path} L ${points.at(-1).x} ${baseline} L ${points[0].x} ${baseline} Z`
            : null
          return (
            <g key={item.key}>
              {areaPath ? <path className="performance-svg-area" d={areaPath} /> : null}
              <path className="performance-svg-line-shadow" d={path} fill="none" stroke={item.color} />
              <path className="performance-svg-line" d={path} fill="none" stroke={item.color} />
              {points.map((point, index) => (
                <circle key={`${item.key}-${index}`} className="performance-svg-dot" cx={point.x} cy={point.y} r={index === points.length - 1 ? 4.5 : 3.2} fill={item.color} />
              ))}
            </g>
          )
        })}
        {data.map((row, index) => shouldShowLabel(index) ? (
          <text key={`${row.attemptLabel || index}-label`} className="performance-svg-axis performance-svg-x-axis" x={xFor(index)} y={height - 16} textAnchor="middle">
            {row.attemptLabel || `A${index + 1}`}
          </text>
        ) : null)}
      </svg>
      <div className="performance-svg-legend">
        {series.map((item) => {
          const label = mode === 'overall'
            ? `Combined accuracy: ${legendValues.Overall ?? average ?? 0}%`
            : `${item.key}: ${legendValues[item.key] ?? 0}%`
          return (
            <span key={item.key}>
              <i style={{ background: item.color }} />
              {label}
            </span>
          )
        })}
      </div>
    </div>
  )
}

export default function PlatformPerformance() {
  const { user } = useAuth()
  const role = user?.role || 'student'
  const studentData = useStudentPerformanceData()
  const bankData = useMcqSubjectSummary()
  const isStudent = role === 'student'
  const { summary, subjects, performanceTrend, overallTrend, practiceAttempts, loading: studentLoading } = studentData
  const loading = isStudent ? studentLoading : bankData.loading

  const visibleSubjects = isStudent
    ? (subjects.length ? subjects : mdcatSubjects)
    : (bankData.subjects.length ? bankData.subjects : mdcatSubjects)
  const performanceSubjectNames = ['Biology', 'Chemistry', 'Physics', 'English']
  const totalMcqs = visibleSubjects.reduce((sum, subject) => sum + (Number(subject.totalMcqs) || 0), 0)
  const totalChapters = visibleSubjects.reduce((sum, subject) => sum + (Number(subject.totalChapters) || 0), 0)
  const strongestBank = [...visibleSubjects].sort((a, b) => (Number(b.totalMcqs) || 0) - (Number(a.totalMcqs) || 0))[0]?.name || 'No uploads yet'
  const weakestBank = [...visibleSubjects].sort((a, b) => (Number(a.totalMcqs) || 0) - (Number(b.totalMcqs) || 0))[0]?.name || 'No uploads yet'
  const pageSummary = isStudent
    ? summary
    : {
      totalAttempted: totalMcqs,
      totalMcqs: totalChapters,
      overallAccuracy: totalChapters,
      bestSubject: strongestBank,
      weakestSubject: weakestBank,
    }

  return (
    <div className="ace-page animate-fade-up">
      <div className="ace-stat-grid">
        <div className="ace-card ace-stat-card ace-stat-card--blue">
          <div className="ace-stat-top"><span>{isStudent ? 'Attempted MCQs' : 'Uploaded MCQs'}</span><StatIcon tone="purple" /></div>
          <strong className="ace-stat-value">{loading ? '…' : pageSummary.totalAttempted}</strong>
          <span className="ace-stat-hint">{isStudent ? (loading ? 'Loading your progress' : `${Math.max(pageSummary.totalMcqs - pageSummary.totalAttempted, 0)} still unattempted`) : 'Live subject-bank count'}</span>
        </div>
        <div className="ace-card ace-stat-card ace-stat-card--emerald">
          <div className="ace-stat-top"><span>{isStudent ? 'Overall Accuracy' : 'Total Chapters'}</span><StatIcon tone="teal" /></div>
          <strong className="ace-stat-value">{loading ? '…' : (isStudent ? `${pageSummary.overallAccuracy}%` : pageSummary.overallAccuracy)}</strong>
          <span className="ace-stat-hint">{isStudent ? 'Live average across all attempts' : 'Across Biology, Chemistry, Physics, and English'}</span>
        </div>
        <div className="ace-card ace-stat-card ace-stat-card--gold">
          <div className="ace-stat-top"><span>{isStudent ? 'Best Subject' : 'Largest Bank'}</span><StatIcon tone="amber" /></div>
          <strong className="ace-stat-value">{loading ? '…' : pageSummary.bestSubject}</strong>
          <span className="ace-stat-hint">{isStudent ? 'Highest current subject accuracy' : 'Most uploaded MCQs'}</span>
        </div>
        <div className="ace-card ace-stat-card">
          <div className="ace-stat-top"><span>{isStudent ? 'Weakest Subject' : 'Smallest Bank'}</span><StatIcon tone="coral" /></div>
          <strong className="ace-stat-value">{loading ? '…' : pageSummary.weakestSubject}</strong>
          <span className="ace-stat-hint">{isStudent ? 'Main recovery target for this week' : 'Needs content coverage next'}</span>
        </div>
      </div>

      {isStudent ? (
      <div className="ace-grid-2">
        <div className="ace-card ace-panel">
          <div className="ace-panel-head">
            <div>
              <div className="ace-kicker">Subject Trend</div>
              <h2 className="ace-panel-title">Performance by subject over time</h2>
            </div>
            {visibleSubjects.filter((s) => (Number(s.attemptedMcqs) || 0) > 0).length >= 1 ? (
              <div className="ace-actions">
                <span className="ace-badge ace-badge--emerald">Best: {pageSummary.bestSubject}</span>
                {visibleSubjects.filter((s) => (Number(s.attemptedMcqs) || 0) > 0).length >= 2 && pageSummary.weakestSubject !== pageSummary.bestSubject ? (
                  <span className="ace-badge ace-badge--gold">Focus: {pageSummary.weakestSubject}</span>
                ) : null}
              </div>
            ) : null}
          </div>
          {loading ? (
            <div className="ace-empty"><div className="ace-spinner" /><h3>Loading performance…</h3></div>
          ) : performanceTrend.length > 0 ? (
            <AceSubjectTrendChart
              data={performanceTrend}
              subjects={performanceSubjectNames}
              overallAccuracy={pageSummary.overallAccuracy}
              height={280}
            />
          ) : (
            <div className="ace-empty">
              <h3>No performance trend yet</h3>
              <p>Graphs will appear after you submit real MCQ attempts.</p>
            </div>
          )}
        </div>

        <div className="ace-card ace-panel">
          <div className="ace-panel-head">
            <div>
              <div className="ace-kicker">Overall Trend</div>
              <h2 className="ace-panel-title">Combined accuracy across all tests</h2>
            </div>
            {overallTrend.length > 0 ? (
              <span className="ace-badge ace-badge--emerald">Avg: {pageSummary.overallAccuracy}%</span>
            ) : null}
          </div>
          {loading ? (
            <div className="ace-empty"><div className="ace-spinner" /><h3>Loading performance…</h3></div>
          ) : overallTrend.length > 0 ? (
            <AceOverallTrendChart
              data={overallTrend}
              overallAccuracy={pageSummary.overallAccuracy}
              height={318}
            />
          ) : (
            <div className="ace-empty">
              <h3>No combined trend yet</h3>
              <p>The overall graph will appear after you submit real MCQ attempts.</p>
            </div>
          )}
        </div>
      </div>
      ) : null}

      <div className="ace-grid-2">
        <div className="ace-card ace-panel">
          <div>
            <div className="ace-kicker">Subject Accuracy</div>
            <h2 className="ace-panel-title">Current standing by subject</h2>
          </div>
          <div className="ace-progress-list">
            {visibleSubjects.map((subject) => {
              const pct = isStudent ? subject.accuracy : (totalMcqs ? Math.round(((subject.totalMcqs || 0) / totalMcqs) * 100) : 0)
              const fillColor = subject.name === 'Biology' ? '#18D6A3' : subject.name === 'Chemistry' ? '#3285FF' : subject.name === 'Physics' ? '#FFC857' : '#A78BFA'
              return (
                <div key={subject.id} className="ace-progress-row">
                  <div className="ace-progress-meta">
                    <span>{subject.name}</span>
                    <strong>{loading ? '…' : (isStudent ? `${subject.accuracy}%` : `${subject.totalMcqs || 0} MCQs`)}</strong>
                  </div>
                  <div className="ace-progress-track">
                    <div className="ace-progress-fill" style={{ width: `${pct}%`, background: fillColor }} />
                  </div>
                </div>
              )
            })}
          </div>
        </div>

        {isStudent ? (
        <div className="ace-card ace-panel">
          <div>
            <div className="ace-kicker">Recent Attempts</div>
            <h2 className="ace-panel-title">Latest chapter practice</h2>
          </div>
          <div className="ace-list">
            {practiceAttempts.map((attempt) => (
              <div key={attempt.id} className="ace-list-item">
                <div>
                  <strong>{attempt.subject} — {attempt.chapter}</strong>
                  <p>{attempt.correct}/{attempt.total} correct · Score {attempt.score}%</p>
                  <small>{attempt.date}</small>
                </div>
                <span className={`ace-badge ${attempt.score >= 75 ? 'ace-badge--emerald' : attempt.score >= 50 ? 'ace-badge--gold' : 'ace-badge--neutral'}`}>
                  {attempt.score}%
                </span>
              </div>
            ))}
            {practiceAttempts.length === 0 ? (
              <div className="ace-empty">
                <h3>No attempts yet</h3>
                <p>Recent practice history will appear after students submit real MCQs.</p>
              </div>
            ) : null}
          </div>
        </div>
        ) : (
        <div className="ace-card ace-panel">
          <div>
            <div className="ace-kicker">Teacher Coverage</div>
            <h2 className="ace-panel-title">Subject-wise bank status</h2>
          </div>
          <div className="ace-list">
            {visibleSubjects.map((subject) => {
              const isPaper = subject.id === 'past-papers' || subject.id === 'flps' || String(subject.name).toLowerCase().includes('paper')
              const unitCount = subject.totalChapters || 0
              const unitText = isPaper ? (unitCount === 1 ? 'paper' : 'papers') : (unitCount === 1 ? 'chapter' : 'chapters')
              return (
                <div key={`${subject.id}-coverage`} className="ace-list-item">
                  <div>
                    <strong>{subject.name}</strong>
                    <p>{unitCount} {unitText} · {subject.totalMcqs || 0} MCQs uploaded</p>
                    <small>{subject.totalMcqs > 0 ? 'Live bank data' : 'No uploads yet'}</small>
                  </div>
                  <span className="ace-badge ace-badge--blue">{subject.totalMcqs || 0}</span>
                </div>
              )
            })}
          </div>
        </div>
        )}
      </div>
    </div>
  )
}














