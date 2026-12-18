import { useState, useEffect, useMemo } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import { toast } from 'react-hot-toast'
import API from '../services/api'
import MCQRenderer from '../components/MCQRenderer'
import './TestReview.css'
import '../styles/mcq-experience.css'

const compactImageList = (...values) => values.flatMap((value) => {
  if (!value) return []
  return Array.isArray(value) ? value.filter(Boolean) : [value]
})

const mcqQuestionImages = (mcq) => compactImageList(
  mcq?.questionImages,
  mcq?.questionImage,
  mcq?.questionImageUrl,
  mcq?.questionImageUrls,
  mcq?.imageUrl,
  mcq?.imageUrls,
  mcq?.images,
)

const mcqExplanationImages = (mcq) => compactImageList(
  mcq?.explanationImages,
  mcq?.explanationImage,
  mcq?.explanationImageUrl,
  mcq?.explanationImageUrls,
  mcq?.explanationImagesUrl,
)

const mcqOptionImages = (mcq, option, letter) => compactImageList(
  option?.images,
  option?.image,
  option?.imageUrl,
  option?.imageUrls,
  option?.src,
  option?.url,
  mcq?.[`option${letter}Images`],
  mcq?.[`option${letter}Image`],
  mcq?.[`option${letter}ImageUrl`],
  mcq?.[`option${letter}ImageUrls`],
)

function mapSessionToReviewState(session) {
  if (!session) return null
  const answers = Array.isArray(session.answers) ? session.answers : []
  const detailed = answers.map((ans) => {
    const selectedIndex = Number.isFinite(Number(ans.selectedIndex)) ? Number(ans.selectedIndex) : -1
    const skipped = selectedIndex < 0
    return {
      ...ans,
      id: ans.mcqId || ans._id,
      mcqId: ans.mcqId || ans._id,
      selectedIndex,
      correctIndex: Number.isFinite(Number(ans.correctIndex)) ? Number(ans.correctIndex) : 0,
      skipped,
      isCorrect: Boolean(ans.isCorrect) && !skipped,
    }
  })

  const correct = detailed.filter((item) => item.isCorrect && !item.skipped).length
  const skipped = detailed.filter((item) => item.skipped).length
  const wrong = detailed.length - correct - skipped

  return {
    subject: { name: session.subject || 'MDCAT' },
    chapter: {
      id: session.chapterId || '',
      name: session.chapterName || session.topic || 'Test Review',
    },
    result: {
      correct: Number.isFinite(Number(session.score)) ? Number(session.score) : correct,
      wrong,
      skipped,
      percentage: Number(session.percentage) || 0,
      totalQuestions: Number(session.totalQuestions) || detailed.length,
      detailed,
    },
  }
}

export default function TestReview() {
  const { sessionId } = useParams()
  const location = useLocation()
  const navigate = useNavigate()
  const [fetchedState, setFetchedState] = useState(null)
  const [loading, setLoading] = useState(() => !location.state?.result && Boolean(sessionId))
  const [savedStatus, setSavedStatus] = useState({})
  const [activeFilter, setActiveFilter] = useState(() => (location.state?.result?.wrong > 0 ? 'wrong' : 'all'))
  const [expandedExplanations, setExpandedExplanations] = useState({})
  const [allExpanded, setAllExpanded] = useState(false)

  const reviewState = location.state?.result ? location.state : fetchedState

  useEffect(() => {
    if (location.state?.result || !sessionId) {
      return undefined
    }
    let alive = true
    API.get(`/tests/${sessionId}`)
      .then((res) => {
        if (!alive) return
        const mapped = mapSessionToReviewState(res.data?.session)
        setFetchedState(mapped)
        if (mapped?.result?.wrong > 0) {
          setActiveFilter('wrong')
        } else {
          setActiveFilter('all')
        }
      })
      .catch(() => {
        if (alive) setFetchedState(null)
      })
      .finally(() => {
        if (alive) setLoading(false)
      })
    return () => {
      alive = false
    }
  }, [location.state, sessionId])

  useEffect(() => {
    if (!reviewState?.result?.detailed?.length) return
    const ids = reviewState.result.detailed.map((d) => d.id).filter(Boolean)
    if (!ids.length) return
    API.post('/flashcards/status', { mcqIds: ids })
      .then((res) => setSavedStatus(res.data.savedStatus || {}))
      .catch(() => {})
  }, [reviewState])

  const toggleFlashcard = (mcqId) => {
    if (!reviewState?.subject || !reviewState?.chapter) return
    API.post('/flashcards/toggle', {
      mcqId,
      subject: reviewState.subject.name,
      chapterId: reviewState.chapter.id,
    })
      .then((res) => {
        setSavedStatus((prev) => ({ ...prev, [mcqId]: res.data.saved }))
        toast.success(res.data.saved ? 'Saved to Flashcards' : 'Removed from Flashcards')
      })
      .catch(() => toast.error('Could not save flashcard'))
  }

  const toggleExplanation = (id) => {
    setExpandedExplanations((prev) => ({
      ...prev,
      [id]: !prev[id],
    }))
  }

  const toggleExpandAll = () => {
    if (allExpanded) {
      setExpandedExplanations({})
      setAllExpanded(false)
    } else {
      const next = {}
      ;(reviewState?.result?.detailed || []).forEach((item) => {
        next[String(item.id || item.mcqId)] = true
      })
      setExpandedExplanations(next)
      setAllExpanded(true)
    }
  }

  const filteredItems = useMemo(() => {
    const list = reviewState?.result?.detailed || []
    if (activeFilter === 'wrong') {
      return list.filter((item) => item.skipped || !item.isCorrect)
    }
    if (activeFilter === 'correct') {
      return list.filter((item) => item.isCorrect && !item.skipped)
    }
    if (activeFilter === 'skipped') {
      return list.filter((item) => item.skipped)
    }
    return list
  }, [activeFilter, reviewState?.result?.detailed])

  if (loading) {
    return (
      <div className="ace-study-page animate-fade-up">
        <div className="ace-card" style={{ padding: '48px 24px', display: 'grid', justifyItems: 'center', gap: '14px' }}>
          <div className="ace-spinner" />
          <p className="ace-study-sub">Loading test review…</p>
        </div>
      </div>
    )
  }

  if (!reviewState?.result || !reviewState?.subject || !reviewState?.chapter) {
    return (
      <div className="ace-study-page animate-fade-up">
        <div className="ace-card" style={{ padding: '48px 24px', display: 'grid', justifyItems: 'center', gap: '12px', textAlign: 'center' }}>
          <span className="ace-badge ace-badge--neutral">Unavailable</span>
          <h3 className="ace-study-title">Review data is unavailable</h3>
          <p className="ace-study-sub">Start a practice set or open a saved attempt from your Performance page.</p>
          <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', marginTop: '6px' }}>
            <Link className="ace-btn ace-btn--emerald" to="/mcqs">Back to Subjects</Link>
            <Link className="ace-btn ace-btn--ghost" to="/performance">View Performance</Link>
          </div>
        </div>
      </div>
    )
  }

  const { subject, chapter, result } = reviewState
  const detailedList = result.detailed || []
  const wrongCount = result.wrong ?? detailedList.filter((item) => item.skipped || !item.isCorrect).length
  const correctCount = result.correct ?? detailedList.filter((item) => item.isCorrect && !item.skipped).length
  const skippedCount = result.skipped ?? detailedList.filter((item) => item.skipped).length

  return (
    <div className="ace-study-page animate-fade-up">
      <section className="ace-card ace-result-hero">
        <div className="ace-result-score-ring">
          <strong>{result.percentage}%</strong>
          <span>{correctCount}/{detailedList.length}</span>
        </div>
        <div className="ace-study-banner-copy">
          <div className="ace-study-kicker">{subject.name}</div>
          <h1 className="ace-study-title">{chapter.name} Result Review</h1>
          <p className="ace-study-sub">
            {correctCount} correct · {wrongCount} wrong · {skippedCount} skipped
          </p>
        </div>
        <div className="ace-study-actions">
          <button className="ace-btn ace-btn--glass ace-btn--pill" type="button" onClick={() => navigate(-1)}>
            ← Back
          </button>
        </div>
      </section>

      <div className="ace-result-stats">
        <div className="ace-card ace-result-stat">
          <span>Correct Answers</span>
          <strong style={{ color: 'var(--ace-emerald)' }}>{correctCount}</strong>
        </div>
        <div className="ace-card ace-result-stat">
          <span>Wrong Answers</span>
          <strong style={{ color: 'var(--ace-coral)' }}>{wrongCount}</strong>
        </div>
        <div className="ace-card ace-result-stat">
          <span>Percentage</span>
          <strong style={{ color: 'var(--ace-emerald)' }}>{result.percentage}%</strong>
        </div>
      </div>

      <div className="ace-review-filter-bar">
        <div className="ace-review-tabs">
          <button
            type="button"
            className={`ace-pill-btn ${activeFilter === 'wrong' ? 'is-active' : ''}`}
            onClick={() => setActiveFilter('wrong')}
          >
            Wrong ({wrongCount})
          </button>
          <button
            type="button"
            className={`ace-pill-btn ${activeFilter === 'all' ? 'is-active' : ''}`}
            onClick={() => setActiveFilter('all')}
          >
            All ({detailedList.length})
          </button>
          <button
            type="button"
            className={`ace-pill-btn ${activeFilter === 'correct' ? 'is-active' : ''}`}
            onClick={() => setActiveFilter('correct')}
          >
            Correct ({correctCount})
          </button>
          {skippedCount > 0 && (
            <button
              type="button"
              className={`ace-pill-btn ${activeFilter === 'skipped' ? 'is-active' : ''}`}
              onClick={() => setActiveFilter('skipped')}
            >
              Skipped ({skippedCount})
            </button>
          )}
        </div>

        <button
          type="button"
          className="ace-btn ace-btn--sm"
          style={{ background: '#ffffff', color: '#004B3A', border: '1px solid rgba(255,255,255,0.9)', fontWeight: 700 }}
          onClick={toggleExpandAll}
        >
          {allExpanded ? 'Collapse All Explanations' : 'Expand All Explanations'}
        </button>
      </div>

      <div style={{ display: 'grid', gap: '16px' }}>
        {filteredItems.length === 0 ? (
          <div className="ace-card" style={{ textAlign: 'center', padding: '36px 20px', display: 'grid', justifyItems: 'center', gap: '10px' }}>
            {activeFilter === 'wrong' ? (
              <>
                <span className="ace-badge ace-badge--emerald">Perfect Score</span>
                <h3 style={{ margin: 0, color: 'var(--ace-emerald)' }}>No Wrong Answers</h3>
                <p className="ace-study-sub">You answered every question correctly in this test!</p>
                <button type="button" className="ace-btn ace-btn--emerald ace-btn--sm" onClick={() => setActiveFilter('all')}>
                  View All Questions ({detailedList.length})
                </button>
              </>
            ) : (
              <p className="ace-study-sub">No questions match this filter.</p>
            )}
          </div>
        ) : null}

        {filteredItems.map((item) => {
          const itemId = String(item.id || item.mcqId)
          const isExpanded = Boolean(expandedExplanations[itemId])
          const qNum = item.originalQuestionNumber || item.questionNumber || (detailedList.indexOf(item) + 1)
          const correctLetter = String.fromCharCode(65 + item.correctIndex)
          const selectedLetter = item.skipped || item.selectedIndex < 0 ? null : String.fromCharCode(65 + item.selectedIndex)

          return (
            <article
              key={itemId}
              className={`ace-card ace-review-card ${item.skipped ? 'ace-review-card--skipped' : item.isCorrect ? 'ace-review-card--correct' : 'ace-review-card--wrong'}`}
            >
              <div className="ace-review-card-head">
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                  <span className="ace-badge ace-badge--neutral">Q#{qNum}</span>
                  {item.subject && (
                    <span className="ace-badge ace-badge--blue">{item.subject}</span>
                  )}
                  <button
                    type="button"
                    onClick={() => toggleFlashcard(itemId)}
                    className="ace-btn ace-btn--ghost ace-btn--sm"
                    title="Save to Flashcards"
                  >
                    {savedStatus[itemId] ? '★ Saved' : '☆ Save'}
                  </button>
                </div>

                <span className={`ace-badge ${item.isCorrect && !item.skipped ? 'ace-badge--emerald' : item.skipped ? 'ace-badge--gold' : 'ace-badge--neutral'}`}>
                  {item.isCorrect && !item.skipped
                    ? `Key: ${correctLetter} · Correct`
                    : item.skipped
                      ? `Key: ${correctLetter} · Skipped`
                      : `Key: ${correctLetter} · Yours: ${selectedLetter}`}
                </span>
              </div>

              <div className="ace-exam-stem" style={{ fontSize: '15.5px' }}>
                <MCQRenderer text={item.questionText || item.question} images={mcqQuestionImages(item)} />
              </div>

              <div className="ace-review-options">
                {item.options.map((option, optionIndex) => {
                  const letter = String.fromCharCode(65 + optionIndex)
                  const isCorrectOption = item.correctIndex === optionIndex
                  const isSelectedOption = item.selectedIndex === optionIndex
                  const isWrongSelected = isSelectedOption && !isCorrectOption

                  let pillClass = 'ace-review-option'
                  if (isCorrectOption) pillClass += ' ace-review-option--correct'
                  else if (isWrongSelected) pillClass += ' ace-review-option--wrong'

                  return (
                    <div key={`${itemId}-${optionIndex}`} className={pillClass}>
                      <span className="ace-exam-option-letter" style={{ width: '28px', height: '28px', fontSize: '12px' }}>{letter}</span>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <MCQRenderer text={option?.text || option} images={mcqOptionImages(item, option, letter)} />
                      </div>
                      {isCorrectOption && (
                        <span className="ace-badge" style={{ background: '#16a34a', color: '#ffffff', borderColor: '#15803d', fontWeight: 700 }}>
                          {isSelectedOption ? '✓ Yours' : '✓ Key'}
                        </span>
                      )}
                      {isWrongSelected && (
                        <span className="ace-badge" style={{ background: '#dc2626', color: '#ffffff', borderColor: '#b91c1c', fontWeight: 700 }}>
                          ✗ Yours
                        </span>
                      )}
                    </div>
                  )
                })}
              </div>

              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px' }}>
                <button
                  type="button"
                  className="ace-btn ace-btn--ghost ace-btn--sm"
                  onClick={() => toggleExplanation(itemId)}
                >
                  {isExpanded ? '▲ Hide Explanation' : '▼ Show Explanation'}
                </button>

                <span style={{ fontSize: '12.5px', color: 'var(--ace-text-muted)' }}>
                  Official Key: <strong style={{ color: 'var(--ace-emerald)' }}>Option {correctLetter}</strong>
                </span>
              </div>

              {isExpanded && (
                <div className="ace-review-expl">
                  <div style={{ fontWeight: 800, color: 'var(--ace-blue)', marginBottom: '6px' }}>Step-by-Step Solution</div>
                  <MCQRenderer
                    text={item.explanationText || item.explanation || 'No explanation added yet.'}
                    images={mcqExplanationImages(item)}
                  />
                </div>
              )}
            </article>
          )
        })}
      </div>
    </div>
  )
}
