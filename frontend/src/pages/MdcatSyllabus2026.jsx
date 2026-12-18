import { Link } from 'react-router-dom'
import { Helmet } from 'react-helmet-async'
import ThemeToggle from '../components/ThemeToggle'
import AceBrandLogo from '../components/AceBrandLogo'
import { useAuth } from '../context/AuthContext'
import './Home.css'
import '../styles/public-auth.css'

const SYLLABUS_SUBJECTS = [
  {
    name: 'Biology',
    mcqs: 68,
    weight: '34%',
    route: '/mcqs/biology',
    topics: [
      'Biodiversity & Acellular Life (Viruses)',
      'Bioenergetics (Photosynthesis & Respiration)',
      'Biological Molecules & Enzymes',
      'Cell Structure & Function',
      'Coordination & Control / Nervous & Chemical',
      'Support & Movement, Reproduction & Genetics',
      'Variation, Evolution & Biotechnology',
    ],
  },
  {
    name: 'Chemistry',
    mcqs: 54,
    weight: '27%',
    route: '/mcqs/chemistry',
    topics: [
      'Fundamental Concepts & Atomic Structure',
      'Gases, Liquids, Solids & Chemical Equilibrium',
      'Reaction Kinetics & Thermochemistry',
      'Electrochemistry & Chemical Bonding',
      's, p, and Transition Elements',
      'Hydrocarbons, Alkyl Halides, Alcohols & Phenols',
      'Aldehydes, Ketones, Carboxylic Acids & Macromolecules',
    ],
  },
  {
    name: 'Physics',
    mcqs: 54,
    weight: '27%',
    route: '/mcqs/physics',
    topics: [
      'Force, Motion, Work & Energy',
      'Rotational & Circular Motion, Waves',
      'Thermodynamics',
      'Electrostatics & Current Electricity',
      'Electromagnetism & Electromagnetic Induction',
      'Electronics & Dawn of Modern Physics',
      'Atomic Spectra & Nuclear Physics',
    ],
  },
  {
    name: 'English',
    mcqs: 18,
    weight: '9%',
    route: '/mcqs/english',
    topics: [
      'Vocabulary & Contextual Synonyms',
      'Subject-Verb Agreement & Tenses',
      'Sentence Correction & Punctuation',
      'Prepositions, Articles & Modifiers',
    ],
  },
  {
    name: 'Logical Reasoning',
    mcqs: 6,
    weight: '3%',
    route: '/mcqs/logical-reasoning',
    topics: [
      'Critical Thinking & Logical Deduction',
      'Letter & Symbol Series',
      'Cause & Effect / Course of Action',
    ],
  },
]

const FAQS = [
  {
    q: 'How many total MCQs are in PMDC MDCAT 2026?',
    a: 'The PMDC MDCAT exam consists of 200 multiple-choice questions to be solved in 210 minutes (3.5 hours) with no negative marking.',
  },
  {
    q: 'What is the passing percentage for MDCAT 2026?',
    a: 'Under PMDC regulations, candidates need at least 55% marks (110/200) for MBBS admission eligibility and 50% marks (100/200) for BDS admission eligibility.',
  },
  {
    q: 'Which subject carries the highest weightage in MDCAT?',
    a: 'Biology carries the highest weightage at 34% (68 MCQs), followed by Chemistry (27%, 54 MCQs) and Physics (27%, 54 MCQs).',
  },
]

export default function MdcatSyllabus2026() {
  const { user } = useAuth()

  return (
    <main className="landing">
      <Helmet>
        <title>PMDC MDCAT 2026 Syllabus &amp; Subject Weightage Breakdown | AceMDCAT</title>
        <meta
          name="description"
          content="Complete PMDC MDCAT 2026 syllabus, 200-MCQ weightage breakdown (Biology 68, Chemistry 54, Physics 54, English 18, Logic 6), and free chapter-wise practice links."
        />
        <link rel="canonical" href="https://www.acemdcat.com/mdcat-2026-syllabus" />
        <meta property="og:title" content="PMDC MDCAT 2026 Syllabus & Subject Weightage | AceMDCAT" />
        <meta
          property="og:description"
          content="Official PMDC MDCAT 2026 syllabus topics, 200-MCQ distribution, passing marks, and free chapter-wise MCQs."
        />
        <meta property="og:url" content="https://www.acemdcat.com/mdcat-2026-syllabus" />
        <script type="application/ld+json">
          {JSON.stringify({
            '@context': 'https://schema.org',
            '@type': 'BreadcrumbList',
            itemListElement: [
              { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://www.acemdcat.com/' },
              { '@type': 'ListItem', position: 2, name: 'PMDC MDCAT 2026 Syllabus', item: 'https://www.acemdcat.com/mdcat-2026-syllabus' },
            ],
          })}
        </script>
        <script type="application/ld+json">
          {JSON.stringify({
            '@context': 'https://schema.org',
            '@type': 'FAQPage',
            mainEntity: FAQS.map((item) => ({
              '@type': 'Question',
              name: item.q,
              acceptedAnswer: { '@type': 'Answer', text: item.a },
            })),
          })}
        </script>
      </Helmet>

      <header className="lp-nav ace-home-nav">
        <Link className="lp-brand" to="/">
          <AceBrandLogo variant="nav" height={40} />
        </Link>
        <nav className="lp-links" aria-label="Syllabus navigation">
          <Link to="/">Home</Link>
          <Link to="/mcqs/biology">Subjects</Link>
          <Link to="/mcqs/flps">FLPs</Link>
          <Link to="/aggregate-calculator">Aggregate Calculator</Link>
          <Link to="/mdcat-tips">MDCAT Tips</Link>
        </nav>
        <div className="lp-actions">
          <ThemeToggle className="theme-toggle--public" />
          {user ? (
            <Link className="lp-btn lp-btn-primary lp-btn-sm" to="/dashboard">Dashboard</Link>
          ) : (
            <Link className="lp-btn lp-btn-primary lp-btn-sm" to="/register">Sign Up Free</Link>
          )}
        </div>
      </header>

      <section className="lp-section" style={{ paddingTop: '110px', paddingBottom: '36px' }}>
        <div className="lp-container" style={{ maxWidth: '1040px' }}>
          <div className="lp-section-header">
            <span className="lp-badge-pill">PMDC 2026 EXAM BLUEPRINT</span>
            <h1 className="lp-section-title" style={{ marginTop: '10px' }}>
              PMDC MDCAT 2026 Syllabus &amp; Weightage
            </h1>
            <p className="lp-section-desc">
              200 MCQs • 210 Minutes • No Negative Marking • Chapter-wise free practice for all 5 subjects.
            </p>
          </div>

          <div className="ace-syllabus-grid">
            {SYLLABUS_SUBJECTS.map((subj) => (
              <article key={subj.name} className="lp-subject-card">
                <div className="lp-subject-card-top">
                  <strong className="lp-subject-title" style={{ margin: 0 }}>{subj.name}</strong>
                  <span className="lp-subject-weight">{subj.mcqs} MCQs · {subj.weight}</span>
                </div>
                <ul style={{ listStyle: 'none', padding: 0, margin: '12px 0 18px', display: 'grid', gap: '8px' }}>
                  {subj.topics.map((topic) => (
                    <li key={topic} style={{ display: 'flex', alignItems: 'flex-start', gap: '8px', fontSize: '13.5px', fontWeight: 500, color: '#1e293b', lineHeight: 1.45 }}>
                      <span className="ace-auth-check-badge" style={{ width: '18px', height: '18px', fontSize: '10px', flexShrink: 0, marginTop: '2px' }} aria-hidden="true">✓</span>
                      <span style={{ color: '#1e293b' }}>{topic}</span>
                    </li>
                  ))}
                </ul>
                <div className="lp-subject-card-footer">
                  <Link className="lp-btn lp-btn-primary lp-btn-sm ace-syllabus-btn" to={subj.route}>
                    Practice {subj.name} →
                  </Link>
                </div>
              </article>
            ))}
          </div>

          <div className="lp-section-cta" style={{ display: 'flex', flexWrap: 'wrap', gap: '12px', justifyContent: 'center', marginTop: '28px' }}>
            <Link className="lp-btn lp-btn-primary" to="/mcqs/flps">
              Take 200-MCQ Full Length Paper →
            </Link>
            <Link className="lp-btn lp-btn-ghost" to="/aggregate-calculator">
              Calculate 2026 Aggregate
            </Link>
          </div>
        </div>
      </section>

      <section className="lp-section" style={{ paddingTop: '10px', paddingBottom: '60px' }}>
        <div className="lp-container" style={{ maxWidth: '1040px' }}>
          <h2 className="lp-section-title" style={{ marginBottom: '22px' }}>MDCAT 2026 Syllabus FAQs</h2>
          <div className="lp-faq-grid">
            {FAQS.map((item) => (
              <div className="lp-faq-item" key={item.q}>
                <strong>{item.q}</strong>
                <p>{item.a}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </main>
  )
}
