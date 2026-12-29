import { useEffect, useMemo, useState } from 'react'
import toast from 'react-hot-toast'
import API, { getCachedApiData, getUserFriendlyErrorMessage } from '../services/api'
import { useAuth } from '../context/AuthContext'
import './PlatformPages.css'

const SUBJECT_ACCENTS = {
  Biology: '#1DB884',
  Chemistry: '#7C5CFF',
  Physics: '#4A90E2',
  English: '#F59E0B',
}

const formatDate = (value) => {
  if (!value) return 'No attempts yet'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return 'No attempts yet'
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
}

function RankBadge({ rank }) {
  const podium = rank <= 3 ? ` leaderboard-rank--top leaderboard-rank--${rank}` : ''
  return <span className={`leaderboard-rank${podium}`}>#{rank}</span>
}

function LeaderboardTable({ rows = [], currentStudent, showSubject = false }) {
  const hasCurrentOutsideTop = currentStudent && !rows.some((row) => row.studentId === currentStudent.studentId)
  const visibleRows = hasCurrentOutsideTop ? [...rows, currentStudent] : rows

  if (!visibleRows.length) {
    return (
      <div className="ace-empty">
        <h3>No leaderboard data yet</h3>
        <p>Rankings will appear after students submit MCQ attempts.</p>
      </div>
    )
  }

  return (
    <div className="ace-table-wrap">
      <table className="ace-table">
        <thead>
          <tr>
            <th>Rank</th>
            <th>Student</th>
            {showSubject ? <th>Subjects</th> : null}
            <th>Accuracy</th>
            <th>Score</th>
            <th>Attempts</th>
            <th>Last Attempt</th>
          </tr>
        </thead>
        <tbody>
          {visibleRows.map((row) => (
            <tr key={`${row.studentId}-${row.rank}`} className={row.isCurrentUser ? 'is-me' : ''}>
              <td><RankBadge rank={row.rank} /></td>
              <td>
                <div className="leaderboard-student-cell">
                  <span className="leaderboard-avatar">{String(row.name || 'S').slice(0, 1).toUpperCase()}</span>
                  <div>
                    <strong>{row.name}</strong>
                    {row.isCurrentUser ? <small style={{ color: 'var(--ace-emerald)' }}>Your position</small> : <small>MDCAT Aspirant</small>}
                  </div>
                </div>
              </td>
              {showSubject ? <td><span style={{ fontSize: '12.5px', color: 'var(--ace-text-muted)' }}>{row.subjects?.join(', ') || 'All'}</span></td> : null}
              <td><strong style={{ color: 'var(--ace-emerald)' }}>{row.accuracy || 0}%</strong></td>
              <td>{row.totalScore || 0}/{row.totalQuestions || 0}</td>
              <td>{row.attempts || 0}</td>
              <td>{formatDate(row.lastAttemptAt)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

export default function PlatformLeaderboard() {
  const { user } = useAuth()
  const [data, setData] = useState(() => getCachedApiData('/tests/leaderboard', { limit: 50 }))
  const [loading, setLoading] = useState(() => !getCachedApiData('/tests/leaderboard', { limit: 50 }))
  const [activeTab, setActiveTab] = useState('overall')

  useEffect(() => {
    let alive = true
    if (!data) setLoading(true)
    API.get('/tests/leaderboard', { params: { limit: 50 } })
      .then((res) => {
        if (alive) setData(res.data)
      })
      .catch((error) => toast.error(getUserFriendlyErrorMessage(error, 'We could not load leaderboards right now.')))
      .finally(() => alive && setLoading(false))
    return () => { alive = false }
  }, [])

  const subjectTabs = data?.subjects || []
  const activeSubject = subjectTabs.find((item) => item.subject === activeTab)
  const currentRows = activeTab === 'overall' ? (data?.overall || []) : (activeSubject?.rows || [])
  const currentStudent = activeTab === 'overall' ? data?.currentStudent : activeSubject?.currentStudent
  const totalRanked = activeTab === 'overall' ? data?.summary?.totalRanked : activeSubject?.totalRanked
  const averageAccuracy = useMemo(() => {
    if (!currentRows.length) return 0
    return Math.round(currentRows.reduce((sum, row) => sum + (Number(row.accuracy) || 0), 0) / currentRows.length)
  }, [currentRows])

  const topThree = currentRows.slice(0, 3)

  return (
    <div className="ace-page animate-fade-up">
      <section className="ace-card ace-page-hero">
        <div className="ace-page-hero-copy">
          <div className="ace-kicker">Leaderboard</div>
          <h2 className="ace-page-title">
            {user?.role === 'student' ? 'Track your rank across MDCAT practice' : 'Student rankings by subject and overall performance'}
          </h2>
          <p className="ace-page-sub">Ranks update from submitted test attempts using weighted accuracy, attempted MCQs, and attempt volume.</p>
        </div>
      </section>

      <div className="ace-stat-grid ace-stat-grid--centered">
        <div className="ace-card ace-stat-card ace-stat-card--blue">
          <div className="ace-stat-top"><span>Total Ranked</span></div>
          <strong className="ace-stat-value">{loading ? '…' : totalRanked || 0}</strong>
          <span className="ace-stat-hint">{activeTab === 'overall' ? 'Overall students' : `${activeTab} students`}</span>
        </div>
        <div className="ace-card ace-stat-card ace-stat-card--emerald">
          <div className="ace-stat-top"><span>Average Accuracy</span></div>
          <strong className="ace-stat-value">{loading ? '…' : `${averageAccuracy}%`}</strong>
          <span className="ace-stat-hint">Visible top leaderboard average</span>
        </div>
        {user?.role === 'student' ? (
          <div className="ace-card ace-stat-card ace-stat-card--gold">
            <div className="ace-stat-top"><span>Your Rank</span></div>
            <strong className="ace-stat-value">{loading ? '…' : currentStudent ? `#${currentStudent.rank}` : '—'}</strong>
            <span className="ace-stat-hint">Based on your submitted attempts</span>
          </div>
        ) : null}
        <div className="ace-card ace-stat-card">
          <div className="ace-stat-top"><span>Subjects</span></div>
          <strong className="ace-stat-value">{loading ? '…' : data?.summary?.visibleSubjects?.length || 0}</strong>
          <span className="ace-stat-hint">{user?.role === 'teacher' ? 'Assigned subjects only' : 'MDCAT subjects'}</span>
        </div>
      </div>

      {!loading && topThree.length > 0 ? (
        <div className="ace-podium">
          {topThree.map((row) => (
            <div key={`podium-${row.studentId}-${row.rank}`} className={`ace-card ace-podium-card ace-podium-card--${row.rank}`}>
              <span className={`ace-badge ${row.rank === 1 ? 'ace-badge--gold' : row.rank === 2 ? 'ace-badge--emerald' : 'ace-badge--blue'}`}>
                Rank #{row.rank}
              </span>
              <strong style={{ fontSize: '1.05rem', color: 'var(--ace-text-primary)' }}>{row.name}</strong>
              <span style={{ fontSize: '1.35rem', fontWeight: 800, color: row.rank === 1 ? 'var(--ace-gold)' : 'var(--ace-emerald)' }}>
                {row.accuracy || 0}%
              </span>
              <small style={{ color: 'var(--ace-text-muted)' }}>
                {row.totalScore || 0}/{row.totalQuestions || 0} · {row.attempts || 0} attempts
              </small>
            </div>
          ))}
        </div>
      ) : null}

      <section className="ace-card ace-panel">
        <div className="ace-panel-head">
          <div>
            <div className="ace-kicker">Rankings</div>
            <h2 className="ace-panel-title">{activeTab === 'overall' ? 'Overall leaderboard' : `${activeTab} leaderboard`}</h2>
          </div>
          <div className="ace-tabs" role="tablist" aria-label="Leaderboard scope">
            <button className={`ace-tab ${activeTab === 'overall' ? 'is-active' : ''}`} type="button" onClick={() => setActiveTab('overall')}>Overall</button>
            {subjectTabs.map((subject) => (
              <button
                key={subject.subject}
                className={`ace-tab ${activeTab === subject.subject ? 'is-active' : ''}`}
                type="button"
                onClick={() => setActiveTab(subject.subject)}
              >
                {subject.subject}
              </button>
            ))}
          </div>
        </div>
        {loading ? (
          <div className="ace-empty">
            <div className="ace-spinner" />
            <h3>Loading leaderboard</h3>
            <p>Calculating latest student rankings.</p>
          </div>
        ) : (
          <LeaderboardTable rows={currentRows} currentStudent={currentStudent} showSubject={activeTab === 'overall'} />
        )}
      </section>
    </div>
  )
}