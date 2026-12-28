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
const API_BASE = process.env.VITE_API_URL || 'https://api.acemdcat.com/api'

const SUBJECT_LIST = [
  {
    slug: 'biology',
    name: 'Biology',
    weightage: '68 MCQs (34%)',
    overview:
      'Biology carries the highest weightage in the PMDC MDCAT exam with 68 MCQs covering Cell Structure & Function, Biological Molecules, Enzymes, Bioenergetics, Diversity Among Plants & Animals, Nutrition, Gaseous Exchange, Transport, Homeostasis, Support & Movement, Coordination & Control, Reproduction, Inheritance, Evolution, and Biotechnology.',
  },
  {
    slug: 'chemistry',
    name: 'Chemistry',
    weightage: '54 MCQs (27%)',
    overview:
      'Chemistry accounts for 54 MCQs in MDCAT across Physical, Inorganic, and Organic Chemistry: Fundamental Concepts, Atomic Structure, Gases, Liquids, Solids, Chemical Equilibrium, Reaction Kinetics, Thermochemistry, Electrochemistry, Chemical Bonding, s- & p-Block Elements, Transition Elements, Hydrocarbons, Alkyl Halides, Alcohols & Phenols, Aldehydes & Ketones, Carboxylic Acids, and Macromolecules.',
  },
  {
    slug: 'physics',
    name: 'Physics',
    weightage: '54 MCQs (27%)',
    overview:
      'Physics makes up 54 MCQs in MDCAT with conceptual and numerical problems across Force & Motion, Work & Energy, Rotational & Circular Motion, Waves, Thermodynamics, Electrostatics, Current Electricity, Electromagnetism, Electromagnetic Induction, Electronics, Dawn of Modern Physics, Atomic Spectra, and Nuclear Physics.',
  },
  {
    slug: 'english',
    name: 'English',
    weightage: '18 MCQs (9%)',
    overview:
      'English contributes 18 MCQs in PMDC MDCAT testing Vocabulary, Synonyms & Antonyms, Tenses, Subject-Verb Agreement, Prepositions, Sentence Correction, Punctuation, Articles, and Reading Comprehension.',
  },
  {
    slug: 'logical-reasoning',
    name: 'Logical Reasoning',
    weightage: '6 MCQs (3%)',
    overview:
      'Logical Reasoning includes 6 MCQs in MDCAT focused on Critical Thinking, Letter & Symbol Series, Logical Deduction, Logical Problems, Course of Action, and Cause & Effect.',
  },
  {
    slug: 'flps',
    name: 'Full Length Papers',
    weightage: '200 MCQs (3.5 Hours)',
    overview:
      'Full Length Papers (FLPs) simulate the complete 200-MCQ PMDC MDCAT exam (Biology 68, Chemistry 54, Physics 54, English 18, Logical Reasoning 6) with a 210-minute timer, subject-wise analytics, and detailed step-by-step review.',
  },
  {
    slug: 'past-papers',
    name: 'Past Papers',
    weightage: 'UHS, KMU, DUHS, SZABMU, BUMHS & NUMS',
    overview:
      'Practice authentic provincial and federal MDCAT past papers from UHS Punjab, KMU KPK, DUHS/JSMU/LUMHS Sindh, SZABMU Islamabad, BUMHS Balochistan, and NUMS with official answer keys and explanations.',
  },
]

const SUBJECT_MAP = Object.fromEntries(SUBJECT_LIST.map((s) => [s.slug, s]))

const ROUTES = [
  {
    route: '/aggregate-calculator',
    title: 'MDCAT Aggregate Calculator 2026 (PMDC, UHS, KMU, NUMS) | AceMDCAT',
    description:
      'Calculate your exact PMDC MDCAT 2026, UHS, KMU, DUHS, SZABMU, and NUMS merit aggregate percentage instantly using the official 50% MDCAT, 40% FSc, 10% Matric formula.',
    sections: [
      {
        heading: 'Official PMDC MDCAT 2026 Merit Formula',
        paragraphs: [
          'Most public and private medical colleges under PMDC (UHS Punjab, KMU KPK, DUHS/JSMU Sindh, SZABMU Islamabad, BUMHS Balochistan) follow the standard 50% MDCAT + 40% FSc (Pre-Medical) + 10% Matriculation aggregate formula.',
          'Example calculation: ((MDCAT Score / 200) × 50) + ((FSc Marks / 1100) × 40) + ((Matric Marks / 1100) × 10). Enter your obtained and total marks in the interactive calculator to compute your exact percentage up to 4 decimal places.',
        ],
      },
      {
        heading: 'Provincial & NUMS Aggregate Guidance',
        paragraphs: [
          'For NUMS AMC & CMH admissions, NUMS calculates aggregate using its 50% NUMS Entry Test, 40% FSc, and 10% Matric weighting. Compare your calculated aggregate against recent MBBS and BDS closing merits across Pakistan.',
        ],
      },
    ],
  },
  {
    route: '/mdcat-2026-syllabus',
    title: 'PMDC MDCAT 2026 Syllabus & Subject Weightage Breakdown | AceMDCAT',
    description:
      'Complete PMDC MDCAT 2026 syllabus, 200-MCQ weightage breakdown (Biology 68, Chemistry 54, Physics 54, English 18, Logic 6), and free chapter-wise practice links.',
    sections: [
      {
        heading: 'PMDC MDCAT 2026 Paper Pattern & Subject Weightage',
        paragraphs: [
          'The PMDC MDCAT exam consists of 200 multiple-choice questions (MCQs) to be solved in 3 hours and 30 minutes (210 minutes) with no negative marking. Passing threshold is 55% for MBBS and 50% for BDS.',
          'Subject distribution: Biology 68 MCQs (34%), Chemistry 54 MCQs (27%), Physics 54 MCQs (27%), English 18 MCQs (9%), and Logical Reasoning 6 MCQs (3%).',
        ],
      },
    ],
  },
  {
    route: '/mdcat-merit-lists',
    title: 'MDCAT Closing Merit Lists 2025–2026 (UHS, KMU, DUHS, SZABMU, NUMS) | AceMDCAT',
    description:
      'Explore reference MBBS & BDS closing merit aggregate ranges across UHS Punjab, KMU KPK, DUHS/JSMU Sindh, SZABMU Federal, and NUMS medical colleges.',
    sections: [
      {
        heading: 'Public & Private Medical College Closing Merits in Pakistan',
        paragraphs: [
          'Compare historical and expected MBBS and BDS closing aggregates for King Edward Medical University (KEMU), Allama Iqbal Medical College (AIMC), Khyber Medical College (KMC), Dow Medical College (DMC), Federal Medical College (FMC), Bolan Medical College (BMC), and Army Medical College (AMC).',
          'Use our MDCAT Aggregate Calculator alongside Full Length Papers to benchmark your target score for your province.',
        ],
      },
    ],
  },
  {
    route: '/uhs-mdcat-punjab',
    title: 'UHS MDCAT 2026 Preparation, Past Papers & Merit (Punjab) | AceMDCAT',
    description:
      'Free UHS MDCAT 2026 preparation for Punjab students in Lahore, Multan, Rawalpindi, and Faisalabad. Practice UHS past papers, 200-MCQ FLPs, and calculate UHS merit.',
    sections: [
      {
        heading: 'UHS Punjab MDCAT 2026 Complete Prep Hub',
        paragraphs: [
          'University of Health Sciences (UHS) Lahore conducts MDCAT for public and private medical and dental colleges across Punjab including KEMU, AIMC, SIMS, FJMU, RMC, and NMC.',
          'Focus strongly on PTB (Punjab Textbook Board) Biology, Chemistry, and Physics lines, practice UHS past papers, and take 200-MCQ Full Length Papers under timed conditions.',
        ],
      },
    ],
  },
  {
    route: '/kmu-mdcat-kpk',
    title: 'KMU MDCAT 2026 Preparation, Past Papers & Merit (KPK) | AceMDCAT',
    description:
      'Free KMU MDCAT 2026 preparation for KPK students in Peshawar, Abbottabad, Swat, and Mardan. Practice KMU past papers, chapter MCQs, and check KMC closing merit.',
    sections: [
      {
        heading: 'KMU Khyber Pakhtunkhwa MDCAT 2026 Prep Guide',
        paragraphs: [
          'Khyber Medical University (KMU) Peshawar conducts MDCAT for KMC Peshawar, KGMC, Ayub Medical College Abbottabad, Saidu Medical College Swat, and other KPK medical colleges.',
          'Master KPK textbook concepts alongside PMDC syllabus chapters, solve KMU/ETEA past papers, and track your accuracy across all five subjects.',
        ],
      },
    ],
  },
  {
    route: '/duhs-sindh-mdcat',
    title: 'Sindh MDCAT 2026 Preparation — DUHS, JSMU & LUMHS Past Papers | AceMDCAT',
    description:
      'Free Sindh MDCAT 2026 preparation for Karachi, Hyderabad, Jamshoro, and Sukkur students. Practice DUHS, JSMU, LUMHS past papers and calculate Sindh merit.',
    sections: [
      {
        heading: 'Sindh MDCAT 2026 (DUHS, JSMU, LUMHS) Preparation',
        paragraphs: [
          'Prepare for Sindh public and private medical universities including Dow University of Health Sciences (DUHS), Jinnah Sindh Medical University (JSMU), Liaquat University of Medical & Health Sciences (LUMHS), SMBBMU Larkana, and PUMHSW.',
          'Practice Sindh Board aligned chapter-wise MCQs, solved past papers, and full-length mock tests.',
        ],
      },
    ],
  },
  {
    route: '/szabmu-mdcat-islamabad',
    title: 'SZABMU MDCAT 2026 Preparation, Past Papers & Merit (Islamabad) | AceMDCAT',
    description:
      'Free SZABMU MDCAT 2026 preparation for Islamabad, Federal Board (FBISE), AJK, and GB students. Practice SZABMU past papers, Federal MCQs, and calculate merit.',
    sections: [
      {
        heading: 'SZABMU Islamabad, FBISE, AJK & GB MDCAT 2026',
        paragraphs: [
          'Shaheed Zulfiqar Ali Bhutto Medical University (SZABMU) conducts MDCAT for Federal Medical College (FMC) Islamabad, AJK medical colleges, and Gilgit-Baltistan seats.',
          'Solve National Book Foundation / FBISE aligned Biology, Chemistry, Physics, English, and Logical Reasoning MCQs with instant explanations.',
        ],
      },
    ],
  },
  {
    route: '/bumhs-mdcat-balochistan',
    title: 'BUMHS MDCAT 2026 Preparation, Past Papers & Merit (Balochistan) | AceMDCAT',
    description:
      'Free BUMHS MDCAT 2026 preparation for Quetta and Balochistan students. Practice BUMHS past papers, chapter-wise MCQs, and 200-MCQ timed FLPs.',
    sections: [
      {
        heading: 'BUMHS Quetta & Balochistan MDCAT 2026 Prep',
        paragraphs: [
          'Bolan University of Medical and Health Sciences (BUMHS) Quetta conducts MDCAT for Bolan Medical College (BMC) and Balochistan medical & dental seats.',
          'Build speed and accuracy with free chapter-wise MCQs, past papers, and 200-MCQ Full Length Papers.',
        ],
      },
    ],
  },
  {
    route: '/mcqs/biology',
    subjectSlug: 'biology',
    title: 'MDCAT Biology MCQs 2026 — Chapter-wise Free Practice | AceMDCAT',
    description:
      'Practice chapter-wise MDCAT Biology MCQs (Cell Biology, Genetics, Bioenergetics, Physiology) aligned with PMDC 2026 syllabus with step-by-step explanations.',
  },
  {
    route: '/mcqs/chemistry',
    subjectSlug: 'chemistry',
    title: 'MDCAT Chemistry MCQs 2026 — Organic & Inorganic Practice | AceMDCAT',
    description:
      'Master MDCAT Chemistry MCQs across Atomic Structure, Chemical Bonding, Thermochemistry, and Organic Reactions with free timed chapter tests.',
  },
  {
    route: '/mcqs/physics',
    subjectSlug: 'physics',
    title: 'MDCAT Physics MCQs 2026 — Numericals & Concepts | AceMDCAT',
    description:
      'Practice MDCAT Physics MCQs with step-by-step numerical solutions covering Mechanics, Thermodynamics, Electrostatics, and Modern Physics.',
  },
  {
    route: '/mcqs/english',
    subjectSlug: 'english',
    title: 'MDCAT English MCQs 2026 — Grammar & Vocabulary | AceMDCAT',
    description:
      'Prepare MDCAT English MCQs covering Subject-Verb Agreement, Tenses, Sentence Correction, Prepositions, and High-Yield Vocabulary.',
  },
  {
    route: '/mcqs/logical-reasoning',
    subjectSlug: 'logical-reasoning',
    title: 'MDCAT Logical Reasoning MCQs 2026 | AceMDCAT',
    description:
      'Practice PMDC MDCAT Logical Reasoning MCQs including Critical Thinking, Syllogisms, Deduction, and Letter & Symbol Series.',
  },
  {
    route: '/mcqs/flps',
    subjectSlug: 'flps',
    title: 'MDCAT Full Length Papers (FLPs) 2026 — 200-MCQ Mock Simulator | AceMDCAT',
    description:
      'Simulate real PMDC MDCAT exam conditions with free 200-MCQ Full Length Papers, 210-minute timer, negative marking insights, and detailed review.',
  },
  {
    route: '/mcqs/past-papers',
    subjectSlug: 'past-papers',
    title: 'MDCAT Past Papers (UHS, KMU, DUHS, SZABMU, NUMS, BUMHS) | AceMDCAT',
    description:
      'Solve authentic MDCAT past papers from UHS Punjab, KMU KPK, DUHS/JSMU Sindh, SZABMU Federal, BUMHS Balochistan, and NUMS online for free.',
  },
  {
    route: '/past-papers/nums-2026-answer-key',
    subjectSlug: 'past-papers',
    title: 'NUMS MDCAT 2026 Solved Paper & Official Answer Key | AceMDCAT',
    description:
      'Check the NUMS MDCAT 2026 solved paper, official answer key, and full step-by-step explanations online for free on AceMDCAT.',
  },
  {
    route: '/past-papers/nums-mdcat-2026-paper',
    subjectSlug: 'past-papers',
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
    subjectSlug: 'biology',
    title: 'MDCAT Biology Chapter-wise MCQs 2026 | AceMDCAT',
    description:
      'Free chapter-wise MDCAT Biology MCQs (68-question PMDC weightage) with instant explanations and revision flashcards.',
  },
  {
    route: '/mdcat-chemistry-mcqs',
    subjectSlug: 'chemistry',
    title: 'MDCAT Chemistry Chapter-wise MCQs 2026 | AceMDCAT',
    description:
      'Free chapter-wise MDCAT Chemistry MCQs (54-question PMDC weightage) covering Physical, Inorganic, and Organic Chemistry.',
  },
  {
    route: '/mdcat-physics-mcqs',
    subjectSlug: 'physics',
    title: 'MDCAT Physics Chapter-wise MCQs 2026 | AceMDCAT',
    description:
      'Free chapter-wise MDCAT Physics MCQs (54-question PMDC weightage) with formulas and numerical step-by-step solutions.',
  },
  {
    route: '/mdcat-english-mcqs',
    subjectSlug: 'english',
    title: 'MDCAT English Grammar & Vocabulary MCQs 2026 | AceMDCAT',
    description:
      'Free MDCAT English MCQs (18-question PMDC weightage) for grammar, punctuation, tenses, and vocabulary mastery.',
  },
  {
    route: '/mdcat-tips',
    isBlogIndex: true,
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

function stripMarkdown(text) {
  return String(text || '')
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/[#*_`>\[\]()]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

async function fetchJsonWithTimeout(url, timeoutMs = 8000) {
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

async function collectCatalog() {
  const [blogsRes, ...chapterResponses] = await Promise.all([
    fetchJsonWithTimeout(`${API_BASE}/blog`),
    ...SUBJECT_LIST.map((s) => fetchJsonWithTimeout(`${API_BASE}/mcqs/${s.slug}/chapters`)),
  ])

  const blogs = Array.isArray(blogsRes?.data) ? blogsRes.data : []
  const chaptersBySubject = {}
  SUBJECT_LIST.forEach((subj, idx) => {
    const chapters = Array.isArray(chapterResponses[idx]?.chapters)
      ? chapterResponses[idx].chapters
      : []
    chaptersBySubject[subj.slug] = chapters
  })

  return { blogs, chaptersBySubject }
}

function renderLinkList(items) {
  if (!items.length) return ''
  return `<ul style="display:grid;grid-template-columns:repeat(auto-fill,minmax(240px,1fr));gap:8px;list-style:none;padding:0;margin:12px 0">${items
    .map(
      (item) =>
        `<li><a href="${escapeHtml(item.href)}" style="color:#0369a1;text-decoration:underline">${escapeHtml(item.label)}</a>${item.meta ? ` <span style="color:#64748b;font-size:13px">(${escapeHtml(item.meta)})</span>` : ''}</li>`,
    )
    .join('')}</ul>`
}

function renderCoreNavHtml() {
  const navLinks = [
    { href: '/', label: 'Home' },
    { href: '/mcqs/biology', label: 'Biology MCQs' },
    { href: '/mcqs/chemistry', label: 'Chemistry MCQs' },
    { href: '/mcqs/physics', label: 'Physics MCQs' },
    { href: '/mcqs/english', label: 'English MCQs' },
    { href: '/mcqs/logical-reasoning', label: 'Logical Reasoning' },
    { href: '/mcqs/flps', label: '200-MCQ FLPs' },
    { href: '/mcqs/past-papers', label: 'Past Papers' },
    { href: '/aggregate-calculator', label: 'Aggregate Calculator' },
    { href: '/mdcat-2026-syllabus', label: 'PMDC 2026 Syllabus' },
    { href: '/mdcat-merit-lists', label: 'Closing Merit Lists' },
    { href: '/mdcat-tips', label: 'MDCAT Tips & Blog' },
    { href: '/uhs-mdcat-punjab', label: 'UHS Punjab' },
    { href: '/kmu-mdcat-kpk', label: 'KMU KPK' },
    { href: '/duhs-sindh-mdcat', label: 'DUHS Sindh' },
    { href: '/szabmu-mdcat-islamabad', label: 'SZABMU Federal' },
    { href: '/bumhs-mdcat-balochistan', label: 'BUMHS Balochistan' },
  ]
  return `<nav aria-label="AceMDCAT Navigation" style="display:flex;flex-wrap:wrap;gap:12px;margin-top:24px;padding-top:16px;border-top:1px solid #e2e8f0">${navLinks
    .map((l) => `<a href="${l.href}">${escapeHtml(l.label)}</a>`)
    .join('')}</nav>`
}

function buildPrerenderBody(item, catalog) {
  const { blogs, chaptersBySubject } = catalog
  const h1Text = String(item.title || '').replace(/\s*\|\s*AceMDCAT.*$/i, '').trim()
  const parts = [
    `<main data-seo-prerender="true" style="max-width:960px;margin:40px auto;padding:0 20px;font-family:system-ui,sans-serif;color:#0f172a;line-height:1.6">`,
    `<h1>${escapeHtml(h1Text)}</h1>`,
    `<p>${escapeHtml(item.description)}</p>`,
  ]

  if (Array.isArray(item.sections)) {
    for (const sec of item.sections) {
      parts.push(`<h2>${escapeHtml(sec.heading)}</h2>`)
      for (const p of sec.paragraphs || []) {
        parts.push(`<p>${escapeHtml(p)}</p>`)
      }
    }
  }

  // Subject pages (and subject SEO landing pages) get all chapter links + weightage overview
  if (item.subjectSlug && SUBJECT_MAP[item.subjectSlug]) {
    const subj = SUBJECT_MAP[item.subjectSlug]
    const chapters = chaptersBySubject[item.subjectSlug] || []
    parts.push(`<h2>${escapeHtml(subj.name)} PMDC MDCAT 2026 Overview (${escapeHtml(subj.weightage)})</h2>`)
    parts.push(`<p>${escapeHtml(subj.overview)}</p>`)
    if (chapters.length) {
      parts.push(`<h2>${escapeHtml(subj.name)} Chapters &amp; Practice Tests (${chapters.length})</h2>`)
      parts.push(
        renderLinkList(
          chapters.map((ch) => ({
            href:
              item.subjectSlug === 'past-papers' && item.route.startsWith('/past-papers/')
                ? `/past-papers/${ch.id}`
                : `/mcqs/${item.subjectSlug}/${ch.id}`,
            label: ch.name || ch.id,
            meta: ch.mcqCount ? `${ch.mcqCount} MCQs` : '',
          })),
        ),
      )
    }
  }

  // Individual chapter or past paper pages get detailed study context + sibling chapters
  if (item.chapterMeta) {
    const { subject, chapter, siblings } = item.chapterMeta
    const subj = SUBJECT_MAP[subject]
    parts.push(`<h2>About ${escapeHtml(chapter.name || chapter.id)} (${escapeHtml(subj?.name || subject)})</h2>`)
    if (chapter.description) {
      parts.push(`<p>${escapeHtml(chapter.description)}</p>`)
    }
    if (subj) {
      parts.push(`<p>${escapeHtml(subj.overview)}</p>`)
    }
    parts.push(
      `<p>Practice ${chapter.mcqCount ? `${escapeHtml(chapter.mcqCount)} ` : ''}exam-style ${escapeHtml(chapter.name || chapter.id)} MCQs online on AceMDCAT with timed quiz mode, instant answer verification, and detailed step-by-step explanations aligned with the PMDC MDCAT 2026 syllabus.</p>`,
    )
    if (siblings.length) {
      parts.push(`<h2>More ${escapeHtml(subj?.name || subject)} Chapters</h2>`)
      parts.push(
        renderLinkList(
          siblings.slice(0, 24).map((s) => ({
            href: `/mcqs/${subject}/${s.id}`,
            label: s.name || s.id,
            meta: s.mcqCount ? `${s.mcqCount} MCQs` : '',
          })),
        ),
      )
    }
  }

  // Blog index gets all article links
  if (item.isBlogIndex && blogs.length) {
    parts.push(`<h2>Latest MDCAT 2026 Articles &amp; Guides (${blogs.length})</h2>`)
    parts.push(
      renderLinkList(
        blogs.map((b) => ({
          href: `/mdcat-tips/${b.slug}`,
          label: b.title || b.slug,
          meta: b.category || 'Guide',
        })),
      ),
    )
  }

  // Individual blog post gets excerpt/body summary + related posts
  if (item.blogMeta) {
    const { blog, otherBlogs } = item.blogMeta
    const cleanContent = stripMarkdown(blog.content || '')
    if (cleanContent) {
      parts.push(`<h2>Article Summary</h2>`)
      parts.push(`<p>${escapeHtml(cleanContent.slice(0, 1200))}${cleanContent.length > 1200 ? '…' : ''}</p>`)
    }
    if (otherBlogs.length) {
      parts.push(`<h2>More MDCAT Preparation Guides</h2>`)
      parts.push(
        renderLinkList(
          otherBlogs.slice(0, 10).map((b) => ({
            href: `/mdcat-tips/${b.slug}`,
            label: b.title || b.slug,
          })),
        ),
      )
    }
  }

  // Home / generic pages get full subject + popular chapter + blog directory
  if (item.isHome || (!item.subjectSlug && !item.chapterMeta && !item.blogMeta && !item.isBlogIndex)) {
    parts.push(`<h2>Free MDCAT 2026 Subjects &amp; Mock Exams</h2>`)
    parts.push(
      renderLinkList(
        SUBJECT_LIST.map((s) => {
          const totalMcqs = (chaptersBySubject[s.slug] || []).reduce(
            (sum, c) => sum + (Number(c.mcqCount) || 0),
            0,
          )
          return {
            href: `/mcqs/${s.slug}`,
            label: `${s.name} MCQs`,
            meta: totalMcqs ? `${totalMcqs} MCQs` : s.weightage,
          }
        }),
      ),
    )
    if (blogs.length) {
      parts.push(`<h2>High-Yield MDCAT 2026 Study Guides</h2>`)
      parts.push(
        renderLinkList(
          blogs.slice(0, 8).map((b) => ({
            href: `/mdcat-tips/${b.slug}`,
            label: b.title || b.slug,
          })),
        ),
      )
    }
  }

  parts.push(renderCoreNavHtml())
  parts.push(`</main>`)
  return parts.join('')
}

function buildDynamicRoutes(catalog) {
  const { blogs, chaptersBySubject } = catalog
  const dynamicRoutes = []
  const seen = new Set(ROUTES.map((r) => r.route))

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
      blogMeta: {
        blog,
        otherBlogs: blogs.filter((b) => b?.slug && b.slug !== slug),
      },
    })
  }

  for (const subj of SUBJECT_LIST) {
    const chapters = chaptersBySubject[subj.slug] || []
    for (const ch of chapters) {
      const chId = String(ch?.id || '').trim()
      if (!chId || /[\\/?#]/.test(chId)) continue
      const chName = String(ch?.name || chId).trim()
      const countText = ch?.mcqCount ? `${ch.mcqCount} ` : ''
      const siblings = chapters.filter((s) => String(s?.id || '').trim() !== chId)
      const route = `/mcqs/${subj.slug}/${chId}`
      if (!seen.has(route)) {
        seen.add(route)
        dynamicRoutes.push({
          route,
          title: `${chName} — ${subj.name} MCQs | AceMDCAT`,
          description: `Practice ${countText}${chName} MCQs for ${subj.name} MDCAT 2026 with instant feedback, timer, and step-by-step explanations on AceMDCAT.`,
          chapterMeta: { subject: subj.slug, chapter: ch, siblings },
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
            chapterMeta: { subject: subj.slug, chapter: ch, siblings },
          })
        }
      }
    }
  }

  return dynamicRoutes
}

function injectMetaAndBody(item, catalog) {
  const canonical = item.route === '/' ? `${BASE_URL}/` : `${BASE_URL}${item.route}`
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

  const seoBodyFallback = buildPrerenderBody(item, catalog)
  html = html.replace(
    /<\/head>/,
    `<style>.js-boot [data-seo-prerender]{display:none}</style><script>document.documentElement.classList.add('js-boot')</script></head>`,
  )
  html = html.replace(/<div id="root"><\/div>/, `<div id="root">${seoBodyFallback}</div>`)
  return html
}

const catalog = await collectCatalog()
const dynamicRoutes = buildDynamicRoutes(catalog)
const allRoutes = [...ROUTES, ...dynamicRoutes]

// 1. Enrich root dist/index.html so Googlebot sees internal links & H1 on `/` immediately
const homeItem = {
  route: '/',
  isHome: true,
  title: 'AceMDCAT — Free MDCAT 2026 Preparation, MCQs, FLPs & Past Papers',
  description:
    'Prepare for PMDC MDCAT 2026 for free with chapter-wise Biology, Chemistry, Physics, English & Logical Reasoning MCQs, 200-MCQ Full Length Papers, solved past papers, and an official aggregate calculator.',
}
fs.writeFileSync(indexPath, injectMetaAndBody(homeItem, catalog), 'utf8')

// 2. Generate static SEO HTML for every public route
let generatedCount = 0
for (const item of allRoutes) {
  const html = injectMetaAndBody(item, catalog)
  const targetDir = path.join(distDir, item.route.replace(/^\/+/, ''))
  fs.mkdirSync(targetDir, { recursive: true })
  fs.writeFileSync(path.join(targetDir, 'index.html'), html, 'utf8')
  generatedCount += 1
}

// 3. Write a direct same-origin sitemap.xml into dist/ containing all canonical URLs
const sitemapUrls = [
  { loc: `${BASE_URL}/`, changefreq: 'daily', priority: '1.0' },
  ...allRoutes.map((r) => ({
    loc: `${BASE_URL}${r.route}`,
    changefreq: r.route.startsWith('/mcqs/') || r.route.startsWith('/mdcat-tips') ? 'weekly' : 'monthly',
    priority: r.chapterMeta || r.blogMeta ? '0.8' : '0.9',
  })),
]

const sitemapXml = [
  '<?xml version="1.0" encoding="UTF-8"?>',
  '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
  ...sitemapUrls.map(
    (u) =>
      `  <url>\n    <loc>${escapeHtml(u.loc)}</loc>\n    <changefreq>${u.changefreq}</changefreq>\n    <priority>${u.priority}</priority>\n  </url>`,
  ),
  '</urlset>',
  '',
].join('\n')

fs.writeFileSync(path.join(distDir, 'sitemap.xml'), sitemapXml, 'utf8')

console.log(
  `Generated ${generatedCount} static SEO route HTML files + root index.html + dist/sitemap.xml (${sitemapUrls.length} URLs; ${ROUTES.length} static + ${dynamicRoutes.length} dynamic)`,
)
