import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import API from '../../services/api'
import useStudentPerformanceData from '../../hooks/useStudentPerformanceData'
import { getSubjectStyle, mdcatSubjects } from '../platformContent'
import './StudentDashboard.css'

const KNOWN_SUBJECT_SLUGS = [
  'logical-reasoning',
  'past-papers',
  'biology',
  'chemistry',
  'physics',
  'english',
  'flps',
]

const SUBJECT_ACCENTS = {
  Biology: '#18D6A3',
  Chemistry: '#FFC857',
  Physics: '#3285FF',
  English: '#A78BFA',
  'Logical Reasoning': '#38BDF8',
  FLPs: '#18D6A3',
  'Past Papers': '#F472B6',
}

const MOMENTUM_SUBJECTS = ['Biology', 'Chemistry', 'Physics', 'English']

const clampPercent = (value) => Math.max(0, Math.min(100, Number(value) || 0))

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
  if (isPaperSubject(subjectName, subjectId)) {
    return `${n} ${n === 1 ? 'Paper' : 'Papers'}`
  }
  return `${n} ${n === 1 ? 'Chapter' : 'Chapters'}`
}

const getSubjectRoute = (subjectId) => {
  if (subjectId === 'flps') return '/mcqs/flps'
  if (subjectId === 'past-papers') return '/mcqs/past-papers'
  return `/mcqs/${subjectId}`
}

function SubjectGlyph({ subject }) {
  const strokes = {
    Biology: 'M12 4c-4 0-7 3.5-7 8 0 3.8 2.2 6.5 7 8 4.8-1.5 7-4.2 7-8 0-4.5-3-8-7-8Zm0 0v16M8 9c1.2 1.4 2.4 2.1 4 2.1 1.7 0 2.9-.7 4-2.1',
    Chemistry: 'M10 3v6l-5.6 8.8A2 2 0 0 0 6.1 21h11.8a2 2 0 0 0 1.7-3.2L14 9V3M8.5 13h7',
    Physics: 'M12 3v4M12 17v4M4 12H0m24 0h-4M5.6 5.6 2.8 2.8m18.4 18.4-2.8-2.8M18.4 5.6l2.8-2.8M5.6 18.4l-2.8 2.8M12 8a4 4 0 1 1 0 8 4 4 0 0 1 0-8Z',
    English: 'M5 5.5A2.5 2.5 0 0 1 7.5 3H19v16H7.5A2.5 2.5 0 0 0 5 21.5v-16ZM9 7h6M9 11h6M9 15h4',
    'Logical Reasoning': 'M9 18h6m-4 3h2M12 2a7 7 0 0 0-4.5 12.3c.7.6 1.5 1.7 1.5 2.7h6c0-1 .8-2.1 1.5-2.7A7 7 0 0 0 12 2Z',
    FLPs: 'M9 5H7a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-2M9 5a2 2 0 0 0 2 2h2a2 2 0 0 0 2-2M9 5a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2m-6 9 2 2 4-4',
    'Past Papers': 'M9 12h6m-6 4h6m2 5H7a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5.586a1 1 0 0 1 .707.293l5.414 5.414a1 1 0 0 1 .293.707V19a2 2 0 0 1-2 2Z',
  }

  return (
    <svg viewBox="0 0 24 24" width="20" height="20" fill="none" aria-hidden="true">
      <path d={strokes[subject] || strokes.FLPs} stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

function AccuracyRing({ value = 0, loading = false }) {
  const pct = loading ? 0 : clampPercent(value)
  const radius = 26
  const circumference = 2 * Math.PI * radius
  const offset = circumference - (pct / 100) * circumference

  return (
    <div className="ace-sd-ring" aria-hidden="true">
      <svg viewBox="0 0 64 64" width="64" height="64">
        <circle className="ace-sd-ring-track" cx="32" cy="32" r={radius} />
        <circle
          className="ace-sd-ring-fill"
          cx="32"
          cy="32"
          r={radius}
          strokeDasharray={circumference}
          strokeDashoffset={offset}
        />
      </svg>
      <span className="ace-sd-ring-label">{loading ? '…' : `${pct}%`}</span>
    </div>
  )
}

const buildMomentumPath = (points) => {
  if (!points.length) return ''
  if (points.length === 1) return `M ${points[0].x} ${points[0].y}`

  return points.reduce((path, point, index) => {
    if (index === 0) return `M ${point.x} ${point.y}`
    const previous = points[index - 1]
    const controlOffset = Math.max(18, (point.x - previous.x) * 0.42)
    return `${path} C ${previous.x + controlOffset} ${previous.y}, ${point.x - controlOffset} ${point.y}, ${point.x} ${point.y}`
  }, '')
}

function MomentumChart({ data, subjects: subjectNames, overallAccuracy = 0 }) {
  const rows = Array.isArray(data) ? data : []
  const hasRows = rows.length > 0
  const chartRows = hasRows ? rows : [{ attemptLabel: 'A1', Biology: 0, Chemistry: 0, Physics: 0, English: 0 }]
  const width = 760
  const height = 300
  const pad = { top: 24, right: 32, bottom: 44, left: 56 }
  const innerWidth = width - pad.left - pad.right
  const innerHeight = height - pad.top - pad.bottom
  const ticks = [0, 25, 50, 75, 100]
  const xFor = (index) => pad.left + (chartRows.length === 1 ? innerWidth / 2 : (index / (chartRows.length - 1)) * innerWidth)
  const yFor = (value) => pad.top + (1 - clampPercent(value) / 100) * innerHeight
  const visibleLabelStep = Math.max(1, Math.ceil(chartRows.length / 6))
  const overall = clampPercent(overallAccuracy)

  return (
    <div className="ace-sd-chart-wrap" aria-label="Subject momentum chart">
      <svg viewBox={`0 0 ${width} ${height}`} role="img" preserveAspectRatio="xMidYMid meet">
        {ticks.map((tick) => {
          const y = yFor(tick)
          return (
            <g key={tick}>
              <line className="ace-sd-chart-grid" x1={pad.left} x2={width - pad.right} y1={y} y2={y} />
              <text className="ace-sd-chart-axis" x={pad.left - 10} y={y + 4} textAnchor="end">{tick}%</text>
            </g>
          )
        })}
        {overall > 0 ? (
          <g>
            <line className="ace-sd-chart-avg" x1={pad.left} x2={width - pad.right} y1={yFor(overall)} y2={yFor(overall)} />
            <text className="ace-sd-chart-avg-label" x={width - pad.right} y={Math.max(16, yFor(overall) - 8)} textAnchor="end">
              Overall {overall}%
            </text>
          </g>
        ) : null}
        {subjectNames.map((subjectName) => {
          const points = chartRows.map((row, index) => ({
            x: xFor(index),
            y: yFor(row[subjectName]),
          }))
          const path = buildMomentumPath(points)
          const color = SUBJECT_ACCENTS[subjectName] || getSubjectStyle(subjectName).accent

          return (
            <g key={subjectName} style={{ '--series-color': color }}>
              <path className="ace-sd-chart-line-glow" d={path} />
              <path className="ace-sd-chart-line" d={path} />
              {points.map((point, index) => (
                <circle
                  key={`${subjectName}-${index}`}
                  className="ace-sd-chart-dot"
                  cx={point.x}
                  cy={point.y}
                  r={hasRows ? 4 : 0}
                />
              ))}
            </g>
          )
        })}
        {chartRows.map((row, index) => (
          index % visibleLabelStep === 0 || index === chartRows.length - 1 ? (
            <text key={`${row.attemptLabel}-${index}`} className="ace-sd-chart-x" x={xFor(index)} y={height - 12} textAnchor="middle">
              {row.attemptLabel || `A${index + 1}`}
            </text>
          ) : null
        ))}
      </svg>
    </div>
  )
}

function findLatestResumableDraft(user) {
  if (typeof window === 'undefined') return null
  try {
    const userKey = user?.email || user?._id || user?.id || 'guest'
    const prefix = `mcq-draft-${userKey}-`
    let best = null

    for (let i = 0; i < localStorage.length; i += 1) {
      const key = localStorage.key(i)
      if (!key || !key.startsWith(prefix)) continue
      const remainder = key.slice(prefix.length)
      const matchedSubject = KNOWN_SUBJECT_SLUGS.find((slug) => remainder.startsWith(`${slug}-`))
      if (!matchedSubject) continue

      const chapterAttemptId = remainder.slice(matchedSubject.length + 1)
      if (!chapterAttemptId || /-(topic|part|random|subjects)-/.test(chapterAttemptId)) continue

      const parsed = JSON.parse(localStorage.getItem(key) || 'null')
      if (!parsed || !Array.isArray(parsed.mcqIds) || parsed.mcqIds.length === 0) continue
      if (parsed.expiresAt && Number(parsed.expiresAt) < Date.now()) continue

      if (!best || new Date(parsed.updatedAt || 0) > new Date(best.updatedAt || 0)) {
        best = {
          subject: matchedSubject,
          chapterId: chapterAttemptId,
          currentIndex: Number(parsed.currentIndex) || 0,
          total: parsed.mcqIds.length,
          answeredCount: Object.keys(parsed.answers || {}).length,
          updatedAt: parsed.updatedAt || null,
        }
      }
    }
    return best
  } catch {
    return null
  }
}

export default function StudentDashboard({ firstName, user }) {
  const { subjects, summary, performanceTrend, practiceAttempts, loading, isError, refetch } = useStudentPerformanceData()
  const [flashcardStats, setFlashcardStats] = useState({ total: 0, due: 0, loaded: false })
  const [leaderboard, setLeaderboard] = useState({ rows: [], currentStudent: null, loaded: false, error: false })

  useEffect(() => {
    let alive = true
    API.get('/flashcards/stats')
      .then((res) => {
        if (!alive) return
        setFlashcardStats({
          total: Number(res.data?.total) || 0,
          due: Number(res.data?.due) || 0,
          loaded: true,
        })
      })
      .catch(() => {
        if (alive) setFlashcardStats((prev) => ({ ...prev, loaded: true }))
      })

    API.get('/tests/leaderboard', { params: { limit: 5 } })
      .then((res) => {
        if (!alive) return
        setLeaderboard({
          rows: Array.isArray(res.data?.overall) ? res.data.overall.slice(0, 5) : [],
          currentStudent: res.data?.currentStudent || null,
          loaded: true,
          error: false,
        })
      })
      .catch(() => {
        if (alive) setLeaderboard({ rows: [], currentStudent: null, loaded: true, error: true })
      })

    return () => {
      alive = false
    }
  }, [])

  const resumableDraft = useMemo(() => findLatestResumableDraft(user), [user])
  const visibleSubjects = subjects.length ? subjects : mdcatSubjects
  const streakDays = Number(user?.currentStreak) || 0
  const badges = Array.isArray(user?.badges) ? user.badges.filter(Boolean) : []
  const hasAttempts = summary.totalAttempted > 0

  return (
    <div className="ace-sd">
      {/* ── Hero Command Header ── */}
      <section className="ace-sd-hero ace-card">
        <div className="ace-sd-hero-main">
          <div className="ace-sd-eyebrow">
            <span className="ace-badge ace-badge--emerald">MDCAT 2026</span>
            {streakDays > 0 ? (
              <span className="ace-badge ace-badge--gold">{streakDays} Day Streak</span>
            ) : null}
          </div>

          <h1 className="ace-sd-hero-title">
            Welcome back, <span>{firstName}</span>
          </h1>
          <p className="ace-sd-hero-sub">
            Master Biology, Chemistry, Physics, English &amp; Logical Reasoning with timed chapters, Full Length Papers, and spaced-repetition flashcards.
          </p>

          <div className="ace-sd-hero-actions">
            <Link className="ace-btn ace-btn--emerald" to="/mcqs">
              Practice Subjects
            </Link>
            <Link className="ace-btn ace-btn--primary" to="/mcqs/flps">
              Full Length Papers
            </Link>
            <Link className="ace-btn ace-btn--ghost" to="/mcqs/past-papers">
              Past Papers
            </Link>
          </div>
        </div>

        <div className="ace-sd-kpi-grid">
          <div className="ace-sd-kpi ace-sd-kpi--emerald">
            <AccuracyRing value={summary.overallAccuracy} loading={loading} />
            <div className="ace-sd-kpi-copy">
              <span className="ace-sd-kpi-label">Overall Accuracy</span>
              <strong className="ace-sd-kpi-value">
                {loading ? '…' : `${summary.totalAttempted} / ${summary.totalMcqs}`}
              </strong>
              <span className="ace-sd-kpi-hint">MCQs attempted across subjects</span>
            </div>
          </div>

          <div className="ace-sd-kpi ace-sd-kpi--gold">
            <div className="ace-sd-kpi-icon ace-sd-kpi-icon--gold" aria-hidden="true">
              <svg viewBox="0 0 24 24" width="22" height="22" fill="none">
                <path d="M12 2.5c1.5 3 4 4.5 4 8a4 4 0 1 1-8 0c0-1.6.6-3 1.4-4.2.2 1.4 1.1 2.2 1.9 2.2 0-2 .2-4 .7-6Z" stroke="currentColor" strokeWidth="1.9" strokeLinejoin="round" />
                <path d="M7 19.5h10" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" />
              </svg>
            </div>
            <div className="ace-sd-kpi-copy">
              <span className="ace-sd-kpi-label">Practice Streak</span>
              <strong className="ace-sd-kpi-value">
                {streakDays} {streakDays === 1 ? 'Day' : 'Days'}
              </strong>
              <span className="ace-sd-kpi-hint">
                {badges.length > 0
                  ? `${badges.length} ${badges.length === 1 ? 'badge' : 'badges'} unlocked`
                  : 'Complete a test to build your streak'}
              </span>
            </div>
          </div>

          <Link className="ace-sd-kpi ace-sd-kpi--blue ace-sd-kpi--link" to="/flashcards">
            <div className="ace-sd-kpi-icon ace-sd-kpi-icon--blue" aria-hidden="true">
              <svg viewBox="0 0 24 24" width="22" height="22" fill="none">
                <rect x="5" y="6" width="14" height="14" rx="2.5" stroke="currentColor" strokeWidth="1.9" />
                <path d="M8 3.5h8M9.5 12h5" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" />
              </svg>
            </div>
            <div className="ace-sd-kpi-copy">
              <span className="ace-sd-kpi-label">Flashcards Due</span>
              <strong className="ace-sd-kpi-value">
                {!flashcardStats.loaded ? '…' : flashcardStats.due}
              </strong>
              <span className="ace-sd-kpi-hint">
                {!flashcardStats.loaded
                  ? 'Checking deck…'
                  : flashcardStats.total > 0
                    ? `${flashcardStats.total} saved in deck`
                    : 'Save tough MCQs to review'}
              </span>
            </div>
          </Link>
        </div>
      </section>

      {/* ── Error Banner if Performance Query Failed ── */}
      {isError ? (
        <div className="ace-sd-alert ace-card" role="alert">
          <div>
            <strong>Could not load your latest performance metrics.</strong>
            <span>Your subject bank is still available below.</span>
          </div>
          <button className="ace-btn ace-btn--ghost ace-btn--sm" type="button" onClick={() => refetch()}>
            Retry
          </button>
        </div>
      ) : null}

      {/* ── Real In-Progress Quiz Resume Banner ── */}
      {resumableDraft ? (
        <section className="ace-sd-resume ace-card">
          <div className="ace-sd-resume-copy">
            <span className="ace-badge ace-badge--emerald">In Progress</span>
            <div>
              <h2>Resume your paused {resumableDraft.subject.replace(/-/g, ' ')} quiz</h2>
              <p>
                Question {resumableDraft.currentIndex + 1} of {resumableDraft.total} · {resumableDraft.answeredCount} answered
              </p>
            </div>
          </div>
          <Link
            className="ace-btn ace-btn--emerald"
            to={`/mcqs/${resumableDraft.subject}/${resumableDraft.chapterId}/attempt`}
          >
            Resume Quiz →
          </Link>
        </section>
      ) : null}

      {/* ── Subject Mastery Grid ── */}
      <section className="ace-sd-section" aria-labelledby="ace-sd-subjects-heading">
        <div className="ace-sd-section-head">
          <div>
            <span className="ace-sd-section-kicker">Curriculum &amp; Practice</span>
            <h2 id="ace-sd-subjects-heading">Subject Mastery</h2>
          </div>
          <Link className="ace-btn ace-btn--ghost ace-btn--sm" to="/mcqs">
            All Subjects →
          </Link>
        </div>

        <div className="ace-sd-subject-grid">
          {visibleSubjects.map((subject) => {
            const accent = SUBJECT_ACCENTS[subject.name] || '#18D6A3'
            const accuracy = clampPercent(subject.accuracy)
            return (
              <article
                key={subject.id}
                className="ace-sd-subject-card ace-card ace-card--interactive"
                style={{ '--subj-accent': accent }}
              >
                <div className="ace-sd-subject-top">
                  <div className="ace-sd-subject-id">
                    <span className="ace-sd-subject-icon">
                      <SubjectGlyph subject={subject.name} />
                    </span>
                    <div>
                      <span className="ace-sd-subject-name">{subject.name}</span>
                      <h3 className="ace-sd-subject-units">
                        {loading ? 'Loading…' : getUnitLabel(subject.totalChapters, subject.name, subject.id)}
                      </h3>
                    </div>
                  </div>
                  <span className="ace-sd-acc-pill">
                    {loading ? '…' : `${accuracy}%`}
                  </span>
                </div>

                <div className="ace-sd-subject-stats">
                  <div>
                    <span>Total MCQs</span>
                    <strong>{loading ? '…' : subject.totalMcqs}</strong>
                  </div>
                  <div>
                    <span>Attempted</span>
                    <strong>{loading ? '…' : subject.attemptedMcqs}</strong>
                  </div>
                </div>

                <div className="ace-sd-progress-track" aria-hidden="true">
                  <div
                    className="ace-sd-progress-fill"
                    style={{ width: `${loading ? 0 : accuracy}%` }}
                  />
                </div>

                <Link className="ace-sd-subject-cta" to={getSubjectRoute(subject.id)}>
                  {subject.attemptedMcqs > 0 ? 'Continue Practice' : 'Start Practice'} →
                </Link>
              </article>
            )
          })}
        </div>
      </section>

      {/* ── Analytics & Gamification Row ── */}
      <div className="ace-sd-two-col">
        <section className="ace-card ace-sd-panel">
          <div className="ace-sd-panel-head">
            <div>
              <span className="ace-sd-section-kicker">Analytics</span>
              <h3>Subject Momentum</h3>
            </div>
            <div className="ace-sd-panel-chips">
              {hasAttempts ? (
                <>
                  <span className="ace-badge ace-badge--emerald">Best: {summary.bestSubject}</span>
                  <span className="ace-badge ace-badge--gold">Focus: {summary.weakestSubject}</span>
                </>
              ) : null}
              <Link className="ace-btn ace-btn--ghost ace-btn--sm" to="/performance">
                Details
              </Link>
            </div>
          </div>

          {loading ? (
            <div className="ace-sd-chart-skeleton ace-skeleton" />
          ) : performanceTrend.length > 0 ? (
            <>
              <div className="ace-sd-legend">
                {MOMENTUM_SUBJECTS.map((name) => {
                  const latest = [...performanceTrend].reverse().find((pt) => Number.isFinite(Number(pt[name])))
                  const val = latest ? Math.round(Number(latest[name]) || 0) : null
                  return (
                    <span key={name} className="ace-sd-legend-item">
                      <i style={{ background: SUBJECT_ACCENTS[name] }} />
                      {name}{val !== null ? `: ${val}%` : ''}
                    </span>
                  )
                })}
              </div>
              <MomentumChart
                data={performanceTrend}
                subjects={MOMENTUM_SUBJECTS}
                overallAccuracy={summary.overallAccuracy}
              />
            </>
          ) : (
            <div className="ace-sd-empty">
              <div className="ace-sd-empty-orb" />
              <h4>No momentum data yet</h4>
              <p>Complete your first chapter or FLP test to unlock subject-by-subject accuracy trends.</p>
              <Link className="ace-btn ace-btn--emerald ace-btn--sm" to="/mcqs">
                Take First Quiz
              </Link>
            </div>
          )}
        </section>

        <div className="ace-sd-side-stack">
          {/* Achievements & Badges (Real user.badges only) */}
          <section className="ace-card ace-sd-panel">
            <div className="ace-sd-panel-head">
              <div>
                <span className="ace-sd-section-kicker">Milestones</span>
                <h3>Achievements</h3>
              </div>
              <span className="ace-badge ace-badge--gold">
                {badges.length} Unlocked
              </span>
            </div>

            {badges.length > 0 ? (
              <div className="ace-sd-badges">
                {badges.map((badge) => (
                  <span key={badge} className="ace-sd-badge-pill">
                    <span aria-hidden="true">★</span>
                    {badge}
                  </span>
                ))}
              </div>
            ) : (
              <div className="ace-sd-empty ace-sd-empty--compact">
                <p>No badges unlocked yet. Keep practicing daily to earn your first milestone badge.</p>
              </div>
            )}
          </section>

          {/* Leaderboard Preview (Real /api/tests/leaderboard) */}
          <section className="ace-card ace-sd-panel">
            <div className="ace-sd-panel-head">
              <div>
                <span className="ace-sd-section-kicker">Rankings</span>
                <h3>Leaderboard</h3>
              </div>
              <Link className="ace-btn ace-btn--ghost ace-btn--sm" to="/leaderboard">
                Full Board →
              </Link>
            </div>

            {!leaderboard.loaded ? (
              <div className="ace-sd-list-skeleton">
                <div className="ace-skeleton" style={{ height: '42px' }} />
                <div className="ace-skeleton" style={{ height: '42px' }} />
                <div className="ace-skeleton" style={{ height: '42px' }} />
              </div>
            ) : leaderboard.error || leaderboard.rows.length === 0 ? (
              <div className="ace-sd-empty ace-sd-empty--compact">
                <p>Rankings appear once students submit scored MCQ attempts.</p>
              </div>
            ) : (
              <div className="ace-sd-lb-list">
                {leaderboard.rows.map((row) => (
                  <div
                    key={`${row.studentId}-${row.rank}`}
                    className={`ace-sd-lb-row ${row.isCurrentUser ? 'ace-sd-lb-row--me' : ''}`}
                  >
                    <span className={`ace-sd-lb-rank ace-sd-lb-rank--${row.rank <= 3 ? row.rank : 'other'}`}>
                      #{row.rank}
                    </span>
                    <span className="ace-sd-lb-name">{row.name}</span>
                    <span className="ace-sd-lb-acc">{row.accuracy || 0}%</span>
                  </div>
                ))}
                {leaderboard.currentStudent && !leaderboard.rows.some((r) => r.studentId === leaderboard.currentStudent.studentId) ? (
                  <div className="ace-sd-lb-row ace-sd-lb-row--me">
                    <span className="ace-sd-lb-rank ace-sd-lb-rank--other">#{leaderboard.currentStudent.rank}</span>
                    <span className="ace-sd-lb-name">{leaderboard.currentStudent.name} (You)</span>
                    <span className="ace-sd-lb-acc">{leaderboard.currentStudent.accuracy || 0}%</span>
                  </div>
                ) : null}
              </div>
            )}
          </section>
        </div>
      </div>

      {/* ── Recent Attempts & Quick Tools ── */}
      <div className="ace-sd-two-col">
        <section className="ace-card ace-sd-panel">
          <div className="ace-sd-panel-head">
            <div>
              <span className="ace-sd-section-kicker">History</span>
              <h3>Recent Test Attempts</h3>
            </div>
            <Link className="ace-btn ace-btn--ghost ace-btn--sm" to="/performance">
              View All →
            </Link>
          </div>

          {loading ? (
            <div className="ace-sd-list-skeleton">
              <div className="ace-skeleton" style={{ height: '48px' }} />
              <div className="ace-skeleton" style={{ height: '48px' }} />
            </div>
          ) : practiceAttempts.length > 0 ? (
            <div className="ace-sd-attempts">
              {practiceAttempts.slice(0, 5).map((attempt) => (
                <div key={attempt.id} className="ace-sd-attempt-row">
                  <div className="ace-sd-attempt-info">
                    <strong>{attempt.chapter}</strong>
                    <span>{attempt.subject} · {attempt.date}</span>
                  </div>
                  <div className="ace-sd-attempt-score">
                    <span className={`ace-badge ${attempt.score >= 75 ? 'ace-badge--emerald' : attempt.score >= 50 ? 'ace-badge--gold' : 'ace-badge--neutral'}`}>
                      {attempt.score}%
                    </span>
                    <small>{attempt.correct}/{attempt.total}</small>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="ace-sd-empty ace-sd-empty--compact">
              <p>No test attempts recorded yet. Start a chapter quiz to track your scores here.</p>
            </div>
          )}
        </section>

        <section className="ace-card ace-sd-panel">
          <div className="ace-sd-panel-head">
            <div>
              <span className="ace-sd-section-kicker">Shortcuts</span>
              <h3>Study Toolkit</h3>
            </div>
          </div>
          <div className="ace-sd-shortcuts">
            <Link className="ace-sd-shortcut" to="/mcqs">
              <strong>Subject MCQs</strong>
              <span>Chapter-by-chapter banks</span>
            </Link>
            <Link className="ace-sd-shortcut" to="/mcqs/flps">
              <strong>Full Length Papers</strong>
              <span>180-MCQ timed simulations</span>
            </Link>
            <Link className="ace-sd-shortcut" to="/mcqs/past-papers">
              <strong>Past Papers</strong>
              <span>Official MDCAT &amp; NUMS keys</span>
            </Link>
            <Link className="ace-sd-shortcut" to="/flashcards">
              <strong>Flashcards</strong>
              <span>Spaced-repetition deck</span>
            </Link>
            <Link className="ace-sd-shortcut" to="/performance">
              <strong>Performance</strong>
              <span>Accuracy &amp; weak topics</span>
            </Link>
            <Link className="ace-sd-shortcut" to="/payments">
              <strong>Subscriptions</strong>
              <span>Unlock subject access</span>
            </Link>
          </div>
        </section>
      </div>
    </div>
  )
}
