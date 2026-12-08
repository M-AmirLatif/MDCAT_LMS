import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Helmet } from 'react-helmet-async'
import ThemeToggle from '../components/ThemeToggle'
import { useAuth } from '../context/AuthContext'
import './Home.css'
import '../styles/public-auth.css'

const BOARDS = [
  { id: 'all', label: 'All Boards' },
  { id: 'uhs', label: 'UHS (Punjab)' },
  { id: 'kmu', label: 'KMU (KPK)' },
  { id: 'sindh', label: 'DUHS / Sindh' },
  { id: 'szabmu', label: 'SZABMU (Federal)' },
  { id: 'nums', label: 'NUMS (AMC & CMHs)' },
]

const MERIT_RECORDS = [
  { board: 'uhs', university: 'UHS Punjab', college: 'King Edward Medical University (KEMU), Lahore', program: 'MBBS (Open Merit)', range: '93.5% – 94.6%' },
  { board: 'uhs', university: 'UHS Punjab', college: 'Allama Iqbal Medical College (AIMC), Lahore', program: 'MBBS (Open Merit)', range: '92.4% – 93.4%' },
  { board: 'uhs', university: 'UHS Punjab', college: 'Services Institute of Medical Sciences (SIMS), Lahore', program: 'MBBS (Open Merit)', range: '91.8% – 92.8%' },
  { board: 'uhs', university: 'UHS Punjab', college: 'Rawalpindi Medical University (RMU)', program: 'MBBS (Open Merit)', range: '91.5% – 92.5%' },
  { board: 'uhs', university: 'UHS Punjab', college: 'Nishtar Medical University, Multan', program: 'MBBS (Open Merit)', range: '91.0% – 92.0%' },
  { board: 'uhs', university: 'UHS Punjab', college: 'Government Medical Colleges (Punjab Closing)', program: 'MBBS (Open Merit)', range: '90.2% – 91.3%' },
  { board: 'kmu', university: 'KMU KPK', college: 'Khyber Medical College (KMC), Peshawar', program: 'MBBS (Open Merit)', range: '90.5% – 91.8%' },
  { board: 'kmu', university: 'KMU KPK', college: 'Ayub Medical College (AMC), Abbottabad', program: 'MBBS (Open Merit)', range: '88.8% – 90.2%' },
  { board: 'kmu', university: 'KMU KPK', college: 'Saidu / Bannu / KIMS (KPK Closing)', program: 'MBBS (Open Merit)', range: '86.5% – 88.5%' },
  { board: 'sindh', university: 'DUHS / Sindh', college: 'Dow Medical College (DMC), Karachi', program: 'MBBS (Karachi Merit)', range: '88.0% – 89.5%' },
  { board: 'sindh', university: 'DUHS / Sindh', college: 'Sindh Medical College (JSMU), Karachi', program: 'MBBS (Karachi Merit)', range: '85.5% – 87.2%' },
  { board: 'sindh', university: 'LUMHS / Sindh', college: 'Liaquat University of Medical & Health Sciences, Jamshoro', program: 'MBBS (District Quota)', range: '80.5% – 84.5%' },
  { board: 'szabmu', university: 'SZABMU Federal', college: 'Federal Medical College (FMC), Islamabad', program: 'MBBS (Open / Federal)', range: '91.5% – 93.2%' },
  { board: 'szabmu', university: 'SZABMU Federal', college: 'Shaikh Khalifa Bin Zayed Al-Nahyan Medical College (SKZMDC)', program: 'MBBS (Federal / Punjab)', range: '91.8% – 93.0%' },
  { board: 'nums', university: 'NUMS', college: 'Army Medical College (AMC), Rawalpindi', program: 'MBBS (Paying Cadet / Open)', range: '91.0% – 93.5%' },
  { board: 'nums', university: 'NUMS', college: 'CMH Lahore / CMH Multan / CIMS (NUMS Private)', program: 'MBBS (Open Merit)', range: '82.0% – 87.5%' },
]

const FAQS = [
  {
    q: 'How are MBBS closing merit aggregates calculated for UHS, KMU, Sindh, and SZABMU?',
    a: 'All provincial admitting universities follow the PMDC weightage: 50% MDCAT + 40% FSc (HSSC Pre-Medical) + 10% Matric (SSC). NUMS uses 50% NUMS Entry Test (out of 150) + 40% FSc + 10% Matric.',
  },
  {
    q: 'Why do closing merits change slightly every year?',
    a: 'Closing merit shifts based on MDCAT paper difficulty, total applicants, FSc score distributions, and available MBBS/BDS seats in each province.',
  },
  {
    q: 'What MDCAT score do I need for 91%+ aggregate?',
    a: 'If you have ~92% in Matric and ~92% in FSc, you generally need 180+ out of 200 (90%+) in MDCAT to cross a 91% overall aggregate. Use our free Aggregate Calculator to test your exact numbers.',
  },
]

export default function MdcatMeritLists() {
  const { user } = useAuth()
  const [activeBoard, setActiveBoard] = useState('all')

  const filtered = useMemo(() => {
    if (activeBoard === 'all') return MERIT_RECORDS
    return MERIT_RECORDS.filter((row) => row.board === activeBoard)
  }, [activeBoard])

  return (
    <main className="landing">
      <Helmet>
        <title>MDCAT Closing Merit Lists 2025–2026 (UHS, KMU, DUHS, SZABMU, NUMS) | AceMDCAT</title>
        <meta
          name="description"
          content="Explore reference MBBS & BDS closing merit aggregate ranges across UHS Punjab, KMU KPK, DUHS/JSMU Sindh, SZABMU Federal, and NUMS medical colleges."
        />
        <link rel="canonical" href="https://www.acemdcat.com/mdcat-merit-lists" />
        <meta property="og:title" content="MDCAT Closing Merit Lists (UHS, KMU, Sindh, SZABMU, NUMS) | AceMDCAT" />
        <meta
          property="og:description"
          content="Compare reference MBBS closing merit aggregate ranges across Pakistan's top government and NUMS medical colleges."
        />
        <meta property="og:url" content="https://www.acemdcat.com/mdcat-merit-lists" />
        <script type="application/ld+json">
          {JSON.stringify({
            '@context': 'https://schema.org',
            '@type': 'BreadcrumbList',
            itemListElement: [
              { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://www.acemdcat.com/' },
              { '@type': 'ListItem', position: 2, name: 'MDCAT Merit Lists', item: 'https://www.acemdcat.com/mdcat-merit-lists' },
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
          <svg viewBox="0 0 40 40" width="32" height="32" fill="none" aria-hidden="true">
            <path d="M20 4 6 10.5 20 17l14-6.5L20 4Z" fill="#18d6a3" />
            <path d="M11 13.5v5.5c0 2.6 4 4.8 9 4.8s9-2.2 9-4.8v-5.5" stroke="#38bdf8" strokeWidth="2.2" strokeLinecap="round" />
            <path d="M10 34 20 14l10 20h-4.5l-5.5-11.5L14.5 34H10Z" fill="url(#aceMeritGrad)" />
            <defs>
              <linearGradient id="aceMeritGrad" x1="10" y1="14" x2="30" y2="34" gradientUnits="userSpaceOnUse">
                <stop stopColor="#18d6a3" />
                <stop offset="1" stopColor="#2563eb" />
              </linearGradient>
            </defs>
          </svg>
          <span>AceMDCAT</span>
        </Link>
        <nav className="lp-links" aria-label="Merit list navigation">
          <Link to="/">Home</Link>
          <Link to="/aggregate-calculator">Aggregate Calculator</Link>
          <Link to="/mdcat-2026-syllabus">2026 Syllabus</Link>
          <Link to="/mcqs/flps">FLPs</Link>
          <Link to="/mcqs/past-papers">Past Papers</Link>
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
            <span className="lp-badge-pill">MERIT ARCHIVE &amp; BENCHMARKS</span>
            <h1 className="lp-section-title" style={{ marginTop: '10px' }}>
              Medical College Closing Merit Lists
            </h1>
            <p className="lp-section-desc">
              Typical MBBS closing aggregate benchmarks across UHS Punjab, KMU KPK, DUHS/LUMHS Sindh, SZABMU Federal, and NUMS. Always verify final cycle cutoffs on your university portal.
            </p>
          </div>

          <div className="ace-calc-presets" style={{ justifyContent: 'center', marginTop: '18px' }} role="tablist" aria-label="Filter by admitting university">
            {BOARDS.map((b) => (
              <button
                key={b.id}
                type="button"
                role="tab"
                aria-selected={activeBoard === b.id}
                className={`ace-calc-preset-btn ${activeBoard === b.id ? 'is-active' : ''}`}
                onClick={() => setActiveBoard(b.id)}
              >
                {b.label}
              </button>
            ))}
          </div>

          <div className="ace-merit-table-wrap">
            <table className="ace-merit-table">
              <thead>
                <tr>
                  <th>Board / University</th>
                  <th>Medical College</th>
                  <th>Category</th>
                  <th>Typical Closing Aggregate</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((row) => (
                  <tr key={`${row.board}-${row.college}`}>
                    <td><span className="ace-merit-board-tag">{row.university}</span></td>
                    <td><strong>{row.college}</strong></td>
                    <td>{row.program}</td>
                    <td><span className="ace-merit-range">{row.range}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="lp-section-cta" style={{ display: 'flex', flexWrap: 'wrap', gap: '12px', justifyContent: 'center', marginTop: '28px' }}>
            <Link className="lp-btn lp-btn-primary" to="/aggregate-calculator">
              Calculate Your 2026 Aggregate →
            </Link>
            <Link className="lp-btn lp-btn-ghost" to="/mcqs/flps">
              Practice 200-MCQ Mock FLP
            </Link>
          </div>

          <div className="ace-calc-presets" style={{ justifyContent: 'center', marginTop: '20px' }}>
            <Link className="ace-calc-preset-btn" to="/uhs-mdcat-punjab">UHS Punjab Guide →</Link>
            <Link className="ace-calc-preset-btn" to="/kmu-mdcat-kpk">KMU KPK Guide →</Link>
            <Link className="ace-calc-preset-btn" to="/duhs-sindh-mdcat">Sindh DUHS Guide →</Link>
            <Link className="ace-calc-preset-btn" to="/szabmu-mdcat-islamabad">SZABMU Federal Guide →</Link>
            <Link className="ace-calc-preset-btn" to="/bumhs-mdcat-balochistan">BUMHS Balochistan Guide →</Link>
          </div>
        </div>
      </section>

      <section className="lp-section" style={{ paddingTop: '10px', paddingBottom: '60px' }}>
        <div className="lp-container" style={{ maxWidth: '1040px' }}>
          <h2 className="lp-section-title" style={{ marginBottom: '22px' }}>Merit List FAQs</h2>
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
