import { Link } from 'react-router-dom'
import { Helmet } from 'react-helmet-async'
import ThemeToggle from '../components/ThemeToggle'
import AceBrandLogo from '../components/AceBrandLogo'
import { useAuth } from '../context/AuthContext'
import './Home.css'
import '../styles/public-auth.css'

const REGIONAL_DATA = {
  uhs: {
    route: '/uhs-mdcat-punjab',
    regionCode: 'PK-PB',
    regionName: 'Punjab, Pakistan',
    badge: 'PUNJAB • UHS LAHORE',
    title: 'UHS MDCAT 2026 Preparation (Punjab)',
    metaTitle: 'UHS MDCAT 2026 Preparation, Past Papers & Merit (Punjab) | AceMDCAT',
    metaDesc:
      'Free UHS MDCAT 2026 preparation for Punjab students in Lahore, Multan, Rawalpindi, and Faisalabad. Practice UHS past papers, 200-MCQ FLPs, and calculate UHS merit.',
    intro:
      'Prepare for the University of Health Sciences (UHS) MDCAT across Lahore, Rawalpindi, Multan, Faisalabad, Bahawalpur, and Gujranwala with Punjab-aligned MCQs, UHS past papers, and timed mock FLPs.',
    cities: ['Lahore', 'Rawalpindi', 'Multan', 'Faisalabad', 'Bahawalpur', 'Sargodha'],
    colleges: [
      ['King Edward Medical University (KEMU), Lahore', '93.5% – 94.6%'],
      ['Allama Iqbal Medical College (AIMC), Lahore', '92.4% – 93.4%'],
      ['Services Institute of Medical Sciences (SIMS), Lahore', '91.8% – 92.8%'],
      ['Rawalpindi Medical University (RMU)', '91.5% – 92.5%'],
      ['Nishtar Medical University, Multan', '91.0% – 92.0%'],
      ['Punjab Government MBBS Closing Range', '90.2% – 91.3%'],
    ],
    tips: [
      'Focus heavily on Punjab Textbook Board (PTB) Biology lines and diagrams.',
      'Practice UHS Physics numericals under timed 200-MCQ pressure without a calculator.',
      'Solve 2018–2025 UHS past papers to master recurring Organic Chemistry & Genetics traps.',
    ],
    faqs: [
      {
        q: 'How does UHS calculate Punjab MDCAT 2026 aggregate?',
        a: 'UHS follows the PMDC formula: 50% MDCAT score (out of 200) + 40% FSc Pre-Medical + 10% Matric.',
      },
      {
        q: 'Which books should UHS MDCAT students prioritize?',
        a: 'Punjab Textbook Board (PTB) textbooks for Biology, Chemistry, and Physics are primary for UHS, supplemented with PMDC 2026 syllabus topics.',
      },
      {
        q: 'What is a safe UHS aggregate for government MBBS in Punjab?',
        a: 'Historically, open-merit government MBBS seats in Punjab close around 90.2%–91.3%, while KEMU Lahore often closes above 93.5%.',
      },
    ],
  },
  kmu: {
    route: '/kmu-mdcat-kpk',
    regionCode: 'PK-KP',
    regionName: 'Khyber Pakhtunkhwa, Pakistan',
    badge: 'KPK • KMU PESHAWAR',
    title: 'KMU MDCAT 2026 Preparation (KPK)',
    metaTitle: 'KMU MDCAT 2026 Preparation, Past Papers & Merit (KPK) | AceMDCAT',
    metaDesc:
      'Free KMU MDCAT 2026 preparation for KPK students in Peshawar, Abbottabad, Swat, and Mardan. Practice KMU past papers, chapter MCQs, and check KMC closing merit.',
    intro:
      'Prepare for Khyber Medical University (KMU) MDCAT across Peshawar, Abbottabad, Mardan, Swat, Kohat, and Bannu with KPK-aligned chapter MCQs, solved past papers, and 200-MCQ FLPs.',
    cities: ['Peshawar', 'Abbottabad', 'Mardan', 'Swat', 'Kohat', 'Bannu'],
    colleges: [
      ['Khyber Medical College (KMC), Peshawar', '90.5% – 91.8%'],
      ['Ayub Medical College (AMC), Abbottabad', '88.8% – 90.2%'],
      ['Saidu Medical College, Swat', '87.5% – 89.0%'],
      ['KPK Government MBBS Closing Range', '86.5% – 88.5%'],
    ],
    tips: [
      'Master KPK textbook Biology terminology and exact enzyme/pathway facts.',
      'Practice KMU past papers for conceptual Chemistry reactions and stoichiometry.',
      'Use timed 200-MCQ FLPs to keep pacing consistent across all 210 minutes.',
    ],
    faqs: [
      {
        q: 'How is KMU MDCAT 2026 merit calculated?',
        a: 'KMU calculates merit as 50% MDCAT + 40% FSc Pre-Medical + 10% Matric.',
      },
      {
        q: 'Which textbooks are best for KMU MDCAT?',
        a: 'KPK Textbook Board books (Peshawar Board) paired with PMDC 2026 syllabus guidelines are essential for KMU aspirants.',
      },
      {
        q: 'What aggregate is needed for Khyber Medical College (KMC) Peshawar?',
        a: 'KMC Peshawar open merit typically ranges around 90.5%–91.8%, while overall KPK government MBBS closes near 86.5%–88.5%.',
      },
    ],
  },
  sindh: {
    route: '/duhs-sindh-mdcat',
    regionCode: 'PK-SD',
    regionName: 'Sindh, Pakistan',
    badge: 'SINDH • DUHS / JSMU / LUMHS',
    title: 'Sindh MDCAT 2026 Preparation (DUHS, JSMU & LUMHS)',
    metaTitle: 'Sindh MDCAT 2026 Preparation — DUHS, JSMU & LUMHS Past Papers | AceMDCAT',
    metaDesc:
      'Free Sindh MDCAT 2026 preparation for Karachi, Hyderabad, Jamshoro, and Sukkur students. Practice DUHS, JSMU, LUMHS past papers and calculate Sindh merit.',
    intro:
      'Prepare for Sindh MDCAT (DUHS, JSMU, LUMHS, SMBBMU) across Karachi, Hyderabad, Jamshoro, Sukkur, Larkana, and Nawabshah with free chapter-wise MCQs, English drills, and Sindh past papers.',
    cities: ['Karachi', 'Hyderabad', 'Jamshoro', 'Sukkur', 'Larkana', 'Nawabshah'],
    colleges: [
      ['Dow Medical College (DMC / DUHS), Karachi', '88.0% – 89.5%'],
      ['Sindh Medical College (JSMU), Karachi', '85.5% – 87.2%'],
      ['Liaquat University (LUMHS), Jamshoro', '80.5% – 84.5%'],
    ],
    tips: [
      'Focus on Sindh Textbook Board (STBB) Biology & Chemistry concepts.',
      'Practice English grammar, tenses, and vocabulary—Sindh papers test accuracy closely.',
      'Solve DUHS & JSMU past papers to get comfortable with district-wise merit competition.',
    ],
    faqs: [
      {
        q: 'What is the Sindh MDCAT 2026 aggregate formula?',
        a: 'Sindh admitting universities follow the PMDC formula: 50% MDCAT + 40% FSc (Intermediate) + 10% Matric.',
      },
      {
        q: 'What is the typical closing merit for Dow Medical College (DMC) Karachi?',
        a: 'Dow Medical College Karachi merit typically ranges between 88.0% and 89.5%, depending on annual test difficulty.',
      },
      {
        q: 'Can Sindh students practice DUHS and JSMU past papers free here?',
        a: 'Yes, all Sindh past papers, chapter-wise MCQs, and 200-MCQ FLPs are 100% free on AceMDCAT.',
      },
    ],
  },
  szabmu: {
    route: '/szabmu-mdcat-islamabad',
    regionCode: 'PK-IS',
    regionName: 'Islamabad, AJK & Gilgit-Baltistan, Pakistan',
    badge: 'FEDERAL / AJK / GB • SZABMU',
    title: 'SZABMU MDCAT 2026 Preparation (Islamabad & Federal)',
    metaTitle: 'SZABMU MDCAT 2026 Preparation, Past Papers & Merit (Islamabad) | AceMDCAT',
    metaDesc:
      'Free SZABMU MDCAT 2026 preparation for Islamabad, Federal Board (FBISE), AJK, and GB students. Practice SZABMU past papers, Federal MCQs, and calculate merit.',
    intro:
      'Prepare for Shaheed Zulfiqar Ali Bhutto Medical University (SZABMU) MDCAT across Islamabad, Federal Board (FBISE), Azad Kashmir (AJK), and Gilgit-Baltistan with Federal-aligned MCQs and FLPs.',
    cities: ['Islamabad', 'Rawalpindi', 'Muzaffarabad', 'Mirpur', 'Gilgit', 'Skardu'],
    colleges: [
      ['Federal Medical College (FMC), Islamabad', '91.5% – 93.2%'],
      ['SKZMDC Lahore (Federal Quota)', '91.8% – 93.0%'],
      ['AJK / Regional Quota Seats', '87.5% – 90.8%'],
    ],
    tips: [
      'Prioritize Federal Board (FBISE / National Book Foundation) textbooks.',
      'Practice analytical & application-based Biology and Physics questions.',
      'Use our 200-MCQ FLPs and Aggregate Calculator to benchmark against FMC Islamabad.',
    ],
    faqs: [
      {
        q: 'Who takes the SZABMU MDCAT exam?',
        a: 'Candidates from Islamabad Capital Territory (ICT), Azad Jammu & Kashmir (AJK), Gilgit-Baltistan (GB), and overseas/federal seats appear through SZABMU.',
      },
      {
        q: 'Which syllabus books are recommended for SZABMU MDCAT?',
        a: 'Federal Board (National Book Foundation) textbooks aligned with the PMDC 2026 syllabus.',
      },
      {
        q: 'What aggregate is needed for Federal Medical College (FMC) Islamabad?',
        a: 'Open/Federal merit for FMC Islamabad typically closes between 91.5% and 93.2%.',
      },
    ],
  },
  bumhs: {
    route: '/bumhs-mdcat-balochistan',
    regionCode: 'PK-BA',
    regionName: 'Balochistan, Pakistan',
    badge: 'BALOCHISTAN • BUMHS QUETTA',
    title: 'BUMHS MDCAT 2026 Preparation (Balochistan)',
    metaTitle: 'BUMHS MDCAT 2026 Preparation, Past Papers & Merit (Balochistan) | AceMDCAT',
    metaDesc:
      'Free BUMHS MDCAT 2026 preparation for Quetta and Balochistan students. Practice BUMHS past papers, chapter-wise MCQs, and 200-MCQ timed FLPs.',
    intro:
      'Prepare for Bolan University of Medical & Health Sciences (BUMHS) MDCAT across Quetta, Turbat, Khuzdar, Loralai, and all districts of Balochistan with free MCQs, past papers, and timed FLPs.',
    cities: ['Quetta', 'Turbat', 'Khuzdar', 'Loralai', 'Jhal Magsi', 'Makran'],
    colleges: [
      ['Bolan Medical College (BMC), Quetta', '78.0% – 85.0% (District Dependent)'],
      ['Makran / Jhalawan / Loralai Medical Colleges', '74.0% – 82.0% (District Quota)'],
    ],
    tips: [
      'Build rock-solid fundamentals in Biology and Chemistry using Balochistan & Federal textbooks.',
      'Practice timed chapter tests daily to eliminate silly mistakes in English and Logic.',
      'Attempt at least 5 full 200-MCQ FLPs before exam day.',
    ],
    faqs: [
      {
        q: 'How is BUMHS Balochistan MDCAT aggregate calculated?',
        a: 'BUMHS uses the standard PMDC merit formula: 50% MDCAT + 40% FSc Pre-Medical + 10% Matric.',
      },
      {
        q: 'Can Balochistan students access all AceMDCAT MCQs and FLPs free?',
        a: 'Yes! Every chapter bank, past paper, and Full Length Paper on AceMDCAT is 100% free.',
      },
      {
        q: 'How can I check my target score for Bolan Medical College Quetta?',
        a: 'Use our free Aggregate Calculator with your Matric and FSc marks to see the exact MDCAT score you need.',
      },
    ],
  },
}

export default function RegionalMdcatPage({ board }) {
  const { user } = useAuth()
  const data = REGIONAL_DATA[board] || REGIONAL_DATA.uhs
  const canonicalUrl = `https://www.acemdcat.com${data.route}`

  return (
    <main className="landing">
      <Helmet>
        <title>{data.metaTitle}</title>
        <meta name="description" content={data.metaDesc} />
        <meta name="geo.region" content={data.regionCode} />
        <link rel="canonical" href={canonicalUrl} />
        <meta property="og:title" content={data.metaTitle} />
        <meta property="og:description" content={data.metaDesc} />
        <meta property="og:url" content={canonicalUrl} />
        <script type="application/ld+json">
          {JSON.stringify({
            '@context': 'https://schema.org',
            '@type': 'BreadcrumbList',
            itemListElement: [
              { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://www.acemdcat.com/' },
              { '@type': 'ListItem', position: 2, name: data.title, item: canonicalUrl },
            ],
          })}
        </script>
        <script type="application/ld+json">
          {JSON.stringify({
            '@context': 'https://schema.org',
            '@type': 'Course',
            name: data.title,
            description: data.metaDesc,
            provider: {
              '@type': 'EducationalOrganization',
              name: 'AceMDCAT',
              url: 'https://www.acemdcat.com/',
              areaServed: {
                '@type': 'AdministrativeArea',
                name: data.regionName,
              },
            },
          })}
        </script>
        <script type="application/ld+json">
          {JSON.stringify({
            '@context': 'https://schema.org',
            '@type': 'FAQPage',
            mainEntity: data.faqs.map((item) => ({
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
        <nav className="lp-links" aria-label="Regional navigation">
          <Link to="/">Home</Link>
          <Link to="/mcqs/past-papers">Past Papers</Link>
          <Link to="/mcqs/flps">FLPs</Link>
          <Link to="/aggregate-calculator">Aggregate Calculator</Link>
          <Link to="/mdcat-merit-lists">Merit Lists</Link>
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
            <span className="lp-badge-pill">{data.badge}</span>
            <h1 className="lp-section-title" style={{ marginTop: '10px' }}>
              {data.title}
            </h1>
            <p className="lp-section-desc">{data.intro}</p>
          </div>

          <div className="ace-calc-presets" style={{ justifyContent: 'center', marginTop: '16px', gap: '8px' }}>
            {data.cities.map((city) => (
              <span
                key={city}
                style={{
                  background: 'rgba(255, 255, 255, 0.14)',
                  color: '#ffffff',
                  border: '1px solid rgba(255, 255, 255, 0.3)',
                  padding: '6px 14px',
                  borderRadius: '999px',
                  fontSize: '13px',
                  fontWeight: 600,
                }}
              >
                {city}
              </span>
            ))}
          </div>

          <div className="ace-merit-table-wrap">
            <table className="ace-merit-table">
              <thead>
                <tr>
                  <th>Top Medical College</th>
                  <th>Typical Closing Merit Range</th>
                </tr>
              </thead>
              <tbody>
                {data.colleges.map(([name, range]) => (
                  <tr key={name}>
                    <td><strong>{name}</strong></td>
                    <td><span className="ace-merit-range">{range}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="ace-calc-shell" style={{ marginTop: '24px' }}>
            <h2 style={{ fontSize: '1.35rem', textAlign: 'left', margin: '0 0 14px', color: '#004B3A', fontWeight: 800 }}>
              High-Yield Prep Strategy
            </h2>
            <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'grid', gap: '10px' }}>
              {data.tips.map((tip) => (
                <li key={tip} style={{ display: 'flex', alignItems: 'flex-start', gap: '10px', color: '#1e293b', fontSize: '14.5px', fontWeight: 500, lineHeight: 1.5 }}>
                  <span className="ace-auth-check-badge" style={{ flexShrink: 0, marginTop: '2px' }} aria-hidden="true">✓</span>
                  <span style={{ color: '#1e293b' }}>{tip}</span>
                </li>
              ))}
            </ul>
            <div className="lp-section-cta" style={{ display: 'flex', flexWrap: 'wrap', gap: '12px', justifyContent: 'flex-start', marginTop: '20px' }}>
              <Link className="lp-btn lp-btn-primary" to="/mcqs/past-papers">
                Practice Past Papers →
              </Link>
              <Link className="lp-btn lp-btn-ghost" to="/mcqs/flps">
                Take 200-MCQ Mock FLP
              </Link>
              <Link className="lp-btn lp-btn-ghost" to="/aggregate-calculator">
                Calculate Aggregate
              </Link>
            </div>
          </div>
        </div>
      </section>

      <section className="lp-section" style={{ paddingTop: '10px', paddingBottom: '60px' }}>
        <div className="lp-container" style={{ maxWidth: '1040px' }}>
          <h2 className="lp-section-title" style={{ marginBottom: '22px' }}>Frequently Asked Questions</h2>
          <div className="lp-faq-grid">
            {data.faqs.map((item) => (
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
