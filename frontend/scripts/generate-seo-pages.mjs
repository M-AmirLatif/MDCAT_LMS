import fs from 'node:fs'
import path from 'node:path'

const distDir = path.resolve(process.cwd(), 'dist')
const indexPath = path.join(distDir, 'index.html')

if (!fs.existsSync(indexPath)) {
  console.error('dist/index.html not found. Run vite build first.')
  process.exit(1)
}

const baseHtml = fs.readFileSync(indexPath, 'utf8')
const BASE_URL = 'https://www.acemdcat.com'

const ROUTES = [
  {
    route: '/aggregate-calculator',
    title: 'MDCAT Aggregate Calculator 2026 (PMDC, UHS, KMU, NUMS) | AceMDCAT',
    description:
      'Calculate your exact PMDC MDCAT 2026, UHS, KMU, DUHS, SZABMU, and NUMS merit aggregate percentage instantly using the official 50% MDCAT, 40% FSc, 10% Matric formula.',
  },
  {
    route: '/mdcat-2026-syllabus',
    title: 'PMDC MDCAT 2026 Syllabus & Subject Weightage Breakdown | AceMDCAT',
    description:
      'Complete PMDC MDCAT 2026 syllabus, 200-MCQ weightage breakdown (Biology 68, Chemistry 54, Physics 54, English 18, Logic 6), and free chapter-wise practice links.',
  },
  {
    route: '/mdcat-merit-lists',
    title: 'MDCAT Closing Merit Lists 2025–2026 (UHS, KMU, DUHS, SZABMU, NUMS) | AceMDCAT',
    description:
      'Explore reference MBBS & BDS closing merit aggregate ranges across UHS Punjab, KMU KPK, DUHS/JSMU Sindh, SZABMU Federal, and NUMS medical colleges.',
  },
  {
    route: '/uhs-mdcat-punjab',
    title: 'UHS MDCAT 2026 Preparation, Past Papers & Merit (Punjab) | AceMDCAT',
    description:
      'Free UHS MDCAT 2026 preparation for Punjab students in Lahore, Multan, Rawalpindi, and Faisalabad. Practice UHS past papers, 200-MCQ FLPs, and calculate UHS merit.',
  },
  {
    route: '/kmu-mdcat-kpk',
    title: 'KMU MDCAT 2026 Preparation, Past Papers & Merit (KPK) | AceMDCAT',
    description:
      'Free KMU MDCAT 2026 preparation for KPK students in Peshawar, Abbottabad, Swat, and Mardan. Practice KMU past papers, chapter MCQs, and check KMC closing merit.',
  },
  {
    route: '/duhs-sindh-mdcat',
    title: 'Sindh MDCAT 2026 Preparation — DUHS, JSMU & LUMHS Past Papers | AceMDCAT',
    description:
      'Free Sindh MDCAT 2026 preparation for Karachi, Hyderabad, Jamshoro, and Sukkur students. Practice DUHS, JSMU, LUMHS past papers and calculate Sindh merit.',
  },
  {
    route: '/szabmu-mdcat-islamabad',
    title: 'SZABMU MDCAT 2026 Preparation, Past Papers & Merit (Islamabad) | AceMDCAT',
    description:
      'Free SZABMU MDCAT 2026 preparation for Islamabad, Federal Board (FBISE), AJK, and GB students. Practice SZABMU past papers, Federal MCQs, and calculate merit.',
  },
  {
    route: '/bumhs-mdcat-balochistan',
    title: 'BUMHS MDCAT 2026 Preparation, Past Papers & Merit (Balochistan) | AceMDCAT',
    description:
      'Free BUMHS MDCAT 2026 preparation for Quetta and Balochistan students. Practice BUMHS past papers, chapter-wise MCQs, and 200-MCQ timed FLPs.',
  },
  {
    route: '/mcqs/biology',
    title: 'MDCAT Biology MCQs 2026 — Chapter-wise Free Practice | AceMDCAT',
    description:
      'Practice chapter-wise MDCAT Biology MCQs (Cell Biology, Genetics, Bioenergetics, Physiology) aligned with PMDC 2026 syllabus with step-by-step explanations.',
  },
  {
    route: '/mcqs/chemistry',
    title: 'MDCAT Chemistry MCQs 2026 — Organic & Inorganic Practice | AceMDCAT',
    description:
      'Master MDCAT Chemistry MCQs across Atomic Structure, Chemical Bonding, Thermochemistry, and Organic Reactions with free timed chapter tests.',
  },
  {
    route: '/mcqs/physics',
    title: 'MDCAT Physics MCQs 2026 — Numericals & Concepts | AceMDCAT',
    description:
      'Practice MDCAT Physics MCQs with step-by-step numerical solutions covering Mechanics, Thermodynamics, Electrostatics, and Modern Physics.',
  },
  {
    route: '/mcqs/english',
    title: 'MDCAT English MCQs 2026 — Grammar & Vocabulary | AceMDCAT',
    description:
      'Prepare MDCAT English MCQs covering Subject-Verb Agreement, Tenses, Sentence Correction, Prepositions, and High-Yield Vocabulary.',
  },
  {
    route: '/mcqs/logical-reasoning',
    title: 'MDCAT Logical Reasoning MCQs 2026 | AceMDCAT',
    description:
      'Practice PMDC MDCAT Logical Reasoning MCQs including Critical Thinking, Syllogisms, Deduction, and Letter & Symbol Series.',
  },
  {
    route: '/mcqs/flps',
    title: 'MDCAT Full Length Papers (FLPs) 2026 — 200-MCQ Mock Simulator | AceMDCAT',
    description:
      'Simulate real PMDC MDCAT exam conditions with free 200-MCQ Full Length Papers, 210-minute timer, negative marking insights, and detailed review.',
  },
  {
    route: '/mcqs/past-papers',
    title: 'MDCAT Past Papers (UHS, KMU, DUHS, SZABMU, NUMS, BUMHS) | AceMDCAT',
    description:
      'Solve authentic MDCAT past papers from UHS Punjab, KMU KPK, DUHS/JSMU Sindh, SZABMU Federal, BUMHS Balochistan, and NUMS online for free.',
  },
  {
    route: '/past-papers/nums-2026-answer-key',
    title: 'NUMS MDCAT 2026 Solved Paper & Official Answer Key | AceMDCAT',
    description:
      'Check the NUMS MDCAT 2026 solved paper, official answer key, and full step-by-step explanations online for free on AceMDCAT.',
  },
  {
    route: '/past-papers/nums-mdcat-2026-paper',
    title: 'NUMS MDCAT 2026 Question Paper & Solutions | AceMDCAT',
    description:
      'Practice the NUMS MDCAT 2026 question paper online with instant scoring and detailed explanations.',
  },
  {
    route: '/start-free-mdcat-2026',
    title: 'Start Free MDCAT 2026 Preparation Online | AceMDCAT',
    description:
      'Join AceMDCAT for free MDCAT 2026 preparation: chapter-wise MCQs, Full Length Papers, solved past papers, flashcards, and progress analytics.',
  },
  {
    route: '/free-mdcat-preparation',
    title: 'Free MDCAT Preparation Platform Pakistan 2026 | AceMDCAT',
    description:
      'Complete free MDCAT preparation platform for Pakistani medical aspirants with 4,000+ MCQs, timed FLPs, and performance tracking.',
  },
  {
    route: '/mdcat-biology-mcqs',
    title: 'MDCAT Biology Chapter-wise MCQs 2026 | AceMDCAT',
    description:
      'Free chapter-wise MDCAT Biology MCQs (68-question PMDC weightage) with instant explanations and revision flashcards.',
  },
  {
    route: '/mdcat-chemistry-mcqs',
    title: 'MDCAT Chemistry Chapter-wise MCQs 2026 | AceMDCAT',
    description:
      'Free chapter-wise MDCAT Chemistry MCQs (54-question PMDC weightage) covering Physical, Inorganic, and Organic Chemistry.',
  },
  {
    route: '/mdcat-physics-mcqs',
    title: 'MDCAT Physics Chapter-wise MCQs 2026 | AceMDCAT',
    description:
      'Free chapter-wise MDCAT Physics MCQs (54-question PMDC weightage) with formulas and numerical step-by-step solutions.',
  },
  {
    route: '/mdcat-english-mcqs',
    title: 'MDCAT English Grammar & Vocabulary MCQs 2026 | AceMDCAT',
    description:
      'Free MDCAT English MCQs (18-question PMDC weightage) for grammar, punctuation, tenses, and vocabulary mastery.',
  },
  {
    route: '/mdcat-tips',
    title: 'MDCAT 2026 Study Tips, Guides & Strategy Blog | AceMDCAT',
    description:
      'High-yield MDCAT 2026 preparation guides, timetable strategies, syllabus weightage breakdowns, and merit tips from AceMDCAT.',
  },
  {
    route: '/about',
    title: 'About AceMDCAT — Free Medical Entrance Prep Platform',
    description:
      'Learn about AceMDCAT, Pakistan’s free MDCAT 2026 preparation platform built to make quality MCQs, FLPs, and past papers accessible to every aspirant.',
  },
  {
    route: '/contact',
    title: 'Contact AceMDCAT Support & Community',
    description:
      'Get in touch with AceMDCAT for support, MCQ feedback, teacher onboarding, or official WhatsApp study groups.',
  },
  {
    route: '/privacy-policy',
    title: 'Privacy Policy | AceMDCAT',
    description: 'Read how AceMDCAT protects your student account, quiz analytics, and personal data.',
  },
  {
    route: '/terms',
    title: 'Terms of Service | AceMDCAT',
    description: 'Review the terms of service for using the AceMDCAT learning platform.',
  },
]

function escapeHtml(value) {
  return String(value || '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
}

const API_BASE = process.env.VITE_API_URL || 'https://api.acemdcat.com/api'
const SUBJECT_LIST = [
  { slug: 'biology', name: 'Biology' },
  { slug: 'chemistry', name: 'Chemistry' },
  { slug: 'physics', name: 'Physics' },
  { slug: 'english', name: 'English' },
  { slug: 'logical-reasoning', name: 'Logical Reasoning' },
  { slug: 'flps', name: 'Full Length Papers' },
  { slug: 'past-papers', name: 'Past Papers' },
]

async function fetchJsonWithTimeout(url, timeoutMs = 5000) {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), timeoutMs)
  try {
    const res = await fetch(url, { signal: controller.signal })
    if (!res.ok) return null
    return await res.json()
  } catch {
    return null
  } finally {
    clearTimeout(timer)
  }
}

async function collectDynamicRoutes() {
  const dynamicRoutes = []
  const seen = new Set(ROUTES.map((r) => r.route))

  const [blogsRes, ...chapterResponses] = await Promise.all([
    fetchJsonWithTimeout(`${API_BASE}/blog`),
    ...SUBJECT_LIST.map((s) => fetchJsonWithTimeout(`${API_BASE}/mcqs/${s.slug}/chapters`)),
  ])

  const blogs = Array.isArray(blogsRes?.data) ? blogsRes.data : []
  for (const blog of blogs) {
    const slug = String(blog?.slug || '').trim()
    if (!slug || /[\\/?#]/.test(slug)) continue
    const route = `/mdcat-tips/${slug}`
    if (seen.has(route)) continue
    seen.add(route)
    const rawTitle = String(blog.title || 'MDCAT 2026 Guide').trim()
    const rawDesc = String(blog.excerpt || `Read ${rawTitle} on AceMDCAT.`).trim()
    dynamicRoutes.push({
      route,
      title: rawTitle.includes('AceMDCAT') ? rawTitle : `${rawTitle} | AceMDCAT`,
      description: rawDesc,
    })
  }

  chapterResponses.forEach((data, idx) => {
    const subj = SUBJECT_LIST[idx]
    const chapters = Array.isArray(data?.chapters) ? data.chapters : []
    for (const ch of chapters) {
      const chId = String(ch?.id || '').trim()
      if (!chId || /[\\/?#]/.test(chId)) continue
      const chName = String(ch?.name || chId).trim()
      const countText = ch?.mcqCount ? `${ch.mcqCount} ` : ''
      const route = `/mcqs/${subj.slug}/${chId}`
      if (!seen.has(route)) {
        seen.add(route)
        dynamicRoutes.push({
          route,
          title: `${chName} — ${subj.name} MCQs | AceMDCAT`,
          description: `Practice ${countText}${chName} MCQs for ${subj.name} MDCAT 2026 with instant feedback, timer, and step-by-step explanations on AceMDCAT.`,
        })
      }
      if (subj.slug === 'past-papers') {
        const paperRoute = `/past-papers/${chId}`
        if (!seen.has(paperRoute)) {
          seen.add(paperRoute)
          dynamicRoutes.push({
            route: paperRoute,
            title: `${chName} — MDCAT Past Paper & Answer Key | AceMDCAT`,
            description: `Solve ${chName} (${countText}MCQs) online with answer key and detailed explanations on AceMDCAT.`,
          })
        }
      }
    }
  })

  return dynamicRoutes
}

const dynamicRoutes = await collectDynamicRoutes()
const allRoutes = [...ROUTES, ...dynamicRoutes]

let generatedCount = 0
for (const item of allRoutes) {
  const canonical = `${BASE_URL}${item.route}`
  const safeTitle = escapeHtml(item.title)
  const safeDesc = escapeHtml(item.description)

  let html = baseHtml
  html = html.replace(/<title>[\s\S]*?<\/title>/, `<title>${safeTitle}</title>`)
  html = html.replace(
    /<meta\s+name="description"[\s\S]*?\/>/,
    `<meta name="description" content="${safeDesc}" />`,
  )
  html = html.replace(
    /<meta\s+property="og:title"[\s\S]*?\/>/,
    `<meta property="og:title" content="${safeTitle}" />`,
  )
  html = html.replace(
    /<meta\s+property="og:description"[\s\S]*?\/>/,
    `<meta property="og:description" content="${safeDesc}" />`,
  )
  html = html.replace(
    /<meta\s+property="og:url"[\s\S]*?\/>/,
    `<meta property="og:url" content="${canonical}" />`,
  )
  html = html.replace(
    /<meta\s+name="twitter:title"[\s\S]*?\/>/,
    `<meta name="twitter:title" content="${safeTitle}" />`,
  )
  html = html.replace(
    /<meta\s+name="twitter:description"[\s\S]*?\/>/,
    `<meta name="twitter:description" content="${safeDesc}" />`,
  )
  html = html.replace(
    /<link\s+rel="canonical"[\s\S]*?\/>/,
    `<link rel="canonical" href="${canonical}" />`,
  )

  const h1Text = escapeHtml(String(item.title || '').replace(/\s*\|\s*AceMDCAT.*$/i, '').trim())
  const seoBodyFallback = [
    `<main data-seo-prerender="true" style="max-width:960px;margin:40px auto;padding:0 20px;font-family:system-ui,sans-serif;color:#0f172a">`,
    `<h1>${h1Text}</h1>`,
    `<p>${safeDesc}</p>`,
    `<nav aria-label="AceMDCAT Quick Links" style="display:flex;flex-wrap:wrap;gap:12px;margin-top:16px">`,
    `<a href="/mcqs/biology">Biology MCQs</a>`,
    `<a href="/mcqs/chemistry">Chemistry MCQs</a>`,
    `<a href="/mcqs/physics">Physics MCQs</a>`,
    `<a href="/mcqs/english">English MCQs</a>`,
    `<a href="/mcqs/flps">200-MCQ FLPs</a>`,
    `<a href="/aggregate-calculator">Aggregate Calculator</a>`,
    `<a href="/mdcat-2026-syllabus">PMDC 2026 Syllabus</a>`,
    `<a href="/mdcat-merit-lists">Closing Merit Lists</a>`,
    `<a href="/mdcat-tips">MDCAT Tips</a>`,
    `</nav>`,
    `</main>`,
  ].join('')

  html = html.replace(
    /<div id="root"><\/div>/,
    `<div id="root">${seoBodyFallback}</div>`,
  )

  const targetDir = path.join(distDir, item.route.replace(/^\/+/, ''))
  fs.mkdirSync(targetDir, { recursive: true })
  fs.writeFileSync(path.join(targetDir, 'index.html'), html, 'utf8')
  generatedCount += 1
}

console.log(`Generated ${generatedCount} static SEO route HTML files in dist/ (${ROUTES.length} static + ${dynamicRoutes.length} dynamic)`)
