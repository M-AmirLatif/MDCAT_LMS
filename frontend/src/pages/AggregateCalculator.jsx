import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Helmet } from 'react-helmet-async'
import toast from 'react-hot-toast'
import ThemeToggle from '../components/ThemeToggle'
import AceBrandLogo from '../components/AceBrandLogo'
import { useAuth } from '../context/AuthContext'
import './Home.css'
import '../styles/public-auth.css'

const PRESETS = [
  {
    id: 'pmdc-2026',
    label: 'PMDC Standard (UHS / KMU / SZABMU / Sindh)',
    mdcatWeight: 50,
    fscWeight: 40,
    matricWeight: 10,
    mdcatMax: 200,
    note: 'Standard PMDC formula: 50% MDCAT + 40% FSc (Pre-Medical) + 10% Matric.',
  },
  {
    id: 'nums-2026',
    label: 'NUMS (Army Medical College & Affiliated)',
    mdcatWeight: 50,
    fscWeight: 40,
    matricWeight: 10,
    mdcatMax: 150,
    note: 'NUMS formula: 50% NUMS Entry Test (out of 150) + 40% FSc + 10% Matric.',
  },
]

const COLLEGE_PREDICTOR_LIST = [
  { name: 'King Edward Medical University (KEMU), Lahore', board: 'UHS Punjab', min: 93.2 },
  { name: 'Allama Iqbal Medical College (AIMC), Lahore', board: 'UHS Punjab', min: 92.4 },
  { name: 'Rawalpindi Medical University (RMU)', board: 'UHS Punjab', min: 91.2 },
  { name: 'Khyber Medical College (KMC), Peshawar', board: 'KMU KPK', min: 90.8 },
  { name: 'Dow Medical College (DMC), Karachi', board: 'DUHS Sindh', min: 87.5 },
  { name: 'Federal Medical College (FMC), Islamabad', board: 'SZABMU Federal', min: 91.5 },
  { name: 'Army Medical College (AMC), Rawalpindi', board: 'NUMS', min: 92.5 },
  { name: 'CMH / Private Medical Colleges (Average)', board: 'PMDC / NUMS', min: 80.0 },
]

const FAQS = [
  {
    q: 'What is the PMDC MDCAT 2026 aggregate formula?',
    a: 'Under PMDC rules, the standard MBBS/BDS merit aggregate is 50% MDCAT score + 40% FSc (HSSC Pre-Medical) + 10% Matric (SSC).',
  },
  {
    q: 'How is NUMS aggregate calculated in 2026?',
    a: 'NUMS calculates merit using 50% NUMS Entry Test marks (out of 150) + 40% FSc + 10% Matric.',
  },
  {
    q: 'What is a safe aggregate for government medical colleges in Pakistan?',
    a: 'Closing merits vary by province and year, typically ranging from ~90%–94% in Punjab (UHS) and Federal (SZABMU), ~85%–91% in KPK (KMU), and ~80%–89% in Sindh (DUHS/JSMU).',
  },
]

export default function AggregateCalculator() {
  const { user } = useAuth()
  const [presetId, setPresetId] = useState('pmdc-2026')
  const preset = PRESETS.find((item) => item.id === presetId) || PRESETS[0]

  const [matricObtained, setMatricObtained] = useState('1015')
  const [matricTotal, setMatricTotal] = useState('1100')
  const [fscObtained, setFscObtained] = useState('1020')
  const [fscTotal, setFscTotal] = useState('1100')
  const [mdcatObtained, setMdcatObtained] = useState('172')
  const [mdcatTotal, setMdcatTotal] = useState(String(preset.mdcatMax))

  const handlePresetChange = (nextId) => {
    const next = PRESETS.find((item) => item.id === nextId) || PRESETS[0]
    setPresetId(next.id)
    setMdcatTotal(String(next.mdcatMax))
    if (next.id === 'nums-2026' && Number(mdcatObtained) > 150) {
      setMdcatObtained('132')
    }
  }

  const calc = useMemo(() => {
    const mObt = Math.max(0, Number(matricObtained) || 0)
    const mTot = Math.max(1, Number(matricTotal) || 1100)
    const fObt = Math.max(0, Number(fscObtained) || 0)
    const fTot = Math.max(1, Number(fscTotal) || 1100)
    const tObt = Math.max(0, Number(mdcatObtained) || 0)
    const tTot = Math.max(1, Number(mdcatTotal) || preset.mdcatMax)

    const matricPct = Math.min(100, (mObt / mTot) * 100)
    const fscPct = Math.min(100, (fObt / fTot) * 100)
    const mdcatPct = Math.min(100, (tObt / tTot) * 100)

    const matricContrib = (matricPct * preset.matricWeight) / 100
    const fscContrib = (fscPct * preset.fscWeight) / 100
    const mdcatContrib = (mdcatPct * preset.mdcatWeight) / 100
    const total = matricContrib + fscContrib + mdcatContrib

    return {
      total: total.toFixed(4),
      matricContrib: matricContrib.toFixed(2),
      fscContrib: fscContrib.toFixed(2),
      mdcatContrib: mdcatContrib.toFixed(2),
      mdcatPct: mdcatPct.toFixed(1),
    }
  }, [matricObtained, matricTotal, fscObtained, fscTotal, mdcatObtained, mdcatTotal, preset])

  const shareText = `My ${presetId === 'nums-2026' ? 'NUMS' : 'PMDC MDCAT 2026'} aggregate is ${calc.total}%! Calculate yours free on AceMDCAT: https://www.acemdcat.com/aggregate-calculator?utm_source=share&utm_medium=calculator`

  const handleCopyShare = async () => {
    try {
      await navigator.clipboard.writeText(shareText)
      toast.success('Aggregate summary copied!')
    } catch {
      toast.error('Could not copy to clipboard.')
    }
  }

  return (
    <main className="landing">
      <Helmet>
        <title>MDCAT Aggregate Calculator 2026 (PMDC, UHS, KMU, NUMS) | AceMDCAT</title>
        <meta
          name="description"
          content="Calculate your exact PMDC MDCAT 2026, UHS, KMU, DUHS, SZABMU, and NUMS merit aggregate percentage instantly using the official 50% MDCAT, 40% FSc, 10% Matric formula."
        />
        <link rel="canonical" href="https://www.acemdcat.com/aggregate-calculator" />
        <meta property="og:title" content="MDCAT Aggregate Calculator 2026 (PMDC & NUMS) | AceMDCAT" />
        <meta
          property="og:description"
          content="Instant PMDC MDCAT 2026 & NUMS merit aggregate calculator (50% MDCAT + 40% FSc + 10% Matric)."
        />
        <meta property="og:url" content="https://www.acemdcat.com/aggregate-calculator" />
        <script type="application/ld+json">
          {JSON.stringify({
            '@context': 'https://schema.org',
            '@type': 'WebApplication',
            name: 'AceMDCAT Aggregate Calculator 2026',
            url: 'https://www.acemdcat.com/aggregate-calculator',
            applicationCategory: 'EducationalApplication',
            operatingSystem: 'All',
            offers: { '@type': 'Offer', price: '0', priceCurrency: 'PKR' },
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
        <nav className="lp-links" aria-label="Calculator navigation">
          <Link to="/">Home</Link>
          <Link to="/mcqs/biology">Subjects</Link>
          <Link to="/mcqs/flps">FLPs</Link>
          <Link to="/mcqs/past-papers">Past Papers</Link>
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

      <section className="lp-section" style={{ paddingTop: '110px', paddingBottom: '40px' }}>
        <div className="lp-container" style={{ maxWidth: '920px' }}>
          <div className="lp-section-header">
            <span className="lp-badge-pill">MERIT TOOL 2026</span>
            <h1 className="lp-section-title" style={{ marginTop: '10px' }}>
              MDCAT Aggregate Calculator 2026
            </h1>
            <p className="lp-section-desc">
              Calculate your exact PMDC, UHS, KMU, DUHS/JSMU, SZABMU, and NUMS merit percentage in seconds.
            </p>
          </div>

          <div className="ace-calc-shell">
            <div className="ace-calc-presets" role="group" aria-label="Select merit formula">
              {PRESETS.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  className={`ace-calc-preset-btn ${presetId === item.id ? 'is-active' : ''}`}
                  onClick={() => handlePresetChange(item.id)}
                >
                  {item.label}
                </button>
              ))}
            </div>

            <p className="ace-calc-note">{preset.note}</p>

            <div className="ace-calc-grid">
              <div className="ace-calc-inputs">
                <div className="ace-calc-row">
                  <label>
                    <span>Matric Obtained</span>
                    <input type="number" min="0" value={matricObtained} onChange={(e) => setMatricObtained(e.target.value)} />
                  </label>
                  <label>
                    <span>Matric Total</span>
                    <input type="number" min="1" value={matricTotal} onChange={(e) => setMatricTotal(e.target.value)} />
                  </label>
                </div>

                <div className="ace-calc-row">
                  <label>
                    <span>FSc Obtained</span>
                    <input type="number" min="0" value={fscObtained} onChange={(e) => setFscObtained(e.target.value)} />
                  </label>
                  <label>
                    <span>FSc Total</span>
                    <input type="number" min="1" value={fscTotal} onChange={(e) => setFscTotal(e.target.value)} />
                  </label>
                </div>

                <div className="ace-calc-row">
                  <label>
                    <span>{presetId === 'nums-2026' ? 'NUMS Score' : 'MDCAT Score'}</span>
                    <input type="number" min="0" value={mdcatObtained} onChange={(e) => setMdcatObtained(e.target.value)} />
                  </label>
                  <label>
                    <span>Test Total</span>
                    <input type="number" min="1" value={mdcatTotal} onChange={(e) => setMdcatTotal(e.target.value)} />
                  </label>
                </div>
              </div>

              <div className="ace-calc-result-card">
                <span className="ace-calc-result-kicker">YOUR MERIT AGGREGATE</span>
                <strong className="ace-calc-result-val">{calc.total}%</strong>
                <div className="ace-calc-breakdown">
                  <div><span>Matric (10%)</span><strong>{calc.matricContrib}%</strong></div>
                  <div><span>FSc (40%)</span><strong>{calc.fscContrib}%</strong></div>
                  <div><span>Test (50%)</span><strong>{calc.mdcatContrib}%</strong></div>
                </div>
                <div className="ace-calc-actions">
                  <button type="button" className="lp-btn lp-btn-primary lp-btn-sm" onClick={handleCopyShare}>
                    Copy Shareable Score
                  </button>
                  <a
                    className="lp-btn lp-btn-ghost lp-btn-sm"
                    href={`https://wa.me/?text=${encodeURIComponent(shareText)}`}
                    target="_blank"
                    rel="noreferrer"
                  >
                    Share on WhatsApp
                  </a>
                  <Link className="lp-btn lp-btn-ghost lp-btn-sm" to="/mdcat-merit-lists">
                    Compare Closing Merits →
                  </Link>
                </div>
              </div>
            </div>
          </div>

          <div className="ace-calc-shell" style={{ marginTop: '20px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px', marginBottom: '12px' }}>
              <div>
                <h2 style={{ margin: 0, fontSize: '1.25rem', color: '#004B3A', fontWeight: 800 }}>
                  2026 College Merit Predictor
                </h2>
                <p style={{ margin: '4px 0 0', fontSize: '0.9rem', color: '#475569' }}>
                  Live eligibility estimate based on your <strong>{calc.total}%</strong> aggregate vs reference closing merits.
                </p>
              </div>
              <Link className="lp-btn lp-btn-ghost lp-btn-sm" to="/mdcat-merit-lists">
                Full Merit Lists →
              </Link>
            </div>
            <div style={{ display: 'grid', gap: '8px' }}>
              {COLLEGE_PREDICTOR_LIST.map((college) => {
                const scoreNum = Number(calc.total) || 0
                const diff = scoreNum - college.min
                const status =
                  diff >= 0
                    ? { label: 'Likely Safe', bg: '#dcfce7', color: '#15803d', border: '#16a34a' }
                    : diff >= -1.5
                      ? { label: 'Borderline', bg: '#fef3c7', color: '#b45309', border: '#d97706' }
                      : { label: `Need +${Math.abs(diff).toFixed(1)}%`, bg: '#f1f5f9', color: '#475569', border: '#cbd5e1' }

                return (
                  <div
                    key={college.name}
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: '12px',
                      padding: '10px 14px',
                      borderRadius: '10px',
                      border: '1px solid #e2e8f0',
                      background: '#ffffff',
                      flexWrap: 'wrap',
                    }}
                  >
                    <div>
                      <div style={{ fontWeight: 700, color: '#0f172a', fontSize: '0.95rem' }}>{college.name}</div>
                      <div style={{ fontSize: '0.8rem', color: '#64748b' }}>
                        {college.board} · Est. Closing: {college.min.toFixed(1)}%
                      </div>
                    </div>
                    <span
                      style={{
                        padding: '4px 10px',
                        borderRadius: '999px',
                        fontSize: '0.78rem',
                        fontWeight: 700,
                        background: status.bg,
                        color: status.color,
                        border: `1px solid ${status.border}`,
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {status.label}
                    </span>
                  </div>
                )
              })}
            </div>
          </div>
        </div>
      </section>

      <section className="lp-section" style={{ paddingTop: '10px', paddingBottom: '60px' }}>
        <div className="lp-container" style={{ maxWidth: '920px' }}>
          <h2 className="lp-section-title" style={{ marginBottom: '22px' }}>Aggregate Formula FAQs</h2>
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
