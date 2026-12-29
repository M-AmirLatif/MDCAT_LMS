import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import API, { getCachedApiData } from '../../services/api'
import useStudentPerformanceData from '../../hooks/useStudentPerformanceData'
import { AceSubjectTrendChart } from '../../components/charts/AceCharts'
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
  Biology: '#004B3A',
  Chemistry: '#1D4ED8',
  Physics: '#FF5A36',
  English: '#7C3AED',
  'Logical Reasoning': '#0E7490',
  FLPs: '#004B3A',
  'Past Papers': '#FF5A36',
}

const MOMENTUM_SUBJECTS = ['Biology', 'Chemistry', 'Physics', 'English']

const clampPercent = (value) => Math.max(0, Math.min(100, Number(value) || 0))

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
    <svg viewBox="0 0 24 24" width="16" height="16" fill="none" aria-hidden="true">
      <path d={strokes[subject] || strokes.FLPs} stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

function HeroAccuracyRing({ value = 0, loading = false }) {
  const pct = loading ? 0 : clampPercent(value)
  const radius = 46
  const circumference = 2 * Math.PI * radius
  const offset = circumference - (pct / 100) * circumference

  return (
    <div className="ace-sd-hero-ring" aria-label={`Overall accuracy ${pct}%`}>
      <svg viewBox="0 0 112 112" width="112" height="112">
        <defs>
          <linearGradient id="aceHeroRingGrad" x1="0" y1="0" x2="112" y2="112" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#D4F34A" />
            <stop offset="100%" stopColor="#7BE495" />
          </linearGradient>
        </defs>
        <circle className="ace-sd-hero-ring-track" cx="56" cy="56" r={radius} />
        <circle
          className="ace-sd-hero-ring-fill"
          cx="56"
          cy="56"
          r={radius}
          stroke="url(#aceHeroRingGrad)"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
        />
      </svg>
      <div className="ace-sd-hero-ring-center">
        <strong>{loading ? '…' : `${pct}%`}</strong>
        <span>Accuracy</span>
      </div>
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
  const height = 270
  const pad = { top: 20, right: 28, bottom: 40, left: 52 }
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
            <text className="ace-sd-chart-avg-label" x={width - pad.right} y={Math.max(14, yFor(overall) - 7)} textAnchor="end">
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
                  r={hasRows ? 3.8 : 0}
                />
              ))}
            </g>
          )
        })}
        {chartRows.map((row, index) => (
          index % visibleLabelStep === 0 || index === chartRows.length - 1 ? (
            <text key={`${row.attemptLabel}-${index}`} className="ace-sd-chart-x" x={xFor(index)} y={height - 10} textAnchor="middle">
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
  const cachedFlashcards = getCachedApiData('/flashcards/stats')
  const cachedLeaderboard = getCachedApiData('/tests/leaderboard', { limit: 4 })
  const [flashcardStats, setFlashcardStats] = useState(() => (
    cachedFlashcards
      ? { total: Number(cachedFlashcards.total) || 0, due: Number(cachedFlashcards.due) || 0, loaded: true }
      : { total: 0, due: 0, loaded: false }
  ))
  const [leaderboard, setLeaderboard] = useState(() => (
    cachedLeaderboard
      ? {
          rows: Array.isArray(cachedLeaderboard.overall) ? cachedLeaderboard.overall.slice(0, 4) : [],
          currentStudent: cachedLeaderboard.currentStudent || null,
          loaded: true,
          error: false,
        }
      : { rows: [], currentStudent: null, loaded: false, error: false }
  ))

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

    API.get('/tests/leaderboard', { params: { limit: 4 } })
      .then((res) => {
        if (!alive) return
        setLeaderboard({
          rows: Array.isArray(res.data?.overall) ? res.data.overall.slice(0, 4) : [],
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
  const myRank = leaderboard.currentStudent?.rank || null

  return (
    <div className="ace-sd">
      {/* ── Atmospheric Hero Banner ── */}
      <section className="ace-sd-hero ace-card">
        <svg className="ace-sd-hero-ecg" viewBox="0 0 600 90" fill="none" aria-hidden="true">
          <path
            d="M0 55h140l18-24 16 42 20-58 18 62 16-22h110l14-18 12 30 16-44 14 48 12-16h194"
            stroke="url(#aceEcgGrad)"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <defs>
            <linearGradient id="aceEcgGrad" x1="0" y1="45" x2="600" y2="45" gradientUnits="userSpaceOnUse">
              <stop stopColor="rgba(24,214,163,0)" />
              <stop offset="0.35" stopColor="rgba(24,214,163,0.38)" />
              <stop offset="0.7" stopColor="rgba(34,211,238,0.42)" />
              <stop offset="1" stopColor="rgba(34,211,238,0)" />
            </linearGradient>
          </defs>
        </svg>

        <div className="ace-sd-hero-left">
          <h1 className="ace-sd-hero-title">
            Hi {firstName}!
          </h1>
          <p className="ace-sd-hero-sub">
            Your <span>MDCAT</span> preparation is in motion
            {hasAttempts
              ? ` · ${summary.totalAttempted} of ${summary.totalMcqs || 0} MCQs attempted`
              : summary.totalMcqs > 0
                ? ` · ${summary.totalMcqs.toLocaleString()} total MCQs available`
                : ''}.
          </p>

          <div className="ace-sd-hero-actions">
            <Link className="ace-btn ace-btn--emerald ace-btn--pill" to="/mcqs">
              Practice Subjects →
            </Link>
            <Link className="ace-btn ace-btn--glass ace-btn--pill" to="/mcqs/flps">
              <svg viewBox="0 0 24 24" width="15" height="15" fill="none" aria-hidden="true">
                <rect x="5" y="4" width="14" height="16" rx="2" stroke="currentColor" strokeWidth="1.9" />
                <path d="M9 9h6M9 13h6" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" />
              </svg>
              Full Length Papers
            </Link>
            <Link className="ace-btn ace-btn--glass ace-btn--pill" to="/mcqs/past-papers">
              <svg viewBox="0 0 24 24" width="15" height="15" fill="none" aria-hidden="true">
                <path d="M7 4h7l5 5v11a1.5 1.5 0 0 1-1.5 1.5h-10A1.5 1.5 0 0 1 6 20V5.5A1.5 1.5 0 0 1 7.5 4Z" stroke="currentColor" strokeWidth="1.9" />
                <path d="M14 4v5h5" stroke="currentColor" strokeWidth="1.9" strokeLinejoin="round" />
              </svg>
              Past Papers
            </Link>
          </div>
        </div>

        <div className="ace-sd-hero-center">
          <HeroAccuracyRing value={summary.overallAccuracy} loading={loading} />
        </div>

        <div className="ace-sd-hero-kpis">
          <Link className="ace-sd-mini-card" to="/flashcards">
            <div className="ace-sd-mini-icon ace-sd-mini-icon--blue" aria-hidden="true">
              <svg viewBox="0 0 24 24" width="20" height="20" fill="none">
                <rect x="5" y="6" width="14" height="14" rx="2.5" stroke="currentColor" strokeWidth="1.9" />
                <path d="M8 3.5h8M9.5 12h5" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" />
              </svg>
            </div>
            <div className="ace-sd-mini-copy">
              <strong>{!flashcardStats.loaded ? '…' : flashcardStats.due}</strong>
              <span>Flashcards Due</span>
            </div>
            <span className="ace-sd-mini-arrow" aria-hidden="true">›</span>
          </Link>

          <Link className="ace-sd-mini-card" to="/leaderboard">
            <div className="ace-sd-mini-icon ace-sd-mini-icon--gold" aria-hidden="true">
              <svg viewBox="0 0 24 24" width="20" height="20" fill="none">
                <path d="M8 4h8v5a4 4 0 0 1-8 0V4Z" stroke="currentColor" strokeWidth="1.9" />
                <path d="M8 6H5.5a1.5 1.5 0 0 0 0 3H8M16 6h2.5a1.5 1.5 0 0 1 0 3H16M12 13v4M8.5 20h7" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" />
              </svg>
            </div>
            <div className="ace-sd-mini-copy">
              <span>{myRank ? 'Your Rank' : 'Practice Streak'}</span>
              <strong>
                {myRank
                  ? `#${myRank}`
                  : `${streakDays} ${streakDays === 1 ? 'Day' : 'Days'}`}
              </strong>
            </div>
            <span className="ace-sd-mini-arrow" aria-hidden="true">›</span>
          </Link>
        </div>
      </section>

      {/* ── Error Banner ── */}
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
            <span className="ace-badge ace-badge--emerald">Continue Practicing</span>
            <div>
              <h2>{resumableDraft.subject.replace(/-/g, ' ')} — Paused Quiz</h2>
              <p>
                Question {resumableDraft.currentIndex + 1} of {resumableDraft.total} · {resumableDraft.answeredCount} answered
              </p>
            </div>
          </div>
          <Link
            className="ace-btn ace-btn--emerald ace-btn--pill"
            to={`/mcqs/${resumableDraft.subject}/${resumableDraft.chapterId}/attempt`}
          >
            Resume →
          </Link>
        </section>
      ) : null}

      {/* ── 3-Column Bento Row: Subject-wise Performance | Recent Attempts | Leaderboard ── */}
      <div className="ace-sd-bento-3">
        {/* Col 1: Subject-wise Performance */}
        <section className="ace-card ace-sd-panel">
          <div className="ace-sd-panel-head">
            <h3>Subject-wise Performance</h3>
            <Link className="ace-sd-link" to="/performance">
              View Details →
            </Link>
          </div>

          <div className="ace-sd-subj-list">
            {visibleSubjects.slice(0, 5).map((subject) => {
              const accent = SUBJECT_ACCENTS[subject.name] || '#18D6A3'
              const accuracy = clampPercent(subject.accuracy)
              return (
                <Link
                  key={subject.id}
                  className="ace-sd-subj-row"
                  to={getSubjectRoute(subject.id)}
                  style={{ '--subj-accent': accent }}
                >
                  <span className="ace-sd-subj-dot">
                    <SubjectGlyph subject={subject.name} />
                  </span>
                  <span className="ace-sd-subj-name">{subject.name}</span>
                  <div className="ace-sd-subj-bar" aria-hidden="true">
                    <div
                      className="ace-sd-subj-bar-fill"
                      style={{ width: `${loading ? 0 : accuracy}%` }}
                    />
                  </div>
                  <strong className="ace-sd-subj-pct">
                    {loading ? '…' : `${accuracy}%`}
                  </strong>
                </Link>
              )
            })}
          </div>
        </section>

        {/* Col 2: Recent Test Attempts */}
        <section className="ace-card ace-sd-panel">
          <div className="ace-sd-panel-head">
            <h3>Recent Test Attempts</h3>
            <Link className="ace-sd-link" to="/performance">
              View All →
            </Link>
          </div>

          {loading ? (
            <div className="ace-sd-list-skeleton">
              <div className="ace-skeleton" style={{ height: '50px' }} />
              <div className="ace-skeleton" style={{ height: '50px' }} />
              <div className="ace-skeleton" style={{ height: '50px' }} />
            </div>
          ) : practiceAttempts.length > 0 ? (
            <div className="ace-sd-attempts">
              {practiceAttempts.slice(0, 4).map((attempt) => {
                const tone =
                  attempt.score >= 75
                    ? 'emerald'
                    : attempt.score >= 50
                      ? 'gold'
                      : 'blue'
                return (
                  <div key={attempt.id} className="ace-sd-attempt-row">
                    <span className="ace-sd-attempt-doc" aria-hidden="true">
                      <svg viewBox="0 0 24 24" width="16" height="16" fill="none">
                        <rect x="5" y="4" width="14" height="16" rx="2.5" stroke="currentColor" strokeWidth="1.8" />
                        <path d="M9 9h6M9 13h4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
                      </svg>
                    </span>
                    <div className="ace-sd-attempt-info">
                      <strong>{attempt.chapter}</strong>
                      <span>{attempt.subject} · {attempt.date}</span>
                    </div>
                    <span className={`ace-sd-score-pill ace-sd-score-pill--${tone}`}>
                      {attempt.score}%
                    </span>
                  </div>
                )
              })}
            </div>
          ) : (
            <div className="ace-sd-empty ace-sd-empty--compact">
              <p>No test attempts recorded yet. Start a subject quiz to track your scores here.</p>
              <Link className="ace-btn ace-btn--emerald ace-btn--sm" to="/mcqs">
                Start Quiz
              </Link>
            </div>
          )}
        </section>

        {/* Col 3: Leaderboard Preview */}
        <section className="ace-card ace-sd-panel">
          <div className="ace-sd-panel-head">
            <h3>Leaderboard Preview</h3>
            <Link className="ace-sd-link" to="/leaderboard">
              View Leaderboard →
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
                    {row.rank}
                  </span>
                  <span className="ace-sd-lb-avatar" aria-hidden="true">
                    {String(row.name || 'S').slice(0, 1).toUpperCase()}
                  </span>
                  <span className="ace-sd-lb-name">{row.name}</span>
                  <span className="ace-sd-lb-acc">{row.accuracy || 0}%</span>
                </div>
              ))}
              {leaderboard.currentStudent && !leaderboard.rows.some((r) => r.studentId === leaderboard.currentStudent.studentId) ? (
                <div className="ace-sd-lb-row ace-sd-lb-row--me">
                  <span className="ace-sd-lb-rank ace-sd-lb-rank--other">{leaderboard.currentStudent.rank}</span>
                  <span className="ace-sd-lb-avatar" aria-hidden="true">
                    {String(leaderboard.currentStudent.name || 'Y').slice(0, 1).toUpperCase()}
                  </span>
                  <span className="ace-sd-lb-name">{leaderboard.currentStudent.name}</span>
                  <span className="ace-sd-lb-acc">{leaderboard.currentStudent.accuracy || 0}%</span>
                </div>
              ) : null}
            </div>
          )}
        </section>
      </div>

      {/* ── Secondary Row: Subject Momentum + Achievements & Study Toolkit ── */}
      <div className="ace-sd-two-col">
        <section className="ace-card ace-sd-panel">
          <div className="ace-sd-panel-head">
            <div>
              <span className="ace-sd-section-kicker">Progress</span>
              <h3>Subject Momentum</h3>
            </div>
            <div className="ace-sd-panel-chips">
              {hasAttempts ? (
                <>
                  <span className="ace-badge ace-badge--emerald">Best: {summary.bestSubject}</span>
                  {visibleSubjects.filter((s) => (Number(s.attemptedMcqs) || 0) > 0).length >= 2 && summary.weakestSubject !== summary.bestSubject ? (
                    <span className="ace-badge ace-badge--gold">Focus: {summary.weakestSubject}</span>
                  ) : null}
                </>
              ) : null}
            </div>
          </div>

          {loading ? (
            <div className="ace-sd-chart-skeleton ace-skeleton" />
          ) : performanceTrend.length > 0 ? (
            <AceSubjectTrendChart
              data={performanceTrend}
              subjects={MOMENTUM_SUBJECTS}
              overallAccuracy={summary.overallAccuracy}
              height={265}
            />
          ) : (
            <div className="ace-sd-empty">
              <div className="ace-sd-empty-orb" />
              <h4>No momentum data yet</h4>
              <p>Complete your first chapter or FLP test to unlock subject-by-subject accuracy trends.</p>
            </div>
          )}
        </section>

        <div className="ace-sd-side-stack">
          <section className="ace-card ace-sd-panel">
            <div className="ace-sd-panel-head">
              <div>
                <span className="ace-sd-section-kicker">Milestones</span>
                <h3>Your Achievements</h3>
              </div>
              <span className="ace-badge ace-badge--gold">{badges.length} Unlocked</span>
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

          <section className="ace-card ace-sd-panel">
            <div className="ace-sd-panel-head">
              <div>
                <span className="ace-sd-section-kicker">Quick Access</span>
                <h3>Study Toolkit</h3>
              </div>
            </div>
            <div className="ace-sd-shortcuts">
              <Link className="ace-sd-shortcut" to="/mcqs">
                <strong>All MCQs</strong>
                <span>{loading ? 'Loading total MCQs…' : `${summary.totalMcqs || 0} total MCQs`}</span>
              </Link>
              <Link className="ace-sd-shortcut" to="/mcqs/flps">
                <strong>FLPs</strong>
                <span>Full-length mocks</span>
              </Link>
              <Link className="ace-sd-shortcut" to="/mcqs/past-papers">
                <strong>Past Papers</strong>
                <span>MDCAT &amp; NUMS keys</span>
              </Link>
              <Link className="ace-sd-shortcut" to="/payments">
                <strong>Subscriptions</strong>
                <span>Unlock subjects</span>
              </Link>
            </div>
          </section>
        </div>
      </div>
    </div>
  )
}
