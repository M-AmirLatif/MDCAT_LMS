import { useState, useEffect, useMemo } from 'react'
import { Helmet } from 'react-helmet-async'
import { useNavigate } from 'react-router-dom'
import { toast } from 'react-hot-toast'
import API, { getCachedApiData, getUserFriendlyErrorMessage } from '../services/api'
import { useAuth } from '../context/AuthContext'
import MCQRenderer from './MCQRenderer'

export default function PlatformFlashcards() {
  const { user } = useAuth()
  const navigate = useNavigate()
  
  const cachedStats = getCachedApiData('/flashcards/stats')
  const cachedDue = getCachedApiData('/flashcards/due')
  const [stats, setStats] = useState(() => (cachedStats ? { total: cachedStats.total, due: cachedStats.due } : null))
  const [cards, setCards] = useState(() => cachedDue?.flashcards || [])
  const [loading, setLoading] = useState(() => !(cachedStats && cachedDue))
  const [currentIndex, setCurrentIndex] = useState(0)
  const [showAnswer, setShowAnswer] = useState(false)
  const [reviewing, setReviewing] = useState(false)

  const loadData = async (forceFresh = false) => {
    if (!stats) setLoading(true)
    try {
      const reqOpts = forceFresh ? { skipQueryCache: true } : undefined
      const [statsRes, cardsRes] = await Promise.all([
        API.get('/flashcards/stats', reqOpts),
        API.get('/flashcards/due', reqOpts)
      ])
      setStats({ total: statsRes.data.total, due: statsRes.data.due })
      setCards(cardsRes.data.flashcards || [])
    } catch (err) {
      // Silently fail - show empty state instead of error toast
      if (!stats) {
        setStats({ total: 0, due: 0 })
        setCards([])
      }
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadData()
  }, [])

  const currentCard = cards[currentIndex]

  const handleRate = async (quality) => {
    if (reviewing || !currentCard) return
    setReviewing(true)
    try {
      await API.put(`/flashcards/${currentCard._id}/review`, { quality })
      
      const newDueCount = Math.max(0, stats.due - 1)
      setStats(s => ({ ...s, due: newDueCount }))
      
      if (currentIndex < cards.length - 1) {
        setShowAnswer(false)
        setCurrentIndex(prev => prev + 1)
      } else {
        setShowAnswer(false)
        await loadData(true)
        setCurrentIndex(0)
      }
    } catch (err) {
      toast.error('Could not save review')
    } finally {
      setReviewing(false)
    }
  }

  if (loading) {
    return (
      <div className="ace-page animate-fade-up">
        <div className="ace-card ace-empty" style={{ padding: '60px 20px' }}>
          <div className="ace-spinner" />
          <p>Loading flashcards…</p>
        </div>
      </div>
    )
  }

  return (
    <div className="ace-page animate-fade-up">
      <Helmet>
        <title>Spaced Repetition Flashcards | AceMDCAT</title>
      </Helmet>

      <section className="ace-card ace-page-hero">
        <div className="ace-page-hero-copy">
          <div className="ace-kicker">Spaced Repetition</div>
          <h1 className="ace-page-title">Flashcards</h1>
          <p className="ace-page-sub">Master your weak concepts using SM-2 spaced repetition. Cards adapt to your recall rating.</p>
        </div>
        <div className="ace-actions">
          <span className="ace-badge ace-badge--neutral">{stats ? `${stats.total} Total Saved` : 'Loading…'}</span>
          <span className={`ace-badge ${stats?.due > 0 ? 'ace-badge--gold' : 'ace-badge--emerald'}`}>
            {stats ? `${stats.due} Due Today` : '…'}
          </span>
        </div>
      </section>

      {!currentCard ? (
        <section className="ace-card ace-empty" style={{ padding: '56px 24px' }}>
          <span className="ace-badge ace-badge--emerald">All Caught Up</span>
          <h2>You&apos;re all caught up!</h2>
          <p>
            There are no flashcards due for review right now.
            Take a chapter test and save difficult questions to build your deck.
          </p>
          <button className="ace-btn ace-btn--emerald ace-btn--pill" type="button" onClick={() => navigate('/mcqs')}>
            Practice Subject MCQs →
          </button>
        </section>
      ) : (
        <section className="ace-card ace-flashcard">
          <div className="ace-flashcard-head">
            <span className="ace-badge ace-badge--blue">{currentCard.subject}</span>
            <span style={{ fontSize: '13px', fontWeight: 700, color: 'var(--ace-text-muted)' }}>
              Card {currentIndex + 1} of {cards.length}
            </span>
          </div>

          <div className="ace-flashcard-body">
            <div style={{ fontSize: '1.125rem', lineHeight: 1.6, fontWeight: 600, color: 'var(--ace-text-primary)' }}>
              <MCQRenderer text={currentCard.mcqId?.question} />
            </div>

            {!showAnswer ? (
              <div style={{ display: 'flex', justifyContent: 'center', paddingTop: '12px' }}>
                <button
                  className="ace-btn ace-btn--emerald ace-btn--pill"
                  style={{ minWidth: '210px' }}
                  type="button"
                  onClick={() => setShowAnswer(true)}
                >
                  Reveal Answer
                </button>
              </div>
            ) : (
              <div className="animate-fade-up" style={{ display: 'grid', gap: '20px' }}>
                <div className="ace-flashcard-answer">
                  <div className="ace-kicker">Correct Answer</div>
                  <MCQRenderer
                    text={
                      currentCard.mcqId?.options[currentCard.mcqId?.correctOptionIndex]?.text ||
                      currentCard.mcqId?.options[currentCard.mcqId?.correctOptionIndex]
                    }
                  />

                  {(currentCard.mcqId?.explanationText || currentCard.mcqId?.explanation) && (
                    <div style={{ marginTop: '8px', paddingTop: '12px', borderTop: '1px solid var(--ace-border-subtle)' }}>
                      <div className="ace-kicker" style={{ color: 'var(--ace-blue)', marginBottom: '6px' }}>Explanation</div>
                      <MCQRenderer text={currentCard.mcqId.explanationText || currentCard.mcqId.explanation} />
                    </div>
                  )}
                </div>

                <div style={{ textAlign: 'center', display: 'grid', gap: '12px' }}>
                  <p style={{ margin: 0, color: 'var(--ace-text-muted)', fontSize: '0.875rem' }}>
                    How well did you remember this?
                  </p>
                  <div style={{ display: 'flex', gap: '10px', justifyContent: 'center', flexWrap: 'wrap' }}>
                    <button
                      className="ace-btn ace-btn--ghost ace-btn--sm"
                      style={{ color: 'var(--ace-coral)', borderColor: 'var(--ace-coral-border)' }}
                      type="button"
                      onClick={() => handleRate(0)}
                      disabled={reviewing}
                    >
                      Blackout (0)
                    </button>
                    <button
                      className="ace-btn ace-btn--ghost ace-btn--sm"
                      style={{ color: '#fb923c', borderColor: 'rgba(251, 146, 60, 0.35)' }}
                      type="button"
                      onClick={() => handleRate(1)}
                      disabled={reviewing}
                    >
                      Incorrect (1)
                    </button>
                    <button
                      className="ace-btn ace-btn--ghost ace-btn--sm"
                      style={{ color: 'var(--ace-gold)', borderColor: 'var(--ace-gold-border)' }}
                      type="button"
                      onClick={() => handleRate(3)}
                      disabled={reviewing}
                    >
                      Hard (3)
                    </button>
                    <button
                      className="ace-btn ace-btn--emerald ace-btn--sm"
                      type="button"
                      onClick={() => handleRate(4)}
                      disabled={reviewing}
                    >
                      Good (4)
                    </button>
                    <button
                      className="ace-btn ace-btn--primary ace-btn--sm"
                      type="button"
                      onClick={() => handleRate(5)}
                      disabled={reviewing}
                    >
                      Perfect (5)
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        </section>
      )}
    </div>
  )
}
