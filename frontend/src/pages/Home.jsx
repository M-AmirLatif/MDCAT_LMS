import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Link, useLocation } from 'react-router-dom'
import { Helmet } from 'react-helmet-async'
import ThemeToggle from '../components/ThemeToggle'
import { API_BASE_URL } from '../services/api'
import { getAuthUser } from '../services/authStorage'
import { openSocialCommunityModal } from '../components/SocialCommunityModal'
import './Home.css'
import '../styles/public-auth.css'

const PUBLIC_STATS_CACHE_KEY = 'mdcat-public-stats-v1'

const readCachedPublicStats = () => {
  try {
    const cached = JSON.parse(localStorage.getItem(PUBLIC_STATS_CACHE_KEY) || 'null')
    if (cached?.savedAt < Date.now() - 24 * 60 * 60 * 1000) return undefined
    return cached?.data?.success ? cached.data : undefined
  } catch {
    return undefined
  }
}

function Icon({ name }) {
  const common = { viewBox: '0 0 24 24', fill: 'none', 'aria-hidden': true }
  const paths = {
    people: <><circle cx="9" cy="8" r="3" stroke="currentColor" strokeWidth="2" /><path d="M3.5 20a5.5 5.5 0 0 1 11 0" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /><circle cx="17" cy="9" r="2.5" stroke="currentColor" strokeWidth="2" /><path d="M15.5 15.5A5 5 0 0 1 21 20" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></>,
    chart: <><path d="M4 19V5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /><path d="M4 19h16" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /><path d="m7 15 3-4 3 2 4-7" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></>,
    medical: <><path d="M9 3h6v5h5v6h-5v7H9v-7H4V8h5V3Z" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" /></>,
    trophy: <><path d="M8 4h8v5a4 4 0 0 1-8 0V4Z" stroke="currentColor" strokeWidth="2" /><path d="M8 6H4v2a4 4 0 0 0 4 4M16 6h4v2a4 4 0 0 1-4 4M12 13v5M8 21h8" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></>,
  }
  return <svg {...common}>{paths[name]}</svg>
}

function formatStat(value) {
  if (value === null || value === undefined) return '0'
  if (value >= 1000) return `${(value / 1000).toFixed(1)}K`
  return String(value)
}

export default function Home() {
  const user = getAuthUser()
  const [menuOpen, setMenuOpen] = useState(false)
  const location = useLocation()
  
  const getSeoContent = () => {
    switch (location.pathname) {
      case '/start-free-mdcat-2026':
      case '/free-mdcat-preparation':
        return {
          title: "Free MDCAT 2026 Preparation | ACEMDCAT",
          desc: "Start your free MDCAT 2026 preparation with chapter-wise MCQs, timed test sessions, detailed explanations, and performance tracking.",
          heading: "Free MDCAT 2026 Preparation",
          subheading: "Faster, Smarter",
          headingLine3: "Preparation at Home",
          p: "Focused MDCAT preparation from the comfort of your home. Real chapters, MCQs, and analytics, all in one platform."
        };
      case '/mdcat-biology-mcqs':
        return {
          title: "Free MDCAT Biology MCQs 2026 | Chapter Wise | ACEMDCAT",
          desc: "Practice chapter-wise Biology MCQs for MDCAT 2026. Real test environment, timer-based quizzes, and detailed explanations.",
          heading: "Free MDCAT Biology MCQs",
          subheading: "Chapter Wise Practice",
          headingLine3: "For MDCAT 2026",
          p: "Master Biology with our extensive collection of chapter-wise MCQs designed for MDCAT 2026.",
          subject: 'Biology',
          benefits: 'Focus on Cellular Life, Human Physiology, and Genetics. Practice timed tests and get instant explanations for Biology concepts.',
          topics: ['Cell Biology', 'Biological Molecules', 'Microbiology', 'Kingdom Animalia', 'Human Physiology', 'Bioenergetics', 'Biotechnology', 'Evolution and Genetics'],
          faq: [
             {q: "Is MDCAT Biology chapter-wise practice free?", a: "Yes, our entire MDCAT Biology MCQ bank is completely free to practice."},
             {q: "Does this cover the PMDC MDCAT 2026 Biology syllabus?", a: "Absolutely. The MCQs are organized strictly according to the latest PMDC MDCAT 2026 Biology syllabus."}
          ]
        };
      case '/mdcat-chemistry-mcqs':
        return {
          title: "Free MDCAT Chemistry MCQs 2026 | Chapter Wise | ACEMDCAT",
          desc: "Practice chapter-wise Chemistry MCQs for MDCAT 2026. Real test environment, timer-based quizzes, and detailed explanations.",
          heading: "Free MDCAT Chemistry MCQs",
          subheading: "Chapter Wise Practice",
          headingLine3: "For MDCAT 2026",
          p: "Master Chemistry with our extensive collection of chapter-wise MCQs designed for MDCAT 2026.",
          subject: 'Chemistry',
          benefits: 'Sharpen your Organic and Inorganic Chemistry concepts. Solve complex equations and conceptual MCQs effortlessly.',
          topics: ['Physical Chemistry', 'Inorganic Chemistry', 'Organic Chemistry', 'Macromolecules', 'Environmental Chemistry', 'Transition Elements'],
          faq: [
             {q: "Are explanations provided for MDCAT Chemistry MCQs?", a: "Yes, detailed explanations and balanced chemical equations are provided after you complete each quiz."},
             {q: "Are the Chemistry MCQs chapter-wise?", a: "Yes, you can select specific chapters like Organic Chemistry or Physical Chemistry to focus your practice."}
          ]
        };
      case '/mdcat-physics-mcqs':
        return {
          title: "Free MDCAT Physics MCQs 2026 | Chapter Wise | ACEMDCAT",
          desc: "Practice chapter-wise Physics MCQs for MDCAT 2026. Real test environment, timer-based quizzes, and detailed explanations.",
          heading: "Free MDCAT Physics MCQs",
          subheading: "Chapter Wise Practice",
          headingLine3: "For MDCAT 2026",
          p: "Master Physics with our extensive collection of chapter-wise MCQs designed for MDCAT 2026.",
          subject: 'Physics',
          benefits: 'Improve your numerical problem-solving speed and conceptual clarity across all MDCAT Physics topics.',
          topics: ['Force and Motion', 'Work and Energy', 'Rotational and Circular Motion', 'Waves', 'Thermodynamics', 'Electrostatics', 'Current Electricity', 'Electromagnetism', 'Modern Physics'],
          faq: [
             {q: "How can I improve my MDCAT Physics numericals?", a: "By practicing with our timed quizzes. Every Physics numerical comes with a step-by-step solution after submission."},
             {q: "Is the MDCAT Physics test bank free?", a: "Yes, all Physics chapters and MCQs are 100% free for MDCAT 2026 students."}
          ]
        };
      case '/mdcat-english-mcqs':
        return {
          title: "Free MDCAT English MCQs 2026 | Chapter Wise | ACEMDCAT",
          desc: "Practice chapter-wise English MCQs for MDCAT 2026. Real test environment, timer-based quizzes, and detailed explanations.",
          heading: "Free MDCAT English MCQs",
          subheading: "Chapter Wise Practice",
          headingLine3: "For MDCAT 2026",
          p: "Master English with our extensive collection of chapter-wise MCQs designed for MDCAT 2026.",
          subject: 'English',
          benefits: 'Enhance your vocabulary, grammar, and sentence structure skills with PMDC-aligned English MCQs.',
          topics: ['Vocabulary', 'Tenses', 'Subject-Verb Agreement', 'Prepositions', 'Articles', 'Sentence Completion', 'Punctuation', 'Spelling'],
          faq: [
             {q: "Does the English section include Vocabulary practice?", a: "Yes, our English bank includes comprehensive vocabulary, synonyms, antonyms, and sentence completion practice."},
             {q: "Is English grammar covered for MDCAT?", a: "Yes, we cover all essential PMDC English grammar rules including subject-verb agreement and prepositions."}
          ]
        };
      case '/about':
        return {
          title: "About ACEMDCAT | Free MDCAT Preparation Platform",
          desc: "Learn about ACEMDCAT, a free platform built to help MDCAT students prepare for their medical entrance exams with chapter-wise MCQs.",
          heading: "About ACEMDCAT",
          subheading: "Our Mission",
          headingLine3: "",
          p: "ACEMDCAT is built to provide high-quality, free MDCAT preparation for every student in Pakistan.",
          staticPage: 'about'
        };
      case '/contact':
        return {
          title: "Contact Us | ACEMDCAT",
          desc: "Get in touch with ACEMDCAT support for any questions regarding your free MDCAT 2026 preparation.",
          heading: "Contact Us",
          subheading: "We're here to help",
          headingLine3: "",
          p: "Have a question or feedback? We'd love to hear from you.",
          staticPage: 'contact'
        };
      case '/privacy-policy':
        return {
          title: "Privacy Policy | ACEMDCAT",
          desc: "Privacy Policy for ACEMDCAT free MDCAT preparation platform.",
          heading: "Privacy Policy",
          subheading: "Data Protection",
          headingLine3: "",
          p: "We take your privacy seriously. Read our policies below.",
          staticPage: 'privacy'
        };
      case '/terms':
        return {
          title: "Terms of Service | ACEMDCAT",
          desc: "Terms of Service for ACEMDCAT free MDCAT preparation platform.",
          heading: "Terms of Service",
          subheading: "User Agreement",
          headingLine3: "",
          p: "Please read these terms carefully before using our platform.",
          staticPage: 'terms'
        };
      default:
        return {
          title: "Ace MDCAT - Free MDCAT 2026 Preparation & MCQs | MDCAT LMS",
          desc: "Ace MDCAT — Prepare for MDCAT 2026 with free chapter-wise Biology, Chemistry, Physics, and English MCQs, timed tests, explanations, and performance tracking.",
          heading: "Ace Your",
          subheading: "MDCAT",
          headingLine3: "with Confidence",
          p: "Smart preparation. Real practice. Better results. Prepare for MDCAT with our advanced platform."
        };
    }
  }

  const seo = getSeoContent()
  const canonicalUrl = "https://www.acemdcat.com" + (location.pathname === '/' ? '' : location.pathname)

  const statsQuery = useQuery({
    queryKey: ['public-stats'],
    queryFn: async () => {
      const response = await fetch(`${API_BASE_URL}/public/stats`, {
        headers: { Accept: 'application/json' },
      })
      if (!response.ok) throw new Error('Unable to load public statistics')
      const data = await response.json()
      if (data?.success) {
        localStorage.setItem(PUBLIC_STATS_CACHE_KEY, JSON.stringify({
          savedAt: Date.now(),
          data,
        }))
      }
      return data?.success ? data : null
    },
    initialData: readCachedPublicStats,
    staleTime: 5 * 60 * 1000,
    gcTime: 24 * 60 * 60 * 1000,
  })
  const stats = statsQuery.data

  const statItems = [
    [String(stats?.subjects ?? 4), 'MDCAT Subjects', 'people'],
    [formatStat(stats?.totalChapters ?? null), 'Published Chapters', 'chart'],
    [formatStat(stats?.totalMcqs ?? null), 'Published MCQs', 'medical'],
    [formatStat(stats?.totalAttempts ?? null), 'Student Attempts', 'trophy'],
  ]

  return (
    <main className="landing">
      <Helmet>
        <title>{seo.title}</title>
        <meta name="description" content={seo.desc} />
        <link rel="canonical" href={canonicalUrl} />
        <meta property="og:title" content={seo.title} />
        <meta property="og:description" content={seo.desc} />
        <meta property="og:url" content={canonicalUrl} />
        <meta name="twitter:title" content={seo.title} />
        <meta name="twitter:description" content={seo.desc} />
        
        {/* JSON-LD Structured Data */}
        <script type="application/ld+json">
          {`
            {
              "@context": "https://schema.org",
              "@type": "WebSite",
              "name": "ACEMDCAT",
              "url": "https://www.acemdcat.com",
              "description": "Free MDCAT 2026 Preparation Platform with chapter-wise MCQs for Biology, Chemistry, Physics, and English."
            }
          `}
        </script>

        {seo.faq && seo.faq.length > 0 && (
          <script type="application/ld+json">
            {`
              {
                "@context": "https://schema.org",
                "@type": "FAQPage",
                "mainEntity": ${JSON.stringify(
                  seo.faq.map((f) => ({
                    "@type": "Question",
                    "name": f.q,
                    "acceptedAnswer": {
                      "@type": "Answer",
                      "text": f.a
                    }
                  }))
                )}
              }
            `}
          </script>
        )}
      </Helmet>
      
      <header className="lp-nav ace-home-nav">
        <Link className="lp-brand" to="/">
          <svg viewBox="0 0 40 40" width="32" height="32" fill="none" aria-hidden="true">
            <path d="M20 4 6 10.5 20 17l14-6.5L20 4Z" fill="#18d6a3" />
            <path d="M11 13.5v5.5c0 2.6 4 4.8 9 4.8s9-2.2 9-4.8v-5.5" stroke="#38bdf8" strokeWidth="2.2" strokeLinecap="round" />
            <path d="M10 34 20 14l10 20h-4.5l-5.5-11.5L14.5 34H10Z" fill="url(#aceNavGrad)" />
            <defs>
              <linearGradient id="aceNavGrad" x1="10" y1="14" x2="30" y2="34" gradientUnits="userSpaceOnUse">
                <stop stopColor="#18d6a3" />
                <stop offset="1" stopColor="#2563eb" />
              </linearGradient>
            </defs>
          </svg>
          <span>AceMDCAT</span>
        </Link>
        <nav className={`lp-links ${menuOpen ? 'lp-links--open' : ''}`} aria-label="Public navigation">
          <a href="#home" onClick={() => setMenuOpen(false)}>Home</a>
          <a href="#subjects" onClick={() => setMenuOpen(false)}>Subjects</a>
          <Link to="/mcqs" onClick={() => setMenuOpen(false)}>MCQs</Link>
          <a href="#flps" onClick={() => setMenuOpen(false)}>FLPs</a>
          <a href="#past-papers" onClick={() => setMenuOpen(false)}>Past Papers</a>
          <Link to="/flashcards" onClick={() => setMenuOpen(false)}>Flashcards</Link>
          <button
            type="button"
            className="lp-community-pill"
            onClick={() => {
              setMenuOpen(false)
              openSocialCommunityModal()
            }}
            title="Official WhatsApp Channels & Discussion Groups"
          >
            <span className="topbar-community-dot" />
            <span>WhatsApp Groups</span>
          </button>
          <div className="lp-mobile-actions">
            {user ? (
              <Link className="lp-btn lp-btn-primary" to="/dashboard" onClick={() => setMenuOpen(false)}>Go to Dashboard</Link>
            ) : (
              <>
                <Link className="lp-btn lp-btn-ghost" to="/login" onClick={() => setMenuOpen(false)}>Login</Link>
                <Link className="lp-btn lp-btn-primary" to="/register" onClick={() => setMenuOpen(false)}>Sign Up</Link>
              </>
            )}
          </div>
        </nav>
        <div className="lp-actions">
          <ThemeToggle className="theme-toggle--public" />
          {user ? (
            <Link className="lp-btn lp-btn-primary lp-btn-sm" to="/dashboard">Go to Dashboard</Link>
          ) : (
            <>
              <Link className="lp-btn lp-btn-ghost lp-btn-sm" to="/login">Login</Link>
              <Link className="lp-btn lp-btn-primary lp-btn-sm" to="/register">Sign Up</Link>
            </>
          )}
        </div>
        <button
          className={`lp-menu-toggle ${menuOpen ? 'lp-menu-toggle--active' : ''}`}
          onClick={() => setMenuOpen(!menuOpen)}
          type="button"
          aria-label="Toggle navigation menu"
        >
          <span className="lp-menu-bar"></span>
          <span className="lp-menu-bar"></span>
          <span className="lp-menu-bar"></span>
        </button>
      </header>

      <section id="home" className="lp-hero ace-lp-hero ace-home-hero">
        <div className="ace-home-bg-glow" aria-hidden="true" />
        <div className="lp-container ace-home-hero-grid">
          <div className="ace-home-hero-left reveal">
            <div className="lp-hero-pills">
              <div className="ace-home-badge">
                <span aria-hidden="true">⚡</span> Pakistan&apos;s #1 MDCAT Prep Platform
              </div>
              <Link
                to="/past-papers/nums-2026-answer-key"
                className="lp-batch-pill lp-batch-pill--fire"
              >
                <span>NUMS 2026 Solved Key OUT →</span>
              </Link>
            </div>
            <h1 className="ace-home-h1">
              <span>{seo.heading} </span>
              <span className="ace-home-h1-accent">{seo.subheading}</span>
              {seo.headingLine3 && (
                <>
                  <br />
                  <span>{seo.headingLine3}</span>
                </>
              )}
            </h1>
            <p className="ace-lp-hero-desc">{seo.p}</p>
            <div className="lp-hero-ctas ace-lp-hero-ctas">
              <Link className="lp-btn lp-btn-primary ace-home-cta-primary" to="/mcqs">
                Start Practicing →
              </Link>
              <Link className="lp-btn lp-btn-ghost ace-home-cta-secondary" to="/aggregate-calculator">
                Calculate 2026 Aggregate
              </Link>
            </div>
            <div className="ace-gazette-boards" aria-label="Provincial MDCAT Boards">
              {[
                { to: '/uhs-mdcat-punjab', region: 'Punjab', code: 'UHS' },
                { to: '/kmu-mdcat-kpk', region: 'KPK', code: 'KMU' },
                { to: '/duhs-sindh-mdcat', region: 'Sindh', code: 'DUHS' },
                { to: '/szabmu-mdcat-islamabad', region: 'Federal', code: 'SZABMU' },
                { to: '/bumhs-mdcat-balochistan', region: 'Balochistan', code: 'BUMHS' },
              ].map((b) => (
                <Link key={b.to} to={b.to} className="ace-gazette-board-tag">
                  <strong>{b.region}</strong> {b.code}
                </Link>
              ))}
            </div>
            <div className="ace-home-inline-stats">
              {[
                {
                  val: statItems[0]?.[0],
                  lbl: 'Subjects',
                  color: 'teal',
                  svg: (
                    <svg viewBox="0 0 24 24" width="18" height="18" fill="none">
                      <path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v16H6.5A2.5 2.5 0 0 0 4 21.5v-16Z" stroke="#0b6e58" strokeWidth="2" strokeLinejoin="round" />
                      <path d="M4 18.5A2.5 2.5 0 0 1 6.5 16H20" stroke="#0b6e58" strokeWidth="2" />
                    </svg>
                  ),
                },
                {
                  val: statItems[1]?.[0],
                  lbl: 'Chapters',
                  color: 'teal',
                  svg: (
                    <svg viewBox="0 0 24 24" width="18" height="18" fill="none">
                      <rect x="4" y="3" width="16" height="18" rx="3" stroke="#0f766e" strokeWidth="2" />
                      <path d="M8 8h8M8 12h8M8 16h5" stroke="#0f766e" strokeWidth="2" strokeLinecap="round" />
                    </svg>
                  ),
                },
                {
                  val: statItems[2]?.[0],
                  lbl: 'MCQs',
                  color: 'teal',
                  svg: (
                    <svg viewBox="0 0 24 24" width="18" height="18" fill="none">
                      <circle cx="12" cy="12" r="9" stroke="#0b6e58" strokeWidth="2" />
                      <path d="M9 12.5 11 14.5 15.5 9.5" stroke="#0b6e58" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  ),
                },
                {
                  val: statItems[3]?.[0],
                  lbl: 'Attempts',
                  color: 'gold',
                  svg: (
                    <svg viewBox="0 0 24 24" width="18" height="18" fill="none">
                      <path d="M7 4h10v5a5 5 0 0 1-10 0V4Z" stroke="#c2410c" strokeWidth="2" />
                      <path d="M7 6H4v2a3 3 0 0 0 3 3M17 6h3v2a3 3 0 0 1-3 3M12 14v5M8 19h8" stroke="#c2410c" strokeWidth="2" strokeLinecap="round" />
                    </svg>
                  ),
                },
              ].map((st) => (
                <div key={st.lbl} className="ace-home-stat-pill">
                  <span className={`ace-home-stat-ico ace-home-stat-ico--${st.color}`} aria-hidden="true">
                    {st.svg}
                  </span>
                  <div>
                    <strong>{st.val}</strong>
                    <span>{st.lbl}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <aside className="ace-home-hero-visual ace-gazette-ledger reveal" aria-label="2026 PMDC Syllabus Ledger">
            <div className="ace-gazette-ledger-head">2026 PMDC Syllabus Ledger — 200 MCQs</div>
            <div className="ace-gazette-ledger-rows">
              {[
                { num: '01', name: 'Biology', meta: '68 MCQs · 34%', to: '/mcqs/biology' },
                { num: '02', name: 'Chemistry', meta: '54 MCQs · 27%', to: '/mcqs/chemistry' },
                { num: '03', name: 'Physics', meta: '54 MCQs · 27%', to: '/mcqs/physics' },
                { num: '04', name: 'English & Logic', meta: '24 MCQs · 12%', to: '/mcqs/english' },
              ].map((item) => (
                <Link key={item.num} to={item.to} className="ace-gazette-ledger-row">
                  <span className="ace-gazette-ledger-title">{item.num} · {item.name}</span>
                  <span className="ace-gazette-ledger-meta">{item.meta}</span>
                </Link>
              ))}
            </div>
            <div className="ace-gazette-sample">
              <div className="ace-gazette-sample-label">Sample Physics MCQ · Electromagnetism</div>
              <div className="ace-gazette-sample-q">
                A square coil 10<sup>−2</sup> m<sup>2</sup> is placed in a 10<sup>3</sup> Wb/m<sup>2</sup> field. The magnetic flux is:
              </div>
              <div className="ace-gazette-sample-opts">
                <div className="ace-gazette-sample-opt is-correct">A. 10 Wb</div>
                <div className="ace-gazette-sample-opt">B. 10<sup>3</sup> Wb</div>
                <div className="ace-gazette-sample-opt">C. 10<sup>−5</sup> Wb</div>
                <div className="ace-gazette-sample-opt">D. 10<sup>0</sup> Wb</div>
              </div>
            </div>
          </aside>
        </div>
      </section>

      {!seo.staticPage && (
        <>
          <section className="lp-section ace-home-how-section">
            <div className="lp-container reveal">
              <div className="ace-home-how-head">
                <h2>
                  How <span>AceMDCAT</span> Works
                </h2>
                <p>Your journey to MDCAT success in just 3 simple steps</p>
              </div>
              <div className="ace-home-steps-row">
                <Link to="/register" className="ace-home-step-card">
                  <span className="ace-home-step-num">1</span>
                  <span className="ace-home-step-ico ace-home-step-ico--blue" aria-hidden="true">👤</span>
                  <div className="ace-home-step-body">
                    <strong>Create Account</strong>
                    <p>Sign up for free and get instant access.</p>
                  </div>
                </Link>
                <span className="ace-home-step-arrow" aria-hidden="true">→</span>
                <Link to="/mcqs" className="ace-home-step-card">
                  <span className="ace-home-step-num">2</span>
                  <span className="ace-home-step-ico ace-home-step-ico--teal" aria-hidden="true">📖</span>
                  <div className="ace-home-step-body">
                    <strong>Practice Smart</strong>
                    <p>Solve MCQs &amp; take full length papers.</p>
                  </div>
                </Link>
                <span className="ace-home-step-arrow" aria-hidden="true">→</span>
                <Link to="/performance" className="ace-home-step-card">
                  <span className="ace-home-step-num">3</span>
                  <span className="ace-home-step-ico ace-home-step-ico--gold" aria-hidden="true">🏆</span>
                  <div className="ace-home-step-body">
                    <strong>Achieve Your Goal</strong>
                    <p>Track progress and boost your score.</p>
                  </div>
                </Link>
              </div>
            </div>
          </section>

          <section className="lp-section ace-home-omr-section">
            <div className="lp-container reveal">
              <div className="ace-home-omr-banner">
                <div className="ace-home-omr-copy">
                  <div className="ace-home-omr-title-row">
                    <span className="ace-home-omr-badge-ico" aria-hidden="true">📊</span>
                    <h2>MCQs &amp; Full Length Papers</h2>
                  </div>
                  <p>Get ready for the real exam with authentic practice</p>
                  <ul className="ace-home-omr-checks">
                    <li><span>✓</span> Subject-wise MCQs</li>
                    <li><span>✓</span> Full Length Papers</li>
                    <li><span>✓</span> Past Papers</li>
                  </ul>
                  <Link to="/mcqs" className="lp-btn lp-btn-primary ace-home-omr-cta">
                    Start Practice →
                  </Link>
                </div>
                <div className="ace-home-omr-media" aria-hidden="true">
                  <img
                    src="/ace-home-omr-light.webp"
                    alt=""
                    width="760"
                    height="546"
                    loading="lazy"
                    decoding="async"
                    className="ace-home-omr-img"
                  />
                </div>
              </div>
            </div>
          </section>
        </>
      )}

      {seo.subject && (
        <section className="lp-section lp-section-light" style={{ paddingBottom: 0 }}>
          <div className="lp-container reveal">
            <h2 className="lp-section-title">Why Practice MDCAT {seo.subject} with Us?</h2>
            <p style={{ textAlign: 'center', marginBottom: '40px', color: 'var(--text-muted, #4b5563)' }}>{seo.benefits}</p>
            
            <h3 style={{ textAlign: 'center', marginBottom: '20px' }}>{seo.subject} Syllabus Topics Covered</h3>
            <div className="lp-faq-grid" style={{ marginBottom: '60px' }}>
              {seo.topics?.map(topic => (
                <div className="lp-faq-item" key={topic} style={{ padding: '16px', display: 'flex', alignItems: 'center', justifyContent: 'center', textAlign: 'center', fontWeight: 'bold' }}>
                  {topic}
                </div>
              ))}
            </div>

            <h3 style={{ textAlign: 'center', marginBottom: '20px' }}>{seo.subject} FAQs</h3>
            <div className="lp-faq-grid" style={{ marginBottom: '40px' }}>
              {seo.faq?.map((f, i) => (
                <div className="lp-faq-item" key={i}>
                  <strong>{f.q}</strong>
                  <p>{f.a}</p>
                </div>
              ))}
            </div>
            
            <div style={{ textAlign: 'center', marginTop: '20px', marginBottom: '40px' }}>
               <Link className="lp-btn lp-btn-primary" to="/mcqs">Start {seo.subject} Practice Now</Link>
            </div>
          </div>
        </section>
      )}

      {seo.staticPage && (
        <section className="lp-section lp-section-light" style={{ paddingBottom: '80px', paddingTop: '40px' }}>
          <div className="lp-container reveal" style={{ maxWidth: '800px', margin: '0 auto', textAlign: 'left', lineHeight: '1.8', color: 'var(--text-color, #1f2937)' }}>
            {seo.staticPage === 'about' && (
              <>
                <h2>Our Story</h2>
                <p>Welcome to ACEMDCAT, Pakistan's premier free platform for MDCAT preparation. Founded by passionate educators, our mission is to democratize access to high-quality medical entrance exam resources.</p>
                <br />
                <h2>Why We Built This</h2>
                <p>MDCAT preparation is often expensive and stressful. We believe that every student, regardless of their financial background, deserves a fair shot at getting into their dream medical college. That's why we've built a comprehensive, chapter-wise MCQ bank that perfectly aligns with the latest PMDC syllabus—completely free of charge.</p>
                <br />
                <h2>What We Offer</h2>
                <ul>
                  <li><strong>Chapter-Wise MCQs:</strong> Thousands of questions spanning Biology, Chemistry, Physics, and English.</li>
                  <li><strong>Real-Time Analytics:</strong> Track your daily streaks, weak chapters, and overall performance.</li>
                  <li><strong>Detailed Explanations:</strong> Learn from your mistakes instantly with clear, step-by-step solutions for numericals and conceptual questions.</li>
                </ul>
              </>
            )}
            
            {seo.staticPage === 'contact' && (
              <>
                <h2>Get in Touch</h2>
                <p>We are always here to help you on your journey to becoming a medical professional. Whether you have a question about our platform, need technical support, or want to share feedback, we'd love to hear from you!</p>
                <br />
                <h2>Contact Information</h2>
                <ul style={{ listStyle: 'none', padding: 0 }}>
                  <li>💬 <strong>WhatsApp Channel:</strong> <a href="https://whatsapp.com/channel/0029Vb8KYZK9RZAUyyUEIf1C" target="_blank" rel="noopener noreferrer">Follow Official Channel</a></li>
                  <li>📞 <strong>WhatsApp Support:</strong> 03074172603</li>
                  <li>📍 <strong>Location:</strong> Online Platform for all Pakistani Students</li>
                </ul>
                <br />
                <p>We aim to respond to all inquiries within 24 hours.</p>
              </>
            )}

            {seo.staticPage === 'privacy' && (
              <>
                <h2>1. Information We Collect</h2>
                <p>We collect basic information required to provide our LMS services, including your name, email address, and performance data on quizzes (such as scores and time taken). We do not collect sensitive payment information directly on our servers.</p>
                <br />
                <h2>2. How We Use Your Data</h2>
                <p>Your data is strictly used to improve your educational experience. We use quiz results to generate your personalized analytics dashboard and streak trackers. We do not sell your personal data to third-party marketing companies.</p>
                <br />
                <h2>3. Cookies and Tracking</h2>
                <p>We use standard session cookies for authenticating your account, and Google Analytics to understand how visitors interact with our public pages. These tools help us improve platform speed and usability.</p>
                <br />
                <h2>4. Data Security</h2>
                <p>All passwords are encrypted and our servers employ modern security practices to ensure your data remains safe and private.</p>
              </>
            )}

            {seo.staticPage === 'terms' && (
              <>
                <h2>1. Acceptance of Terms</h2>
                <p>By accessing and using ACEMDCAT, you agree to comply with and be bound by these Terms of Service. If you do not agree with any part of these terms, you may not use our platform.</p>
                <br />
                <h2>2. Educational Use Only</h2>
                <p>All MCQs, explanations, and content provided on this platform are for educational and preparation purposes. While we strive for 100% accuracy, we do not guarantee admission into any medical institution based solely on the usage of our platform.</p>
                <br />
                <h2>3. User Conduct</h2>
                <p>You agree to use the platform respectfully. Any attempt to scrape our MCQ database, manipulate leaderboards, or share premium accounts (if applicable) will result in immediate account termination.</p>
                <br />
                <h2>4. Intellectual Property</h2>
                <p>All website design, structure, and original content are the intellectual property of ACEMDCAT. You may not reproduce, distribute, or create derivative works without explicit permission.</p>
              </>
            )}
          </div>
        </section>
      )}

      {!seo.staticPage && (
        <>
          {/* ═══════════════════════════════════════════════════
              SECTION 1: CORE MDCAT SUBJECTS (CHAPTER PRACTICE)
              ═══════════════════════════════════════════════════ */}
          <section id="subjects" className="lp-section lp-section-light">
            <div className="lp-container reveal">
              <div className="lp-section-header">
                <span className="lp-badge-pill">PMDC SYLLABUS 2026</span>
                <h2 className="lp-section-title">Core MDCAT Subjects Practice</h2>
                <p className="lp-section-desc">
                  Select any subject to access complete chapter-wise MCQ banks, timed tests, and instant step-by-step explanations.
                </p>
              </div>

              <div className="lp-subjects-grid">
                {/* Biology Card */}
                <article className="lp-subject-card lp-subject-card--bio">
                  <div className="lp-subject-card-top">
                    <span className="lp-subject-icon">🧬</span>
                    <span className="lp-subject-weight">68 MCQs · 34%</span>
                  </div>
                  <h3 className="lp-subject-title">Biology</h3>
                  <p className="lp-subject-desc">
                    Cell Biology, Biological Molecules, Human Physiology, Genetics, Bioenergetics, Coordination & Evolution.
                  </p>
                  <div className="lp-subject-tags">
                    <span>Cell Structure</span>
                    <span>Physiology</span>
                    <span>Genetics</span>
                    <span>Bioenergetics</span>
                  </div>
                  <div className="lp-subject-card-footer">
                    <Link className="lp-btn lp-btn-primary lp-btn-sm" to="/mcqs/biology">
                      Practice Biology →
                    </Link>
                  </div>
                </article>

                {/* Chemistry Card */}
                <article className="lp-subject-card lp-subject-card--chem">
                  <div className="lp-subject-card-top">
                    <span className="lp-subject-icon">⚗️</span>
                    <span className="lp-subject-weight">54 MCQs · 27%</span>
                  </div>
                  <h3 className="lp-subject-title">Chemistry</h3>
                  <p className="lp-subject-desc">
                    Physical Chemistry, Atomic Structure, Chemical Bonding, Organic Reaction Mechanisms, Hydrocarbons & Biomolecules.
                  </p>
                  <div className="lp-subject-tags">
                    <span>Organic Chem</span>
                    <span>Chemical Bonding</span>
                    <span>Equilibrium</span>
                    <span>Reactions</span>
                  </div>
                  <div className="lp-subject-card-footer">
                    <Link className="lp-btn lp-btn-primary lp-btn-sm" to="/mcqs/chemistry">
                      Practice Chemistry →
                    </Link>
                  </div>
                </article>

                {/* Physics Card */}
                <article className="lp-subject-card lp-subject-card--phy">
                  <div className="lp-subject-card-top">
                    <span className="lp-subject-icon">⚡</span>
                    <span className="lp-subject-weight">54 MCQs · 27%</span>
                  </div>
                  <h3 className="lp-subject-title">Physics</h3>
                  <p className="lp-subject-desc">
                    Mechanics, Work & Energy, Thermodynamics, Electrostatics, Current Electricity, Electromagnetism & Modern Physics.
                  </p>
                  <div className="lp-subject-tags">
                    <span>Force & Motion</span>
                    <span>Thermodynamics</span>
                    <span>Electrostatics</span>
                    <span>Circuits</span>
                  </div>
                  <div className="lp-subject-card-footer">
                    <Link className="lp-btn lp-btn-primary lp-btn-sm" to="/mcqs/physics">
                      Practice Physics →
                    </Link>
                  </div>
                </article>

                {/* English Card */}
                <article className="lp-subject-card lp-subject-card--eng">
                  <div className="lp-subject-card-top">
                    <span className="lp-subject-icon">📖</span>
                    <span className="lp-subject-weight">18 MCQs · 9%</span>
                  </div>
                  <h3 className="lp-subject-title">English</h3>
                  <p className="lp-subject-desc">
                    High-yield Vocabulary in context, Subject-Verb Agreement, Tenses, Sentence Correction, Prepositions & Punctuation.
                  </p>
                  <div className="lp-subject-tags">
                    <span>Vocabulary</span>
                    <span>Grammar Rules</span>
                    <span>Sentence Completion</span>
                    <span>Tenses</span>
                  </div>
                  <div className="lp-subject-card-footer">
                    <Link className="lp-btn lp-btn-primary lp-btn-sm" to="/mcqs/english">
                      Practice English →
                    </Link>
                  </div>
                </article>

                {/* Logical Reasoning Card */}
                <article className="lp-subject-card lp-subject-card--logic">
                  <div className="lp-subject-card-top">
                    <span className="lp-subject-icon">🧠</span>
                    <span className="lp-subject-weight">6 MCQs · 3%</span>
                  </div>
                  <h3 className="lp-subject-title">Logical Reasoning</h3>
                  <p className="lp-subject-desc">
                    Critical Thinking, Syllogisms, Deduction, Course of Action, Letter & Symbol Series, Cause & Effect problems.
                  </p>
                  <div className="lp-subject-tags">
                    <span>Critical Thinking</span>
                    <span>Syllogisms</span>
                    <span>Deduction</span>
                    <span>Series</span>
                  </div>
                  <div className="lp-subject-card-footer">
                    <Link className="lp-btn lp-btn-primary lp-btn-sm" to="/mcqs/logical-reasoning">
                      Practice Logic →
                    </Link>
                  </div>
                </article>
              </div>

              <div className="lp-section-cta">
                <Link className="lp-btn lp-btn-ghost lp-btn-wide-cta" to="/mcqs">
                  Browse All Chapters & Subjects Bank →
                </Link>
              </div>
            </div>
          </section>

          {/* ═══════════════════════════════════════════════════
              SECTION 2: FULL LENGTH PAPERS (FLPs)
              ═══════════════════════════════════════════════════ */}
          <section id="flps" className="lp-section lp-section-dark">
            <div className="lp-container reveal">
              <div className="lp-section-header">
                <span className="lp-badge-pill lp-badge-pill--green">EXAM SIMULATOR</span>
                <h2 className="lp-section-title lp-section-title-dark">Full Length Mock Papers (FLPs)</h2>
                <p className="lp-section-desc lp-section-desc-dark">
                  Experience exact PMDC exam conditions with 200 MCQs, 3.5-hour real-time countdown timer, negative marking calculator, and deep performance review.
                </p>
              </div>

              <div className="lp-flps-grid">
                <div className="lp-flp-card">
                  <div className="lp-flp-badge">Full Syllabus 2026</div>
                  <h3 className="lp-flp-title">MDCAT FLP 1 — Comprehensive Mock</h3>
                  <div className="lp-flp-meta">
                    <span>⏱️ 210 Minutes (3.5 Hours)</span>
                    <span>📝 200 Questions</span>
                    <span>🎯 Full PMDC Standard</span>
                  </div>
                  <div className="lp-flp-breakdown">
                    <b>Bio: 68</b><b>Chem: 54</b><b>Phy: 54</b><b>Eng: 18</b><b>Logic: 6</b>
                  </div>
                  <Link className="lp-btn lp-btn-primary lp-btn-sm" to="/mcqs/flps">
                    Start FLP 1 Attempt →
                  </Link>
                </div>

                <div className="lp-flp-card">
                  <div className="lp-flp-badge lp-flp-badge--amber">High-Yield Standard</div>
                  <h3 className="lp-flp-title">MDCAT FLP 2 — Advanced Mock</h3>
                  <div className="lp-flp-meta">
                    <span>⏱️ 210 Minutes (3.5 Hours)</span>
                    <span>📝 200 Questions</span>
                    <span>🎯 High Difficulty Mix</span>
                  </div>
                  <div className="lp-flp-breakdown">
                    <b>Bio: 68</b><b>Chem: 54</b><b>Phy: 54</b><b>Eng: 18</b><b>Logic: 6</b>
                  </div>
                  <Link className="lp-btn lp-btn-primary lp-btn-sm" to="/mcqs/flps">
                    Start FLP 2 Attempt →
                  </Link>
                </div>

                <div className="lp-flp-card">
                  <div className="lp-flp-badge lp-flp-badge--purple">Speed & Stamina</div>
                  <h3 className="lp-flp-title">MDCAT FLP 3 — Speed Simulation</h3>
                  <div className="lp-flp-meta">
                    <span>⏱️ 210 Minutes (3.5 Hours)</span>
                    <span>📝 200 Questions</span>
                    <span>🎯 Time Management Focus</span>
                  </div>
                  <div className="lp-flp-breakdown">
                    <b>Bio: 68</b><b>Chem: 54</b><b>Phy: 54</b><b>Eng: 18</b><b>Logic: 6</b>
                  </div>
                  <Link className="lp-btn lp-btn-primary lp-btn-sm" to="/mcqs/flps">
                    Start FLP 3 Attempt →
                  </Link>
                </div>
              </div>

              <div className="lp-section-cta">
                <Link className="lp-btn lp-btn-teal" to="/mcqs/flps">
                  View All Full Length Papers (FLPs) →
                </Link>
              </div>
            </div>
          </section>

          {/* ═══════════════════════════════════════════════════
              SECTION 3: PAST PAPERS & ANSWER KEYS
              ═══════════════════════════════════════════════════ */}
          <section id="past-papers" className="lp-section lp-section-light">
            <div className="lp-container reveal">
              <div className="lp-section-header">
                <span className="lp-badge-pill">ALL PROVINCES & BOARDS</span>
                <h2 className="lp-section-title">Past Papers & Solved Keys</h2>
                <p className="lp-section-desc">
                  Practice authentic past entrance examination papers from NUMS, UHS, SZABMU, DUHS, KMU, and BUMHS with detailed answer keys.
                </p>
              </div>

              <div className="lp-pastpapers-grid">
                <Link to="/past-papers/nums-2026-answer-key" className="lp-pastpaper-card lp-pastpaper-card--featured">
                  <div className="lp-pastpaper-tag">🔥 Latest Official 2026</div>
                  <h3 className="lp-pastpaper-title">NUMS MDCAT 2026 Solved Paper & Answer Key</h3>
                  <p className="lp-pastpaper-desc">
                    Complete official answer key and fully solved test questions with step-by-step reasoning.
                  </p>
                  <span className="lp-pastpaper-link">Check Solved Key & Score →</span>
                </Link>

                <Link to="/uhs-mdcat-punjab" className="lp-pastpaper-card">
                  <div className="lp-pastpaper-tag">Punjab Board</div>
                  <h3 className="lp-pastpaper-title">UHS MDCAT Past Papers</h3>
                  <p className="lp-pastpaper-desc">
                    Original question papers from 2018 to 2025 organized by chapter and full past papers.
                  </p>
                  <span className="lp-pastpaper-link">Practice UHS Papers →</span>
                </Link>

                <Link to="/szabmu-mdcat-islamabad" className="lp-pastpaper-card">
                  <div className="lp-pastpaper-tag">Federal / ICT</div>
                  <h3 className="lp-pastpaper-title">SZABMU MDCAT Past Papers</h3>
                  <p className="lp-pastpaper-desc">
                    Federal and Islamabad capital territory entrance exam papers with detailed explanations.
                  </p>
                  <span className="lp-pastpaper-link">Practice SZABMU Papers →</span>
                </Link>

                <Link to="/duhs-sindh-mdcat" className="lp-pastpaper-card">
                  <div className="lp-pastpaper-tag">Sindh Board</div>
                  <h3 className="lp-pastpaper-title">DUHS / JSMU MDCAT Past Papers</h3>
                  <p className="lp-pastpaper-desc">
                    Sindh MDCAT past questions strictly aligned with IBA Sukkur and Dow University patterns.
                  </p>
                  <span className="lp-pastpaper-link">Practice Sindh Papers →</span>
                </Link>

                <Link to="/kmu-mdcat-kpk" className="lp-pastpaper-card">
                  <div className="lp-pastpaper-tag">KPK Board</div>
                  <h3 className="lp-pastpaper-title">KMU MDCAT Past Papers</h3>
                  <p className="lp-pastpaper-desc">
                    Khyber Medical University past entrance papers with instant performance diagnostics.
                  </p>
                  <span className="lp-pastpaper-link">Practice KMU Papers →</span>
                </Link>

                <Link to="/bumhs-mdcat-balochistan" className="lp-pastpaper-card">
                  <div className="lp-pastpaper-tag">Balochistan</div>
                  <h3 className="lp-pastpaper-title">BUMHS MDCAT Past Papers</h3>
                  <p className="lp-pastpaper-desc">
                    Bolan University of Medical & Health Sciences past entrance test questions with solutions.
                  </p>
                  <span className="lp-pastpaper-link">Practice BUMHS Papers →</span>
                </Link>
              </div>

              <div className="lp-section-cta">
                <Link className="lp-btn lp-btn-primary" to="/mcqs/past-papers">
                  Access Complete Past Papers Bank →
                </Link>
              </div>
            </div>
          </section>

          {/* ═══════════════════════════════════════════════════
              SECTION 4: ESSENTIAL TOOLS & FEATURES
              ═══════════════════════════════════════════════════ */}
          <section id="tools" className="lp-section lp-section-dark">
            <div className="lp-container reveal">
              <div className="lp-section-header">
                <span className="lp-badge-pill lp-badge-pill--purple">SMART PREP ECOSYSTEM</span>
                <h2 className="lp-section-title lp-section-title-dark">Everything You Need to Ace MDCAT</h2>
                <p className="lp-section-desc lp-section-desc-dark">
                  Beyond MCQs: Active recall tools, national rankings, timer-based simulators, and live study groups.
                </p>
              </div>

              <div className="lp-tools-grid">
                <div className="lp-tool-card">
                  <div className="lp-tool-icon">⚡</div>
                  <h3 className="lp-tool-title">Interactive Flashcards</h3>
                  <p className="lp-tool-desc">
                    Rapid memory recall for Physics formula sheets, Biology terminology, and Organic reactions.
                  </p>
                  <Link className="lp-btn lp-btn-primary lp-btn-sm" to="/flashcards">
                    Open Flashcards →
                  </Link>
                </div>

                <div className="lp-tool-card">
                  <div className="lp-tool-icon">📊</div>
                  <h3 className="lp-tool-title">Performance Analytics</h3>
                  <p className="lp-tool-desc">
                    Identify your weakest chapters, review error patterns, and monitor your daily streak.
                  </p>
                  <Link className="lp-btn lp-btn-primary lp-btn-sm" to="/performance">
                    View Analytics →
                  </Link>
                </div>

                <div className="lp-tool-card">
                  <div className="lp-tool-icon">🏆</div>
                  <h3 className="lp-tool-title">National Leaderboard</h3>
                  <p className="lp-tool-desc">
                    See where you stand among thousands of MDCAT aspirants across Pakistan in real-time.
                  </p>
                  <Link className="lp-btn lp-btn-primary lp-btn-sm" to="/leaderboard">
                    Check Leaderboard →
                  </Link>
                </div>

                <div className="lp-tool-card">
                  <div className="lp-tool-icon">📢</div>
                  <h3 className="lp-tool-title">WhatsApp Communities</h3>
                  <p className="lp-tool-desc">
                    Official PMDC news, daily challenge questions, and peer-to-peer discussion groups.
                  </p>
                  <button
                    type="button"
                    className="lp-btn lp-btn-teal lp-btn-sm"
                    onClick={openSocialCommunityModal}
                  >
                    Join WhatsApp Groups →
                  </button>
                </div>
              </div>
            </div>
          </section>

          {/* ═══════════════════════════════════════════════════
              SECTION 5: STATS & HIGHLIGHTS
              ═══════════════════════════════════════════════════ */}
          <section className="lp-section lp-section-dark">
            <div className="lp-container reveal">
              <h2 className="lp-section-title lp-section-title-dark">Built for Focused MDCAT Prep</h2>
              <div className="lp-stat-grid">
                {statItems.map(([value, label, icon], index) => (
                  <article className={`lp-stat lp-stat-${index % 4}`} key={label}>
                    <Icon name={icon} />
                    <strong>{value}</strong>
                    <span>{label}</span>
                  </article>
                ))}
              </div>
            </div>
          </section>

          {/* ═══════════════════════════════════════════════════
              SECTION 6: FAQ
              ═══════════════════════════════════════════════════ */}
          <section id="faq" className="lp-section lp-section-light">
            <div className="lp-container reveal">
              <div className="lp-section-header">
                <span className="lp-badge-pill">GOT QUESTIONS?</span>
                <h2 className="lp-section-title">Frequently Asked Questions</h2>
              </div>
              <div className="lp-faq-grid">
                <div className="lp-faq-item">
                  <strong>Is ACEMDCAT 100% free?</strong>
                  <p>Yes, all chapter-wise MCQs, Full Length Papers (FLPs), and Past Papers are completely free for all MDCAT 2026 aspirants.</p>
                </div>
                <div className="lp-faq-item">
                  <strong>Can I practice MDCAT MCQs chapter-wise?</strong>
                  <p>Absolutely! Biology, Chemistry, Physics, English, and Logical Reasoning are neatly broken down into individual topics and chapters.</p>
                </div>
                <div className="lp-faq-item">
                  <strong>Are explanations provided for each MCQ?</strong>
                  <p>Yes, comprehensive explanations with numerical steps and conceptual reasoning are provided after each test session.</p>
                </div>
                <div className="lp-faq-item">
                  <strong>Do tests simulate actual PMDC timings?</strong>
                  <p>Yes, both chapter practice tests and Full Length Papers (FLPs) include real-time countdown timers and question review navigators.</p>
                </div>
                <div className="lp-faq-item">
                  <strong>Can I resume my test if my browser closes?</strong>
                  <p>Yes! Your quiz progress, timer, and selected answers are saved in real-time so you never lose your attempt.</p>
                </div>
                <div className="lp-faq-item">
                  <strong>How can I join the official WhatsApp student groups?</strong>
                  <p>Click the "WhatsApp Groups 📢" button in the top navigation to follow our official channel and join the student discussion group.</p>
                </div>
              </div>
            </div>
          </section>

          {/* ═══════════════════════════════════════════════════
              SECTION 7: FINAL CTA
              ═══════════════════════════════════════════════════ */}
          <section className="lp-final-cta">
            <div className="lp-grid-bg" />
            <h2>Ready to Start Your MDCAT Journey?</h2>
            <p>Join thousands of medical aspirants preparing smarter with chapter-wise MCQs, FLPs, and solved past papers.</p>
            <div className="lp-hero-ctas">
              <Link className="lp-btn lp-btn-primary" to="/register">Create Free Account</Link>
              <Link className="lp-btn lp-btn-ghost" to="/mcqs">Start Practicing Now</Link>
            </div>
          </section>
        </>
      )}

      <footer className="lp-footer ace-home-footer">
        <div className="lp-container ace-home-footer-grid">
          <div className="ace-home-footer-brand">
            <Link className="lp-brand" to="/">
              <svg viewBox="0 0 40 40" width="32" height="32" fill="none" aria-hidden="true">
                <path d="M20 4 6 10.5 20 17l14-6.5L20 4Z" fill="#18d6a3" />
                <path d="M11 13.5v5.5c0 2.6 4 4.8 9 4.8s9-2.2 9-4.8v-5.5" stroke="#38bdf8" strokeWidth="2.2" strokeLinecap="round" />
                <path d="M10 34 20 14l10 20h-4.5l-5.5-11.5L14.5 34H10Z" fill="url(#aceFootGrad)" />
                <defs>
                  <linearGradient id="aceFootGrad" x1="10" y1="14" x2="30" y2="34" gradientUnits="userSpaceOnUse">
                    <stop stopColor="#18d6a3" />
                    <stop offset="1" stopColor="#2563eb" />
                  </linearGradient>
                </defs>
              </svg>
              <div>
                <strong>AceMDCAT</strong>
                <small>Prepare • Practice • Excel</small>
              </div>
            </Link>
            <p className="ace-home-footer-tagline">
              Your trusted partner for MDCAT preparation with smart tools and expert content.
            </p>
            <div className="ace-home-footer-socials" aria-label="Official AceMDCAT social channels">
              <a
                href="https://www.facebook.com/share/1GEujVrgrf/"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="AceMDCAT on Facebook"
              >
                Facebook
              </a>
              <a
                href="https://www.instagram.com/acemdcatofficial"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="AceMDCAT on Instagram"
              >
                Instagram
              </a>
              <a
                href="https://whatsapp.com/channel/0029Vb8KYZK9RZAUyyUEIf1C"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="AceMDCAT WhatsApp Channel"
              >
                WhatsApp
              </a>
            </div>
          </div>

          <div className="ace-home-footer-col">
            <h3>Quick Links</h3>
            <Link to="/">Home</Link>
            <Link to="/mcqs">Subjects</Link>
            <Link to="/mcqs">MCQs</Link>
            <Link to="/mcqs/flps">FLPs</Link>
          </div>

          <div className="ace-home-footer-col">
            <h3>Resources</h3>
            <Link to="/aggregate-calculator">Aggregate Calculator</Link>
            <Link to="/mdcat-2026-syllabus">PMDC 2026 Syllabus</Link>
            <Link to="/mdcat-merit-lists">Closing Merit Lists</Link>
            <Link to="/mcqs/past-papers">Past Papers</Link>
            <Link to="/mdcat-tips">MDCAT Tips</Link>
          </div>

          <div className="ace-home-footer-col">
            <h3>Stay Connected</h3>
            <p className="ace-home-footer-note">Get latest updates, solved keys, and daily study tips.</p>
            <div className="ace-home-footer-actions">
              <button type="button" className="lp-btn lp-btn-primary lp-btn-sm" onClick={openSocialCommunityModal}>
                Join WhatsApp Groups →
              </button>
            </div>
          </div>
        </div>
        <div className="lp-container ace-home-footer-bottom">
          <span>© 2026 AceMDCAT. All rights reserved.</span>
          <span>Made with ❤️ in Pakistan</span>
        </div>
      </footer>
    </main>
  )
}







