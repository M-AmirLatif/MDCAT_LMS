import { startTransition, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { Link, useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import toast from 'react-hot-toast'
import API, { getUserFriendlyErrorMessage } from '../services/api'
import { useAuth } from '../context/AuthContext'
import { useSearch } from '../context/SearchContext'
import { Helmet } from 'react-helmet-async'
import MCQRenderer, { formatFormulasInText } from '../components/MCQRenderer'
import ReportMcqModal from '../components/ReportMcqModal'
import { openSocialCommunityModal } from '../components/SocialCommunityModal'
import { normalizeImageUrl } from '../utils/mediaUrls'
import './PlatformPages.css'
import './MCQTest.css'
import './TestReview.css'
import '../styles/mcq-experience.css'

const SUBJECTS = [
  {
    id: 'biology',
    name: 'Biology',
    accent: '#1DB884',
    progress: 'linear-gradient(135deg,#1DB884,#2DD99B)',
  },
  {
    id: 'chemistry',
    name: 'Chemistry',
    accent: '#6C47FF',
    progress: 'linear-gradient(135deg,#6C47FF,#1DB884)',
  },
  {
    id: 'physics',
    name: 'Physics',
    accent: '#4A90E2',
    progress: 'linear-gradient(135deg,#4A90E2,#6AABFF)',
  },
  {
    id: 'english',
    name: 'English',
    accent: '#F59E0B',
    progress: 'linear-gradient(135deg,#F59E0B,#FBB040)',
  },
  {
    id: 'logical-reasoning',
    name: 'Logical Reasoning',
    accent: '#06B6D4',
    progress: 'linear-gradient(135deg,#06B6D4,#3B82F6)',
  },
  {
    id: 'flps',
    name: 'Full Length Papers',
    shortName: 'FLPs',
    accent: '#8B5CF6',
    progress: 'linear-gradient(135deg,#6366F1,#8B5CF6)',
  },
  {
    id: 'past-papers',
    name: 'Past Papers',
    accent: '#EC4899',
    progress: 'linear-gradient(135deg,#8B5CF6,#EC4899)',
  },
]

export const FLP_SUBJECTS = [
  'Biology',
  'Chemistry',
  'Physics',
  'English',
  'Logical Reasoning',
]

const getAssignedSubjectNames = (user) => {
  if (user?.role !== 'teacher') return []
  const assigned = Array.isArray(user.assignedSubjects) && user.assignedSubjects.length
    ? user.assignedSubjects
    : user.assignedSubject
      ? [user.assignedSubject]
      : []
  return assigned.map((subject) => String(subject || '').trim()).filter(Boolean)
}

const emptyMcqForm = {
  question: '',
  questionImages: [],
  optionA: '',
  optionAImages: [],
  optionB: '',
  optionBImages: [],
  optionC: '',
  optionCImages: [],
  optionD: '',
  optionDImages: [],
  correctAnswer: 'A',
  explanation: '',
  explanationImages: [],
  subject: 'Biology',
}

const letters = ['A', 'B', 'C', 'D']

const compactImageList = (...values) => values
  .flatMap((value) => {
    if (!value) return []
    return Array.isArray(value) ? value.filter(Boolean) : [value]
  })
  .filter((value) => Boolean(normalizeImageUrl(value)))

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
  option?.imageUrl,
  option?.imageUrls,
  option?.src,
  option?.url,
  mcq?.[`option${letter}Images`],
  mcq?.[`option${letter}Image`],
  mcq?.[`option${letter}ImageUrl`],
  mcq?.[`option${letter}ImageUrls`],
)


const getQuizResultStorageKey = (userKey, subject, chapterId) =>
  `mcq-result-${userKey}-${subject}-${chapterId}`

const getLegacyQuizResultStorageKey = (subject, chapterId) =>
  `mcq-result-${subject}-${chapterId}`

const readStoredQuizResult = (userKey, subject, chapterId) => {
  const key = getQuizResultStorageKey(userKey, subject, chapterId)
  try {
    const direct = JSON.parse(localStorage.getItem(key) || sessionStorage.getItem(key) || 'null')
    if (direct) return direct
    if (userKey !== 'guest') {
      const guestKey = getQuizResultStorageKey('guest', subject, chapterId)
      const guestResult = JSON.parse(localStorage.getItem(guestKey) || sessionStorage.getItem(guestKey) || 'null')
      if (guestResult) {
        const payload = JSON.stringify(guestResult)
        localStorage.setItem(key, payload)
        sessionStorage.setItem(key, payload)
        return guestResult
      }
    }
    const legacyKey = getLegacyQuizResultStorageKey(subject, chapterId)
    return JSON.parse(sessionStorage.getItem(legacyKey) || 'null')
  } catch {
    // Ignore corrupt browser storage so a fresh quiz can start normally.
    return null
  }
}

const clearStoredQuizResult = (userKey, subject, chapterId) => {
  const keys = [
    getQuizResultStorageKey(userKey, subject, chapterId),
    getLegacyQuizResultStorageKey(subject, chapterId),
  ]
  keys.forEach((key) => {
    localStorage.removeItem(key)
    sessionStorage.removeItem(key)
  })
}

const getPendingQuizSubmitKey = (subject, chapterId) =>
  `pending-mcq-submit-${subject}-${chapterId}`

const savePendingQuizSubmit = (subject, chapterId, data) => {
  const key = getPendingQuizSubmitKey(subject, chapterId)
  const serialized = JSON.stringify({ ...data, savedAt: Date.now() })
  try {
    localStorage.setItem(key, serialized)
    sessionStorage.setItem(key, serialized)
  } catch {
    // Ignore storage quota errors
  }
}

const readPendingQuizSubmit = (subject, chapterId) => {
  const key = getPendingQuizSubmitKey(subject, chapterId)
  try {
    const raw = localStorage.getItem(key) || sessionStorage.getItem(key)
    if (!raw) return null
    const parsed = JSON.parse(raw)
    if (!parsed?.payload) return null
    if (parsed.savedAt && Date.now() - Number(parsed.savedAt) > 24 * 60 * 60 * 1000) {
      localStorage.removeItem(key)
      sessionStorage.removeItem(key)
      return null
    }
    return parsed
  } catch {
    return null
  }
}

const clearPendingQuizSubmit = (subject, chapterId) => {
  const key = getPendingQuizSubmitKey(subject, chapterId)
  localStorage.removeItem(key)
  sessionStorage.removeItem(key)
}

const getNumericMcqNumber = (mcq) => {
  const value = mcq?.originalQuestionNumber || mcq?.questionNumber || mcq?.csvRowIndex
  const raw = String(value ?? '').trim()
  const extracted = raw.match(/^\D*(\d+(?:\.\d+)?)\D*$/)?.[1] || raw
  const number = Number(extracted)
  return Number.isFinite(number) && number >= 1 ? number : null
}

const getMcqDisplayNumberOffset = (items = [], reviewItems = []) => {
  const numbers = items
    .map(getNumericMcqNumber)
    .filter((number) => number !== null)
  if (!numbers.length || numbers.some((number) => number === 1)) return 0
  const reviewNumbers = reviewItems
    .map(getNumericMcqNumber)
    .filter((number) => number !== null)
  if (reviewNumbers.includes(1)) return 0

  const numberedItems = items
    .map((mcq) => ({
      number: getNumericMcqNumber(mcq),
      csvRowIndex: Number(mcq?.csvRowIndex),
    }))
    .filter(
      (item) =>
        item.number !== null &&
        Number.isFinite(item.csvRowIndex) &&
        item.csvRowIndex > 0,
    )
  if (
    numberedItems.length >= 2 &&
    numberedItems.every((item) => item.number === item.csvRowIndex + 1)
  ) {
    return -1
  }

  const sortedNumbers = [...new Set(numbers)].sort((a, b) => a - b)
  const isHeaderShiftedSequence = sortedNumbers.every(
    (number, index) => number === index + 2,
  )
  return isHeaderShiftedSequence ? -1 : 0
}

const getMcqDisplayNumber = (mcq, fallbackIndex, offset = 0) => {
  const numeric = getNumericMcqNumber(mcq)
  if (numeric !== null) return String(Math.max(1, numeric + offset))
  return String(
    mcq?.originalQuestionNumber ||
      mcq?.questionNumber ||
      mcq?.csvRowIndex ||
      (Number.isFinite(fallbackIndex) ? fallbackIndex + 1 : ''),
  ).trim()
}

const getOptionImages = (mcq, letter, index) =>
  mcqOptionImages(mcq, mcq?.options?.[index], letter)

async function uploadMcqImage(file) {
  const data = new FormData()
  data.append('file', file)
  const res = await API.post('/uploads/single', data, {
    headers: { 'Content-Type': 'multipart/form-data' },
  })
  return res.data.url || res.data.fileUrl || res.data.secure_url || res.data.secureUrl || res.data.absoluteUrl
}

function McqImagePreview({ image, label, index, onRemove }) {
  const src = normalizeImageUrl(image)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    setFailed(false)
  }, [src])

  return (
    <div className="mcq-image-preview">
      {src && !failed ? (
        <img
          src={src}
          alt={`${label} ${index + 1}`}
          loading="eager"
          onError={() => setFailed(true)}
        />
      ) : (
        <div className="mcq-image-unavailable" role="status">Image unavailable</div>
      )}
      <button type="button" onClick={onRemove}>
        Remove
      </button>
    </div>
  )
}
function McqImageManager({ id, label, images = [], onChange }) {
  const [uploading, setUploading] = useState(false)
  const addImage = (nextUrl) => {
    const clean = String(nextUrl || '').trim()
    if (!clean) return
    onChange([...(images || []), clean])
  }

  const uploadFile = async (file, sourceLabel = label) => {
    if (!file) return
    if (!String(file.type || '').startsWith('image/')) {
      toast.error('Only image files can be uploaded here.')
      return
    }
    setUploading(true)
    try {
      const uploadedUrl = await uploadMcqImage(file)
      addImage(uploadedUrl)
      toast.success(`${sourceLabel} uploaded`)
    } catch (error) {
      toast.error(getUserFriendlyErrorMessage(error, 'We could not upload this image.'))
    } finally {
      setUploading(false)
    }
  }

  const handleUpload = async (event) => {
    try {
      await uploadFile(event.target.files?.[0])
    } finally {
      event.target.value = ''
    }
  }

  const handlePaste = async (event) => {
    const items = Array.from(event.clipboardData?.items || [])
    const imageItem = items.find((item) => String(item.type || '').startsWith('image/'))
    const file = imageItem?.getAsFile()
    if (!file) return
    event.preventDefault()
    await uploadFile(file, `${label} pasted`)
  }

  const pasteFromClipboard = async () => {
    if (!navigator.clipboard?.read) {
      toast.error('Click this image field and press Ctrl+V to paste a copied image.')
      return
    }
    try {
      const clipboardItems = await navigator.clipboard.read()
      for (const clipboardItem of clipboardItems) {
        const imageType = clipboardItem.types.find((type) => type.startsWith('image/'))
        if (!imageType) continue
        const blob = await clipboardItem.getType(imageType)
        const extension = imageType.split('/')[1] || 'png'
        const file = new File([blob], `pasted-${Date.now()}.${extension}`, {
          type: imageType,
        })
        await uploadFile(file, `${label} pasted`)
        return
      }
      toast.error('No copied image found. Copy the image itself, then paste here.')
    } catch (error) {
      toast.error('Clipboard access was blocked. Click the image field and press Ctrl+V.')
    }
  }

  return (
    <div className="mcq-image-manager" onPaste={handlePaste}>
      <div className="mcq-image-manager-head">
        <span>{label}</span>
        <div className="mcq-image-manager-actions">
          <button
            className="btn btn-ghost btn-sm"
            type="button"
            onClick={pasteFromClipboard}
            disabled={uploading}
          >
            Paste image
          </button>
          <label className="btn btn-secondary btn-sm" htmlFor={id}>
            {uploading ? 'Uploading...' : 'Upload image'}
          </label>
        </div>
        <input id={id} type="file" accept="image/*" onChange={handleUpload} hidden />
      </div>
      <div
        className="mcq-image-paste-zone"
        tabIndex={0}
        role="button"
        aria-label={`Paste copied image for ${label}`}
      >
        Click here and press Ctrl+V to paste a copied image, or upload a saved file.
      </div>
      {images?.length ? (
        <div className="mcq-image-preview-grid">
          {images.map((image, index) => (
            <McqImagePreview
              key={`${normalizeImageUrl(image) || index}-${index}`}
              image={image}
              label={label}
              index={index}
              onRemove={() => onChange(images.filter((_, itemIndex) => itemIndex !== index))}
            />
          ))}
        </div>
      ) : null}
    </div>
  )
}

function subjectById(id) {
  return SUBJECTS.find(
    (subject) => subject.id === String(id || '').toLowerCase(),
  )
}

function SubjectIcon({ subject }) {
  const paths = {
    Biology:
      'M12 4c-4 0-7 3.5-7 8 0 3.8 2.2 6.5 7 8 4.8-1.5 7-4.2 7-8 0-4.5-3-8-7-8Zm0 0v16M8 9c1.2 1.4 2.4 2.1 4 2.1 1.7 0 2.9-.7 4-2.1',
    Chemistry:
      'M10 3v6l-5.6 8.8A2 2 0 0 0 6.1 21h11.8a2 2 0 0 0 1.7-3.2L14 9V3M8.5 13h7',
    Physics:
      'M12 3v4M12 17v4M4 12H0m24 0h-4M5.6 5.6 2.8 2.8m18.4 18.4-2.8-2.8M18.4 5.6l2.8-2.8M5.6 18.4l-2.8 2.8M12 8a4 4 0 1 1 0 8 4 4 0 0 1 0-8Z',
    English:
      'M5 5.5A2.5 2.5 0 0 1 7.5 3H19v16H7.5A2.5 2.5 0 0 0 5 21.5v-16ZM9 7h6M9 11h6M9 15h4',
    'Past Papers':
      'M9 12h6m-6 4h6m2 5H7a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5.586a1 1 0 0 1 .707.293l5.414 5.414a1 1 0 0 1 .293.707V19a2 2 0 0 1-2 2Z',
    'Full Length Papers':
      'M9 5H7a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-2M9 5a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2m-6 9 2 2 4-4',
    FLPs:
      'M9 5H7a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-2M9 5a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2m-6 9 2 2 4-4',
    'Logical Reasoning':
      'M12 2a10 10 0 1 0 10 10A10 10 0 0 0 12 2zm1 14h-2v-2h2zm0-4h-2V7h2z',
  }
  const defaultPath = 'M9 5H7a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-2M9 5a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2m-6 9 2 2 4-4'
  return (
    <svg
      viewBox="0 0 24 24"
      width="24"
      height="24"
      fill="none"
      aria-hidden="true"
    >
      <path
        d={paths[subject] || defaultPath}
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

function LoadingCard({ label = 'Loading...' }) {
  return (
    <div className="ace-card ace-loading-card">
      <div className="workspace-card-body" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '48px 24px' }}>
        <div className="loading-spinner"></div>
      </div>
    </div>
  )
}

function EmptyState({ title, text, action }) {
  return (
    <div className="empty-state">
      <div className="empty-orb" />
      <h3>{title}</h3>
      <p>{text}</p>
      {action}
    </div>
  )
}

function AutoSizeTextarea({
  value,
  onChange,
  className = '',
  minRows = 3,
  ...props
}) {
  const ref = useRef(null)

  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    el.style.height = 'auto'
    el.style.height = `${el.scrollHeight}px`
  }, [value])

  return (
    <textarea
      ref={ref}
      className={`${className} mcq-autosize-textarea`.trim()}
      value={value}
      onChange={onChange}
      rows={minRows}
      spellCheck={false}
      autoComplete="off"
      autoCorrect="off"
      autoCapitalize="off"
      {...props}
    />
  )
}

function Modal({ title, children, onClose }) {
  return (
    <div
      className="mcq-modal-backdrop"
      role="presentation"
      onMouseDown={onClose}
    >
      <section
        className="mcq-modal workspace-card"
        role="dialog"
        aria-modal="true"
        aria-label={title}
        onMouseDown={(event) => event.stopPropagation()}
      >
        <div className="workspace-card-head">
          <div>
            <div className="label-xs">MCQ Bank</div>
            <h3 className="workspace-card-title">{title}</h3>
          </div>
          <button
            className="btn btn-ghost btn-sm"
            type="button"
            onClick={onClose}
          >
            Close
          </button>
        </div>
        <div className="workspace-card-body">{children}</div>
      </section>
    </div>
  )
}

function CourseSelection() {
  const { user, updateUser } = useAuth()
  const { searchQuery, setSearchPlaceholder } = useSearch()
  const [subjects, setSubjects] = useState([])
  const [overallBankMcqs, setOverallBankMcqs] = useState(0)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    setSearchPlaceholder('Search subjects, FLPs, past papers...')
  }, [setSearchPlaceholder])

  useEffect(() => {
    let alive = true
    const loadSummary = () => {
      API.get('/mcqs/subjects/summary')
        .then((res) => {
          if (!alive) return
          const list = res.data?.subjects || []
          setSubjects(list)
          const sumList = list.reduce((sum, s) => sum + (Number(s.totalMcqs) || 0), 0)
          setOverallBankMcqs(Math.max(sumList, Number(res.data?.totalMcqs) || 0))
        })
        .catch((error) => {
          if (alive) toast.error(getUserFriendlyErrorMessage(error, 'We could not load the subjects right now.'))
        })
        .finally(() => alive && setLoading(false))
    }
    loadSummary()
    window.addEventListener('focus', loadSummary)
    return () => {
      alive = false
      window.removeEventListener('focus', loadSummary)
    }
  }, [])

  const teacherSubjects = getAssignedSubjectNames(user)
  const visibleBaseSubjects =
    user?.role === 'teacher' && teacherSubjects.length
      ? SUBJECTS.filter((subject) => teacherSubjects.includes(subject.name) || subject.id === 'past-papers' || subject.id === 'flps')
      : SUBJECTS

  const merged = visibleBaseSubjects.map((subject) => {
    const fromApi = subjects.find(
      (item) => item.id === subject.id || (subject.id === 'flps' && (item.id === 'flps' || item.subject === 'FLPs' || item.subject === 'Full Length Papers'))
    ) || {}
    return {
      ...subject,
      ...fromApi,
    }
  })

  const normalizedQuery = searchQuery.trim().toLowerCase()
  const filteredSubjects = normalizedQuery
    ? merged.filter(
        (subject) =>
          subject.name.toLowerCase().includes(normalizedQuery) ||
          String(subject.shortName || '').toLowerCase().includes(normalizedQuery) ||
          String(subject.description || '').toLowerCase().includes(normalizedQuery),
      )
    : merged

  return (
    <div className="ace-study-page animate-fade-up">
      <Helmet>
        <title>MDCAT Subjects &amp; MCQs Practice | ACE MDCAT</title>
        <meta name="description" content="Select a subject to practice MDCAT MCQs. Biology, Chemistry, Physics, and English chapter-wise tests." />
        <link rel="canonical" href="https://acemdcat.com/mcqs" />
        <meta property="og:title" content="MDCAT Subjects &amp; MCQs Practice | ACE MDCAT" />
        <meta property="og:description" content="Select a subject to practice MDCAT MCQs. Biology, Chemistry, Physics, and English chapter-wise tests." />
      </Helmet>
      <section className="ace-card ace-study-banner">
        <div className="ace-study-banner-copy">
          <div className="ace-study-kicker">MDCAT MCQ Bank</div>
          <h2 className="ace-study-title">MCQ Practice Path</h2>
          <p className="ace-study-sub">
            Choose a subject, open its chapters, solve MCQs, and review your result.
            {overallBankMcqs > 0 ? ` · ${overallBankMcqs.toLocaleString()} total MCQs available across subjects, FLPs & past papers.` : ''}
          </p>
          <div className="ace-study-flow" aria-label="MCQ practice path">
            <span>1. Subjects</span>
            <span>2. Chapters</span>
            <span>3. Topic / Mode</span>
            <span>4. Exam Arena</span>
            <span>5. Review</span>
          </div>
        </div>
        {overallBankMcqs > 0 ? (
          <div className="ace-study-actions">
            <div className="ace-card ace-stat-card ace-stat-card--emerald" style={{ minWidth: '170px', padding: '14px 18px' }}>
              <span>Total Overall MCQs</span>
              <strong>{overallBankMcqs.toLocaleString()}</strong>
              <small>Live bank across all modules</small>
            </div>
          </div>
        ) : null}
      </section>

      {loading ? <LoadingCard label="Loading subject bank..." /> : null}
      <div className="ace-subject-grid">
        {filteredSubjects.map((subject) => (
          <Link
            key={subject.id}
            className="ace-card ace-card--interactive ace-subject-card"
            to={`/mcqs/${subject.id}`}
            style={{ '--subj-accent': subject.accent }}
            onPointerEnter={() => API.get(`/mcqs/${subject.id}/chapters`).catch(() => null)}
            onFocus={() => API.get(`/mcqs/${subject.id}/chapters`).catch(() => null)}
            onTouchStart={() => API.get(`/mcqs/${subject.id}/chapters`).catch(() => null)}
          >
            <div className="ace-subject-card-top">
              <span className="ace-subject-icon">
                <SubjectIcon subject={subject.name} />
              </span>
              <div style={{ minWidth: 0, flex: 1 }}>
                <div className="ace-subject-tag">
                  {subject.shortName ? `${subject.shortName} • Full Test` : subject.name}
                </div>
                <h3 className="ace-subject-name">
                  {subject.name}
                </h3>
              </div>
            </div>
            <div className="ace-subject-stats">
              <div>
                <span>{subject.id === 'past-papers' || subject.id === 'flps' ? 'Total Papers' : 'Total Chapters'}</span>
                <strong>{subject.totalChapters || 0}</strong>
              </div>
              <div>
                <span>Total MCQs</span>
                <strong>{subject.totalMcqs || 0}</strong>
              </div>
            </div>
            <span className="ace-btn ace-btn--emerald ace-btn--sm">
              {subject.id === 'past-papers' ? 'Open Papers →' : subject.id === 'flps' ? 'Open FLPs →' : 'Open Chapters →'}
            </span>
          </Link>
        ))}
      </div>
    </div>
  )
}

function ChapterForm({ initial, onSubmit, isPastPapers = false, isFlp = false }) {
  const [name, setName] = useState(initial?.name || '')
  const [description, setDescription] = useState(initial?.description || '')
  const [saving, setSaving] = useState(false)

  const handleSubmit = async (event) => {
    event.preventDefault()
    const trimmedName = name.trim()
    if (!trimmedName || saving) return
    setSaving(true)
    try {
      await onSubmit({ name: trimmedName, description: description.trim() })
    } catch {
      setSaving(false)
    }
  }

  const fieldLabel = isFlp ? 'Full Length Paper Name' : isPastPapers ? 'Past Paper Name' : 'Chapter Name'
  const fieldPlaceholder = isFlp
    ? 'e.g. MDCAT FLP 1 - PMDC Pattern 2026'
    : isPastPapers
      ? 'e.g. MDCAT 2023, UHS 2022'
      : 'Topic 1 - Cell Structure & Membrane'
  const descPlaceholder = isFlp
    ? 'Official 180 MCQs full-length MDCAT paper covering all 5 subjects.'
    : isPastPapers
      ? 'Official MDCAT past paper with explanations.'
      : 'Short chapter description for students.'
  const buttonLabel = saving
    ? isFlp ? 'Saving FLP Paper...' : isPastPapers ? 'Saving Past Paper...' : 'Saving Chapter...'
    : initial?.id
      ? isFlp ? 'Update FLP Paper' : isPastPapers ? 'Update Past Paper' : 'Update Chapter'
      : isFlp ? 'Save FLP Paper' : isPastPapers ? 'Save Past Paper' : 'Save Chapter'

  return (
    <form className="form-shell" onSubmit={handleSubmit}>
      <div className="floating-field">
        <label htmlFor="chapter-name">{fieldLabel}</label>
        <input
          id="chapter-name"
          value={name}
          onChange={(event) => setName(event.target.value)}
          placeholder={fieldPlaceholder}
          disabled={saving}
          required
        />
      </div>
      <div className="floating-field">
        <label htmlFor="chapter-description">Description</label>
        <textarea
          id="chapter-description"
          rows="4"
          value={description}
          onChange={(event) => setDescription(event.target.value)}
          placeholder={descPlaceholder}
          disabled={saving}
        />
      </div>
      <button className="btn btn-primary" type="submit" disabled={saving || !name.trim()}>
        {buttonLabel}
      </button>
    </form>
  )
}

function TopicForm({ initial, onSubmit }) {
  const [name, setName] = useState(initial?.name || '')
  const [description, setDescription] = useState(initial?.description || '')
  const [saving, setSaving] = useState(false)

  const handleSubmit = async (event) => {
    event.preventDefault()
    const trimmedName = name.trim()
    if (!trimmedName || saving) return
    setSaving(true)
    try {
      await onSubmit({ name: trimmedName, description: description.trim() })
    } catch {
      setSaving(false)
    }
  }

  return (
    <form className="form-shell" onSubmit={handleSubmit}>
      <div className="floating-field">
        <label htmlFor="topic-name">Topic Name</label>
        <input
          id="topic-name"
          value={name}
          onChange={(event) => setName(event.target.value)}
          placeholder="Membrane Transport"
          disabled={saving}
          required
        />
      </div>
      <div className="floating-field">
        <label htmlFor="topic-description">Description</label>
        <textarea
          id="topic-description"
          rows="4"
          value={description}
          onChange={(event) => setDescription(event.target.value)}
          placeholder="Optional topic description for teacher organization."
          disabled={saving}
        />
      </div>
      <button className="btn btn-primary" type="submit" disabled={saving || !name.trim()}>
        {saving ? 'Saving Topic...' : initial?.id ? 'Update Topic' : 'Save Topic'}
      </button>
    </form>
  )
}

function FlpSubjectSelectModal({ chapter, onClose, onStartTest }) {
  const allAvailableSubjects = useMemo(() => {
    if (chapter?.subjectCounts && Object.keys(chapter.subjectCounts).length > 0) {
      const active = FLP_SUBJECTS.filter((s) => (chapter.subjectCounts[s] || 0) > 0 || Object.keys(chapter.subjectCounts).includes(s))
      return active.length > 0 ? active : FLP_SUBJECTS
    }
    return FLP_SUBJECTS
  }, [chapter])

  const [selectedSubjects, setSelectedSubjects] = useState(() => allAvailableSubjects)

  const isAllSelected = selectedSubjects.length === allAvailableSubjects.length

  const handleToggleAll = () => {
    if (isAllSelected) {
      setSelectedSubjects([])
    } else {
      setSelectedSubjects([...allAvailableSubjects])
    }
  }

  const handleToggleSubject = (subject) => {
    if (selectedSubjects.includes(subject)) {
      setSelectedSubjects(selectedSubjects.filter((s) => s !== subject))
    } else {
      setSelectedSubjects([...selectedSubjects, subject])
    }
  }

  const totalSelectedMcqs = useMemo(() => {
    if (!chapter?.subjectCounts) {
      return Math.round((chapter?.mcqCount || 180) * (selectedSubjects.length / (allAvailableSubjects.length || 5)))
    }
    return selectedSubjects.reduce((sum, subj) => sum + (chapter.subjectCounts[subj] || 0), 0)
  }, [chapter, selectedSubjects, allAvailableSubjects])

  const estimatedMinutes = Math.round(totalSelectedMcqs * 1.15) || 30

  const handleStart = () => {
    if (selectedSubjects.length === 0) {
      toast.error('Please select at least one subject to solve.')
      return
    }
    onStartTest(selectedSubjects, isAllSelected)
  }

  return (
    <div className="ace-modal-overlay" onClick={onClose}>
      <div className="ace-modal-card" role="dialog" aria-modal="true" aria-label={chapter?.name || 'MDCAT FLP'} onClick={(e) => e.stopPropagation()}>
        <div className="ace-modal-head">
          <div>
            <div className="ace-study-kicker">FULL LENGTH PAPER (FLP)</div>
            <h2 className="ace-study-title" style={{ fontSize: '1.35rem', marginTop: '4px' }}>{chapter?.name || 'MDCAT FLP'}</h2>
            <p className="ace-study-sub" style={{ marginTop: '4px' }}>
              Choose which subjects you want to solve, or attempt the whole test.
            </p>
          </div>
          <button className="ace-modal-close" type="button" onClick={onClose} aria-label="Close">
            &times;
          </button>
        </div>

        <button
          type="button"
          className={`ace-flp-whole-btn ${isAllSelected ? 'is-active' : ''}`}
          onClick={handleToggleAll}
        >
          <span>Solve Whole Test (All 5 Subjects)</span>
          <span className="ace-badge ace-badge--emerald">
            {chapter?.mcqCount || 180} MCQs
          </span>
        </button>

        <div className="ace-flp-modal-grid">
          {allAvailableSubjects.map((subj) => {
            const isSelected = selectedSubjects.includes(subj)
            const count = chapter?.subjectCounts?.[subj] ?? '-'
            return (
              <div
                key={subj}
                className={`ace-flp-modal-row ${isSelected ? 'is-selected' : ''}`}
                onClick={() => handleToggleSubject(subj)}
              >
                <div className="ace-flp-modal-row-left">
                  <input
                    type="checkbox"
                    checked={isSelected}
                    onChange={() => handleToggleSubject(subj)}
                    onClick={(e) => e.stopPropagation()}
                  />
                  <span>{subj}</span>
                </div>
                <span className="ace-badge ace-badge--neutral">
                  {count} {typeof count === 'number' ? 'MCQs' : ''}
                </span>
              </div>
            )
          })}
        </div>

        <div className="ace-flp-modal-summary">
          <div>
            Selected: <strong>{selectedSubjects.length} subjects</strong> ({totalSelectedMcqs} MCQs)
          </div>
          <div>
            Estimated Duration: <strong>~{estimatedMinutes} mins</strong>
          </div>
        </div>

        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', flexWrap: 'wrap' }}>
          <button className="ace-btn ace-btn--ghost" type="button" onClick={onClose}>
            Cancel
          </button>
          <button
            className="ace-btn ace-btn--emerald ace-btn--pill"
            type="button"
            disabled={selectedSubjects.length === 0}
            onClick={handleStart}
          >
            Start Test ({totalSelectedMcqs} MCQs) &rarr;
          </button>
        </div>
      </div>
    </div>
  )
}

const CHAPTER_CACHE = new Map()

const formatChapterTitleDisplay = (rawName) => {
  let text = String(rawName || '').trim()
  if (!text) return ''
  // Strip stray enclosing double/single quotes
  text = text.replace(/^["'“”]+|["'“”]+$/g, '').trim()
  // Fix known display typos without altering URL slugs or DB IDs
  text = text
    .replace(/\bInheritence\b/gi, 'Inheritance')
    .replace(/\bMorpholgy\b/gi, 'Morphology')
    .replace(/\bRun\s+on\s+Sentenses\b/gi, 'Run-on Sentences')
    .replace(/\bPreposistion(s)?\b/gi, 'Preposition$1')
    .replace(/([A-Za-z])\s*\/\s*([A-Za-z])/g, '$1 / $2')
    .replace(/\s+/g, ' ')
    .trim()
  // Convert pure ALL-CAPS chapter titles to clean Title Case
  const letters = text.replace(/[^A-Za-z]/g, '')
  if (letters.length > 4 && letters === letters.toUpperCase()) {
    const smallWords = new Set(['and', 'or', 'of', 'the', 'in', 'on', 'to', 'for', 'with'])
    text = text
      .toLowerCase()
      .split(/(\s+|\/)/)
      .map((part, idx) => {
        if (!part.trim() || part === '/') return part
        if (idx > 0 && smallWords.has(part)) return part
        return part.charAt(0).toUpperCase() + part.slice(1)
      })
      .join('')
  }
  return text
}

function ChapterList() {
  const { subject } = useParams()
  const navigate = useNavigate()
  const { user, isTeacher } = useAuth()
  const meta = subjectById(subject)
  const isPastPapers = subject === 'past-papers'
  const isFlp = subject === 'flps' || subject === 'flp'
  const initialCache = CHAPTER_CACHE.get(subject)
  const [chapters, setChapters] = useState(initialCache || [])
  const [loading, setLoading] = useState(!initialCache)
  const [modal, setModal] = useState(null)
  const [flpModalChapter, setFlpModalChapter] = useState(null)
  const [descModalChapter, setDescModalChapter] = useState(null)

  useEffect(() => {
    if (meta?.name) {
      document.title = `${meta.name} MDCAT MCQs & Past Papers | AceMDCAT`
    }
  }, [meta?.name])

  const buildChapterMcqPath = (chapter) => {
    const params = new URLSearchParams()
    if (chapter.topicId) params.set('topicId', chapter.topicId)
    const query = params.toString()
    return `/mcqs/${subject}/${chapter.id}${query ? `?${query}` : ''}`
  }

  const prefetchChapter = (chapter) => {
    if (chapter.isLocked && !isTeacher) return
    const path = buildChapterMcqPath(chapter)
    const [basePath, query = ''] = path.split('?')
    const suffix = query ? `?${query}` : ''
    // Teachers/admins warm the complete management payload. Students warm the
    // safe question payload plus their own returning-attempt lookup.
    API.get(path).catch(() => null)
    if (user && !isTeacher) {
      API.get(`${basePath}/latest-attempt${suffix}`).catch(() => null)
    }
  }

  const load = async (forceRefresh = false) => {
    const hasCache = CHAPTER_CACHE.has(subject)
    if (!hasCache || forceRefresh) {
      setLoading(true)
    }
    try {
      const res = await API.get(`/mcqs/${subject}/chapters`, {
        skipQueryCache: Boolean(forceRefresh),
      })
      const loadedChapters = res.data.chapters || []
      CHAPTER_CACHE.set(subject, loadedChapters)
      setChapters(loadedChapters)
      const firstAvailable = loadedChapters.find(
        (chapter) => isTeacher || !chapter.isLocked,
      )
      if (firstAvailable) {
        window.setTimeout(() => prefetchChapter(firstAvailable), 100)
      }
    } catch (error) {
      toast.error(getUserFriendlyErrorMessage(error, isPastPapers ? 'We could not load the past papers right now.' : 'We could not load the chapters right now.'))
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    const cached = CHAPTER_CACHE.get(subject)
    if (cached) {
      setChapters(cached)
      setLoading(false)
    } else {
      setChapters([])
      setLoading(true)
    }
    load()
  }, [subject]) // eslint-disable-line react-hooks/exhaustive-deps

  if (!meta)
    return (
      <EmptyState
        title="Subject not found"
        text="Choose Biology, Chemistry, Physics, English, or Past Papers."
        action={
          <Link className="btn btn-primary" to="/mcqs">
            Back to Subjects
          </Link>
        }
      />
    )

  const saveChapter = async (payload) => {
    try {
      if (modal?.chapter) {
        await API.put(`/mcqs/${subject}/chapters/${modal.chapter.id}`, payload)
        toast.success(isPastPapers ? 'Past paper updated' : 'Chapter updated')
      } else {
        await API.post(`/mcqs/${subject}/chapters`, payload)
        toast.success(isPastPapers ? 'Past paper added' : 'Chapter added')
      }
      setModal(null)
      await load(true)
    } catch (error) {
      toast.error(getUserFriendlyErrorMessage(error, isPastPapers ? 'We could not save the past paper right now.' : 'We could not save the chapter right now.'))
      throw error
    }
  }

  const deleteChapter = async (chapter) => {
    if (
      !window.confirm(
        `Delete "${chapter.name}"?\n\nThis will permanently delete the whole ${isPastPapers ? 'past paper' : 'chapter'}, all topics inside it, all MCQs inside it, and related test records. This action cannot be undone.`,
      )
    )
      return
    try {
      const res = await API.delete(`/mcqs/${subject}/chapters/${chapter.id}`)
      const deletedMcqs = Number(res?.data?.deletedMcqs || 0)
      toast.success(
        deletedMcqs > 0
          ? `${isPastPapers ? 'Past paper' : 'Chapter'} deleted with ${deletedMcqs} MCQ${deletedMcqs === 1 ? '' : 's'}`
          : `${isPastPapers ? 'Past paper' : 'Chapter'} deleted`,
      )
      await load(true)
    } catch (error) {
      toast.error(getUserFriendlyErrorMessage(error, isPastPapers ? 'We could not delete the past paper right now.' : 'We could not delete the chapter right now.'))
    }
  }

  return (
    <div className="ace-study-page animate-fade-up">
      <Helmet>
        <title>{meta.name} MDCAT MCQs & Past Papers | ACE MDCAT</title>
        <meta name="description" content={`Practice chapter-wise ${meta.name} MCQs for MDCAT. Free online tests, past papers, and detailed explanations.`} />
        <link rel="canonical" href={`https://www.acemdcat.com/mcqs/${subject}`} />
        <meta property="og:title" content={`${meta.name} MDCAT MCQs & Past Papers | AceMDCAT`} />
        <meta property="og:description" content={`Practice chapter-wise ${meta.name} MCQs for MDCAT. Free online tests, past papers, and detailed explanations.`} />
        <script type="application/ld+json">
          {JSON.stringify({
            '@context': 'https://schema.org',
            '@type': 'Course',
            name: `${meta.name} MDCAT Preparation`,
            description: `Comprehensive chapter-wise MCQs and past papers for MDCAT ${meta.name}.`,
            provider: {
              '@type': 'Organization',
              name: 'AceMDCAT',
              sameAs: 'https://www.acemdcat.com',
            },
          })}
        </script>
        <script type="application/ld+json">
          {JSON.stringify({
            '@context': 'https://schema.org',
            '@type': 'BreadcrumbList',
            itemListElement: [
              { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://www.acemdcat.com/' },
              { '@type': 'ListItem', position: 2, name: `${meta.name} MCQs`, item: `https://www.acemdcat.com/mcqs/${subject}` },
            ],
          })}
        </script>
      </Helmet>
      <section className="ace-card ace-study-banner">
        <div className="ace-study-banner-copy">
          <div className="ace-study-kicker" style={{ color: meta.accent }}>
            {isPastPapers ? (
              <>
                <Link to="/mcqs" style={{ color: 'inherit', textDecoration: 'underline', textUnderlineOffset: '3px' }}>MDCAT</Link>
                {' > '}
                <Link to="/mcqs/past-papers" style={{ color: 'inherit', textDecoration: 'none' }}>Past Papers</Link>
              </>
            ) : isFlp ? (
              <>
                <Link to="/mcqs" style={{ color: 'inherit', textDecoration: 'underline', textUnderlineOffset: '3px' }}>MDCAT</Link>
                {' > '}
                <Link to="/mcqs/flps" style={{ color: 'inherit', textDecoration: 'none' }}>Full Length Papers</Link>
              </>
            ) : (
              <>
                <Link to="/mcqs" style={{ color: 'inherit', textDecoration: 'underline', textUnderlineOffset: '3px' }}>Subject</Link>
                {' > '}
                <Link to={`/mcqs/${subject}`} style={{ color: 'inherit', textDecoration: 'none' }}>Chapters</Link>
              </>
            )}
          </div>
          <h2 className="ace-study-title">
            {isPastPapers ? 'MDCAT Past Papers' : isFlp ? 'Full Length Papers (FLPs)' : `${meta.name} Chapters`}
          </h2>
          <p className="ace-study-sub">
            {isPastPapers
              ? (isTeacher
                  ? 'Open a past paper to practice or manage MCQs. Teachers can upload past paper tests via CSV or add questions manually.'
                  : 'Open a past paper below to practice MCQs and test yourself under exam conditions.')
              : isFlp
                ? (isTeacher
                    ? 'Open a Full Length Paper to manage MCQs or review subject distributions.'
                    : 'Open a Full Length Paper below to practice all 5 subjects or customize your subject selection.')
                : (isTeacher
                    ? 'Open a chapter to view MCQs. Teachers can add, rename, or delete chapters with confirmation before removal.'
                    : 'Select a chapter below to practice MCQs or take a timed chapter test.')}
          </p>
        </div>
        <div className="ace-study-actions">
          <Link className="ace-btn ace-btn--glass" to="/mcqs">
            ← Back to Subjects
          </Link>
          {isTeacher ? (
            <button
              className="ace-btn ace-btn--emerald"
              type="button"
              onClick={() => setModal({ type: 'chapter' })}
            >
              {isPastPapers ? '+ Add Past Paper' : '+ Add Chapter'}
            </button>
          ) : null}
        </div>
      </section>

      {loading && chapters.length === 0 ? (
        <div key={`loading-${subject}`} className="ace-chapter-grid">
          {[1, 2, 3, 4, 5, 6].map((idx) => (
            <div key={idx} className="ace-card ace-chapter-card">
              <div className="ace-skeleton" style={{ width: '34%', height: '12px' }} />
              <div className="ace-skeleton" style={{ width: '70%', height: '22px' }} />
              <div className="ace-skeleton" style={{ width: '90%', height: '14px' }} />
            </div>
          ))}
        </div>
      ) : (
        <div key={subject} className="ace-chapter-grid">
          {chapters.map((chapter) => {
            const cardKey = `${chapter.id}-${chapter.topicId || 'chapter'}-${chapter.testPart || 'base'}`
            const rawDesc = (chapter.description || (isPastPapers ? 'Official MDCAT past paper MCQ practice bank.' : 'Chapter based MCQ practice bank.')).replace(/\bFul\s+Length\b/gi, 'Full Length')
            const hasLongDesc = rawDesc.length > 90
            return (
            <article
              key={cardKey}
              className={`ace-card ace-card--interactive ace-chapter-card ${chapter.isLocked ? 'ace-chapter-card--locked' : ''}`}
              onPointerEnter={() => prefetchChapter(chapter)}
              onFocus={() => prefetchChapter(chapter)}
              onTouchStart={() => prefetchChapter(chapter)}
            >
              <div className="ace-chapter-head">
                <div style={{ minWidth: 0 }}>
                  <div className="ace-study-kicker" style={{ color: meta.accent }}>
                    {meta.name}
                  </div>
                  <h3 className="ace-chapter-title" title={formatChapterTitleDisplay(chapter.name)}>{formatChapterTitleDisplay(chapter.name)}</h3>
                </div>
                <span className="ace-badge ace-badge--emerald">
                  {chapter.mcqCount || 0} MCQs
                </span>
              </div>
              {hasLongDesc ? (
                <div>
                  <button
                    type="button"
                    onClick={() => setDescModalChapter({ chapter, rawDesc })}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '8px',
                      width: 'fit-content',
                      padding: '6px 12px',
                      borderRadius: '8px',
                      border: '1px solid rgba(0, 75, 58, 0.2)',
                      background: 'rgba(0, 75, 58, 0.06)',
                      color: '#004B3A',
                      fontSize: '0.82rem',
                      fontWeight: 700,
                      cursor: 'pointer',
                    }}
                  >
                    <span>See Description</span>
                  </button>
                </div>
              ) : (
                <p className="ace-chapter-desc">
                  {rawDesc}
                </p>
              )}
              {isFlp && chapter.subjectCounts && (
                <div className="ace-flp-chips">
                  {FLP_SUBJECTS.map((subj) => {
                    const count = chapter.subjectCounts[subj] || 0
                    return (
                      <div
                        key={subj}
                        className={`ace-flp-chip ${subj === 'Logical Reasoning' ? 'ace-flp-chip--wide' : ''}`}
                      >
                        <span>{subj}</span>
                        <strong>{count}</strong>
                      </div>
                    )
                  })}
                </div>
              )}
              <div className="ace-chapter-actions">
                {chapter.isLocked && !isTeacher ? (
                  <Link className="ace-btn ace-btn--gold ace-btn--sm" to="/payments">
                    Subscribe to Unlock
                  </Link>
                ) : isFlp && !isTeacher ? (
                  <button
                    className="ace-btn ace-btn--emerald ace-btn--sm"
                    type="button"
                    onClick={() => setFlpModalChapter(chapter)}
                  >
                    Solve Test →
                  </button>
                ) : (
                  <Link
                    className="ace-btn ace-btn--emerald ace-btn--sm"
                    to={buildChapterMcqPath(chapter)}
                  >
                    {isTeacher ? 'Manage MCQs' : 'Open MCQs →'}
                  </Link>
                )}
                {isTeacher ? (
                  <button
                    className="ace-btn ace-btn--ghost ace-btn--sm"
                    type="button"
                    onClick={() => setModal({ type: 'chapter', chapter })}
                  >
                    Edit
                  </button>
                ) : null}
                {isTeacher ? (
                  <button
                    className="ace-btn ace-btn--ghost ace-btn--sm"
                    type="button"
                    onClick={() => deleteChapter(chapter)}
                  >
                    Delete
                  </button>
                ) : null}
              </div>
            </article>
            )
          })}
        </div>
      )}

      {!loading && chapters.length === 0 ? (
        <EmptyState
          title={isFlp ? 'No FLP papers added yet' : isPastPapers ? 'No past papers added yet' : 'No chapters added yet'}
          text={
            isFlp
              ? 'Teachers will add FLP papers and upload subject-wise MCQs before students can practice.'
              : isPastPapers
                ? 'Teachers will upload or add MDCAT past papers before students can practice.'
                : `Teachers will add real ${meta.name} chapters before students can practice.`
          }
          action={
            isTeacher ? (
              <button
                className="btn btn-primary"
                type="button"
                onClick={() => setModal({ type: 'chapter' })}
              >
                {isFlp ? 'Add First FLP Paper' : isPastPapers ? 'Add First Past Paper' : 'Add First Chapter'}
              </button>
            ) : (
              <Link className="btn btn-secondary" to="/mcqs">
                Back to Subjects
              </Link>
            )
          }
        />
      ) : null}
      {descModalChapter ? (
        <div className="ace-modal-overlay" onClick={() => setDescModalChapter(null)}>
          <div className="ace-modal-card" role="dialog" aria-modal="true" aria-label={formatChapterTitleDisplay(descModalChapter.chapter.name)} onClick={(e) => e.stopPropagation()}>
            <div className="ace-modal-head">
              <div style={{ minWidth: 0 }}>
                <div className="ace-study-kicker">{meta.name} · {descModalChapter.chapter.mcqCount || 0} MCQs</div>
                <h2 className="ace-study-title" style={{ fontSize: '1.2rem', marginTop: '4px', lineHeight: 1.3 }}>
                  {formatChapterTitleDisplay(descModalChapter.chapter.name)}
                </h2>
              </div>
              <button className="ace-modal-close" type="button" onClick={() => setDescModalChapter(null)} aria-label="Close">
                &times;
              </button>
            </div>
            <div
              style={{
                padding: '14px 16px',
                borderRadius: '12px',
                background: 'var(--ace-bg-elevated, #f8fafc)',
                border: '1px solid rgba(0, 75, 58, 0.14)',
                color: 'var(--ace-text-secondary, #334155)',
                fontSize: '0.94rem',
                lineHeight: 1.65,
                maxHeight: '50vh',
                overflowY: 'auto',
                whiteSpace: 'pre-line',
              }}
            >
              {descModalChapter.rawDesc}
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', flexWrap: 'wrap' }}>
              <button className="ace-btn ace-btn--ghost" type="button" onClick={() => setDescModalChapter(null)}>
                Close
              </button>
              <Link
                className="ace-btn ace-btn--emerald"
                to={buildChapterMcqPath(descModalChapter.chapter)}
                onClick={() => setDescModalChapter(null)}
              >
                Open MCQs &rarr;
              </Link>
            </div>
          </div>
        </div>
      ) : null}

      {modal ? (
        <Modal
          title={
            modal.chapter
              ? (isFlp ? 'Edit FLP Paper' : isPastPapers ? 'Edit Past Paper' : 'Edit Chapter')
              : (isFlp ? 'Add FLP Paper' : isPastPapers ? 'Add Past Paper' : 'Add Chapter')
          }
          onClose={() => setModal(null)}
        >
          <ChapterForm
            isPastPapers={isPastPapers}
            isFlp={isFlp}
            key={modal.chapter?.id || 'new'}
            initial={modal.chapter}
            onSubmit={saveChapter}
          />
        </Modal>
      ) : null}
      {flpModalChapter && (
        <FlpSubjectSelectModal
          chapter={flpModalChapter}
          onClose={() => setFlpModalChapter(null)}
          onStartTest={(selectedSubjects, isWholeTest) => {
            const params = new URLSearchParams()
            if (!isWholeTest && selectedSubjects.length > 0) {
              params.set('subjects', selectedSubjects.join(','))
            }
            const q = params.toString() ? `?${params.toString()}` : ''
            navigate(`/mcqs/${subject}/${flpModalChapter.id}/attempt${q}`, {
              state: { retake: true },
            })
            setFlpModalChapter(null)
          }}
        />
      )}
    </div>
  )
}

function normalizeForSearch(str) {
  if (!str) return ''
  return String(str)
    .toLowerCase()
    .replace(/[×*·]/g, 'x')
    .replace(/[⁻−–—]/g, '-')
    .replace(/⁰/g, '0')
    .replace(/¹/g, '1')
    .replace(/²/g, '2')
    .replace(/³/g, '3')
    .replace(/⁴/g, '4')
    .replace(/⁵/g, '5')
    .replace(/⁶/g, '6')
    .replace(/⁷/g, '7')
    .replace(/⁸/g, '8')
    .replace(/⁹/g, '9')
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/\$\$?/g, '')
    .replace(/\\text\{([^}]*)\}/g, '$1')
    .replace(/\\(?:times|cdot)/g, 'x')
    .replace(/\\(?:frac|dfrac)\{([^}]*)\}\{([^}]*)\}/g, '$1/$2')
    .replace(/\\[a-zA-Z]+/g, '')
    .replace(/[^a-z0-9\-\/\.\^]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

function mcqToForm(mcq) {
  if (!mcq) return { ...emptyMcqForm }
  if (Array.isArray(mcq.options) && mcq.options.length > 0) {
    const byLetter = ['A', 'B', 'C', 'D'].map((letter, index) => ({
      letter,
      text: mcq.options?.[index]?.text || '',
    }))
    return {
      question: mcq.question || '',
      questionImages: mcqQuestionImages(mcq),
      optionA: byLetter[0].text,
      optionAImages: getOptionImages(mcq, 'A', 0),
      optionB: byLetter[1].text,
      optionBImages: getOptionImages(mcq, 'B', 1),
      optionC: byLetter[2].text,
      optionCImages: getOptionImages(mcq, 'C', 2),
      optionD: byLetter[3].text,
      optionDImages: getOptionImages(mcq, 'D', 3),
      correctAnswer: mcq.correctAnswer || 'A',
      explanation: mcq.explanation || '',
      explanationImages: mcqExplanationImages(mcq),
      subject: mcq.subject || 'Biology',
    }
  }

  return {
    question: mcq.question || '',
    questionImages: mcqQuestionImages(mcq),
    optionA: mcq.optionA || '',
    optionAImages: mcqOptionImages(mcq, null, 'A'),
    optionB: mcq.optionB || '',
    optionBImages: mcqOptionImages(mcq, null, 'B'),
    optionC: mcq.optionC || '',
    optionCImages: mcqOptionImages(mcq, null, 'C'),
    optionD: mcq.optionD || '',
    optionDImages: mcqOptionImages(mcq, null, 'D'),
    correctAnswer: mcq.correctAnswer || 'A',
    explanation: mcq.explanation || '',
    explanationImages: mcqExplanationImages(mcq),
    subject: mcq.subject || 'Biology',
  }
}

function McqForm({ initial, onSubmit, isFlp = false }) {
  const [form, setForm] = useState(initial ? mcqToForm(initial) : emptyMcqForm)
  const [showPreview, setShowPreview] = useState(false)
  const [imgOpen, setImgOpen] = useState(false)
  const [explOpen, setExplOpen] = useState(false)

  const setField = (field, value) =>
    setForm((current) => ({ ...current, [field]: value }))

  useEffect(() => {
    setForm(initial ? mcqToForm(initial) : emptyMcqForm)
    setImgOpen(false)
    setExplOpen(false)
  }, [initial])

  return (
    <form
      className="teacher-compact-card teacher-compact-card--form"
      onSubmit={(event) => {
        event.preventDefault()
        onSubmit(form)
      }}
    >
      <div className="teacher-compact-header">
        <div className="teacher-compact-left" style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
          <span className="teacher-compact-qnum">
            {initial ? 'Edit MCQ' : 'New MCQ'}
          </span>
          {isFlp && (
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
              <label style={{ fontSize: '0.78rem', color: '#c4b5fd', fontWeight: 700 }}>SUBJECT:</label>
              <select
                className="teacher-subject-select"
                value={form.subject || 'Biology'}
                onChange={(e) => setField('subject', e.target.value)}
              >
                {FLP_SUBJECTS.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </div>
          )}
        </div>
        <div className="teacher-compact-right">
          <span className="teacher-compact-key-label">Official Key:</span>
          <div className="teacher-compact-key-selector">
            {letters.map((letter) => (
              <button
                key={letter}
                type="button"
                className={`teacher-compact-key-btn ${form.correctAnswer === letter ? 'teacher-compact-key-btn--active' : ''}`}
                onClick={() => setField('correctAnswer', letter)}
                title={`Mark Option ${letter} as correct key`}
              >
                {letter}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="teacher-compact-statement-box">
        <div className="teacher-compact-field-head">
          <label className="teacher-compact-label" htmlFor="question">
            QUESTION STATEMENT
          </label>
          <button
            type="button"
            className="teacher-compact-preview-toggle"
            onClick={() => setShowPreview(!showPreview)}
          >
            {showPreview ? '✏️ Edit Text' : '👁️ Preview Math/Formula'}
          </button>
        </div>

        {showPreview ? (
          <div className="teacher-compact-preview-box">
            <MCQRenderer text={form.question} images={form.questionImages || []} />
          </div>
        ) : (
          <AutoSizeTextarea
            id="question"
            className="teacher-compact-textarea"
            minRows={3}
            value={form.question}
            onChange={(event) => setField('question', event.target.value)}
            placeholder="Type the MDCAT question statement..."
          />
        )}

        <div className="teacher-compact-toggle-row">
          <button
            type="button"
            className={`teacher-compact-toggle-btn ${imgOpen ? 'teacher-compact-toggle-btn--active' : ''}`}
            onClick={() => setImgOpen(!imgOpen)}
          >
            <span>📷 Question Image {form.questionImages?.length ? `(${form.questionImages.length})` : ''}</span>
            <span className="teacher-compact-toggle-arrow">{imgOpen ? '▲ Hide' : '▼ Upload Image'}</span>
          </button>
        </div>

        {imgOpen && (
          <div className="teacher-compact-img-box">
            <McqImageManager
              id="question-image"
              label="Question image"
              images={form.questionImages || []}
              onChange={(images) => setField('questionImages', images)}
            />
          </div>
        )}
      </div>

      <div className="teacher-compact-options-section">
        <div className="teacher-compact-field-head">
          <span className="teacher-compact-label">
            OPTIONS <span className="teacher-compact-hint">(Click circle or letter to set key)</span>
          </span>
        </div>
        <div className="teacher-compact-options-grid">
          {letters.map((letter) => {
            const isCorrect = form.correctAnswer === letter
            const optVal = form[`option${letter}`] || ''
            return (
              <div
                key={letter}
                className={`teacher-compact-pill ${
                  isCorrect ? 'teacher-compact-pill--correct' : ''
                }`}
                onClick={() => {
                  if (form.correctAnswer !== letter) setField('correctAnswer', letter)
                }}
              >
                <button
                  type="button"
                  className="teacher-compact-letter-btn"
                  onClick={(e) => {
                    e.stopPropagation()
                    setField('correctAnswer', letter)
                  }}
                  title={isCorrect ? 'Correct Key' : `Set ${letter} as correct key`}
                >
                  {letter}
                </button>
                <input
                  id={`option-${letter.toLowerCase()}`}
                  className="teacher-compact-option-input"
                  value={optVal}
                  onChange={(event) => setField(`option${letter}`, event.target.value)}
                  placeholder={`Option ${letter}...`}
                  onClick={(e) => e.stopPropagation()}
                />
                {isCorrect && (
                  <span className="teacher-compact-correct-tag">
                    ✓ Correct Key
                  </span>
                )}
              </div>
            )
          })}
        </div>
      </div>

      <div className="teacher-compact-expl-wrapper">
        <button
          type="button"
          className="teacher-compact-toggle-expl-btn"
          onClick={() => setExplOpen(!explOpen)}
        >
          <span>💡 Step-by-Step Explanation</span>
          <span>{explOpen ? '▲ Hide' : '▼ Edit / Add'}</span>
        </button>

        {explOpen && (
          <div className="teacher-compact-expl-box">
            <AutoSizeTextarea
              id="explanation"
              className="teacher-compact-textarea teacher-compact-expl-textarea"
              minRows={2}
              value={form.explanation}
              onChange={(event) => setField('explanation', event.target.value)}
              placeholder="Explanation students see after submission..."
            />
            <McqImageManager
              id="explanation-image"
              label="Explanation image"
              images={form.explanationImages || []}
              onChange={(images) => setField('explanationImages', images)}
            />
          </div>
        )}
      </div>

      <div className="teacher-compact-actions">
        <button className="btn teacher-compact-save-btn" type="submit">
          💾 Save MCQ
        </button>
      </div>
    </form>
  )
}

function ReviewQueueForm({ initial, onSubmit }) {
  const [form, setForm] = useState(initial ? mcqToForm(initial) : emptyMcqForm)
  const [reason, setReason] = useState(initial?.reason || '')
  const [explOpen, setExplOpen] = useState(Boolean(initial?.explanation || initial?.explanationText))
  const setField = (field, value) =>
    setForm((current) => ({ ...current, [field]: value }))

  useEffect(() => {
    setForm(initial ? mcqToForm(initial) : emptyMcqForm)
    setReason(initial?.reason || '')
    setExplOpen(Boolean(initial?.explanation || initial?.explanationText))
  }, [initial])

  return (
    <form
      className="teacher-compact-card teacher-compact-card--form"
      onSubmit={(event) => {
        event.preventDefault()
        onSubmit({ ...form, reason })
      }}
    >
      <div className="teacher-compact-header">
        <div className="teacher-compact-left">
          <span className="teacher-compact-qnum">Review Rejected Row</span>
        </div>
        <div className="teacher-compact-right">
          <span className="teacher-compact-key-label">Official Key:</span>
          <div className="teacher-compact-key-selector">
            {letters.map((letter) => (
              <button
                key={letter}
                type="button"
                className={`teacher-compact-key-btn ${form.correctAnswer === letter ? 'teacher-compact-key-btn--active' : ''}`}
                onClick={() => setField('correctAnswer', letter)}
                title={`Mark Option ${letter} as correct key`}
              >
                {letter}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="teacher-compact-statement-box">
        <label className="teacher-compact-label" htmlFor="review-reason">Review Note / Issue</label>
        <AutoSizeTextarea
          id="review-reason"
          className="teacher-compact-textarea"
          style={{ borderColor: 'rgba(239, 68, 68, 0.4)', marginBottom: '0.75rem' }}
          minRows={2}
          value={reason}
          onChange={(event) => setReason(event.target.value)}
          placeholder="Why this CSV row needs review..."
        />

        <label className="teacher-compact-label" htmlFor="review-question">Question statement</label>
        <AutoSizeTextarea
          id="review-question"
          className="teacher-compact-textarea"
          minRows={3}
          value={form.question}
          onChange={(event) => setField('question', event.target.value)}
          placeholder="Type question statement..."
        />
      </div>

      <div className="teacher-compact-options-section">
        <div className="teacher-compact-field-head">
          <span className="teacher-compact-label">
            OPTIONS <span className="teacher-compact-hint">(Click letter to set key)</span>
          </span>
        </div>
        <div className="teacher-compact-options-grid">
          {letters.map((letter) => {
            const isCorrect = form.correctAnswer === letter
            return (
              <div
                key={letter}
                className={`teacher-compact-pill ${isCorrect ? 'teacher-compact-pill--correct' : ''}`}
                onClick={() => {
                  if (form.correctAnswer !== letter) setField('correctAnswer', letter)
                }}
              >
                <button
                  type="button"
                  className="teacher-compact-letter-btn"
                  onClick={(e) => {
                    e.stopPropagation()
                    setField('correctAnswer', letter)
                  }}
                  title={isCorrect ? 'Correct Key' : `Set ${letter} as correct key`}
                >
                  {letter}
                </button>
                <input
                  id={`review-option-${letter.toLowerCase()}`}
                  className="teacher-compact-option-input"
                  value={form[`option${letter}`] || ''}
                  onChange={(event) => setField(`option${letter}`, event.target.value)}
                  placeholder={`Option ${letter}...`}
                  onClick={(e) => e.stopPropagation()}
                />
                {isCorrect && (
                  <span className="teacher-compact-correct-tag">
                    ✓ Correct Key
                  </span>
                )}
              </div>
            )
          })}
        </div>
      </div>

      <div className="teacher-compact-expl-wrapper">
        <button
          type="button"
          className="teacher-compact-toggle-expl-btn"
          onClick={() => setExplOpen(!explOpen)}
        >
          <span>💡 Step-by-Step Explanation</span>
          <span>{explOpen ? '▲ Hide' : '▼ Edit / Add'}</span>
        </button>

        {explOpen && (
          <div className="teacher-compact-expl-box">
            <AutoSizeTextarea
              id="review-explanation"
              className="teacher-compact-textarea teacher-compact-expl-textarea"
              minRows={2}
              value={form.explanation}
              onChange={(event) => setField('explanation', event.target.value)}
              placeholder="Explanation..."
            />
          </div>
        )}
      </div>

      <div className="teacher-compact-actions">
        <button className="btn teacher-compact-save-btn" type="submit">
          💾 Save Review Item
        </button>
      </div>
    </form>
  )
}

function TeacherInlineMcqCard({ mcq, index, displayNumberOffset = 0, chapterId, meta, onSaved, onDelete, globalPreview = false }) {
  const [form, setForm] = useState(() => mcqToForm(mcq))
  const [saving, setSaving] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [showPreview, setShowPreview] = useState(false)
  const [imgOpen, setImgOpen] = useState(false)
  const [explOpen, setExplOpen] = useState(false)

  const isPreview = globalPreview || showPreview

  useEffect(() => {
    setForm(mcqToForm(mcq))
    setImgOpen(false)
    setExplOpen(false)
  }, [mcq])

  const setField = (field, value) =>
    setForm((current) => ({ ...current, [field]: value }))

  const handleReset = () => {
    if (window.confirm("Reset this question's changes to the last saved state?")) {
      setForm(mcqToForm(mcq))
      setShowPreview(false)
      setImgOpen(false)
      setExplOpen(false)
    }
  }

  const handleSave = async (event) => {
    if (event?.preventDefault) event.preventDefault()
    setSaving(true)
    try {
      const options = letters.map((letter) => ({
        text: form[`option${letter}`],
        images: form[`option${letter}Images`] || [],
        isCorrect: form.correctAnswer === letter,
      }))
      await API.put(`/mcqs/${mcq._id}`, {
        question: form.question,
        questionText: form.question,
        questionImages: form.questionImages || [],
        options,
        explanation: form.explanation,
        explanationText: form.explanation,
        explanationImages: form.explanationImages || [],
        correctAnswer: form.correctAnswer,
        topic: mcq.topic || 'General',
        chapterName: mcq.chapterName,
        chapterId,
        topicId: mcq.topicId || null,
        subject: meta?.id === 'flps' ? (form.subject || mcq.subject || 'Biology') : meta?.name,
        isPublished: true,
      })
      toast.success(`Question ${getMcqDisplayNumber(mcq, index, displayNumberOffset)} saved successfully`)
      onSaved()
    } catch (error) {
      toast.error(getUserFriendlyErrorMessage(error, 'We could not save the MCQ.'))
    } finally {
      setSaving(false)
    }
  }

  const handleDeleteLocal = async () => {
    await onDelete(mcq)
  }

  return (
    <article className="teacher-compact-card">
      <div className="teacher-compact-header">
        <div className="teacher-compact-left" style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
          <span className="teacher-compact-qnum">
            QUESTION {getMcqDisplayNumber(mcq, index, displayNumberOffset)}
          </span>
          {saving && <span className="teacher-compact-badge teacher-compact-badge--saving">Saving...</span>}
        </div>

        <div className="teacher-compact-right">
          <span className="teacher-compact-key-label">Official Key:</span>
          <div className="teacher-compact-key-selector">
            {letters.map((letter) => (
              <button
                key={letter}
                type="button"
                className={`teacher-compact-key-btn ${form.correctAnswer === letter ? 'teacher-compact-key-btn--active' : ''}`}
                onClick={() => setField('correctAnswer', letter)}
                title={`Mark Option ${letter} as correct key`}
              >
                {letter}
              </button>
            ))}
          </div>
        </div>
      </div>

      <form onSubmit={handleSave}>
        <div className="teacher-compact-statement-box">
          <div className="teacher-compact-field-head">
            <label className="teacher-compact-label" htmlFor={`question-${mcq._id}`}>
              QUESTION STATEMENT
            </label>
            <button
              type="button"
              className="teacher-compact-preview-toggle"
              onClick={() => setShowPreview(!isPreview)}
            >
              {isPreview ? '✏️ Edit Text' : '👁️ Preview Math/Formula'}
            </button>
          </div>

          {isPreview ? (
            <div className="teacher-compact-preview-box">
              <MCQRenderer text={form.question} images={form.questionImages || []} />
            </div>
          ) : (
            <AutoSizeTextarea
              id={`question-${mcq._id}`}
              className="teacher-compact-textarea"
              minRows={2}
              value={form.question}
              onChange={(event) => setField('question', event.target.value)}
              placeholder="Type question statement here..."
            />
          )}

          <div className="teacher-compact-toggle-row">
            <button
              type="button"
              className={`teacher-compact-toggle-btn ${imgOpen ? 'teacher-compact-toggle-btn--active' : ''}`}
              onClick={() => setImgOpen(!imgOpen)}
            >
              <span>📷 Question Image {form.questionImages?.length ? `(${form.questionImages.length})` : ''}</span>
              <span className="teacher-compact-toggle-arrow">{imgOpen ? '▲ Hide' : '▼ Upload Image'}</span>
            </button>
          </div>

          {imgOpen && (
            <div className="teacher-compact-img-box">
              <McqImageManager
                id={`question-image-${mcq._id}`}
                label="Question image"
                images={form.questionImages || []}
                onChange={(images) => setField('questionImages', images)}
              />
            </div>
          )}
        </div>

        <div className="teacher-compact-options-section">
          <div className="teacher-compact-field-head">
            <span className="teacher-compact-label">
              OPTIONS <span className="teacher-compact-hint">(Click circle or letter to set key)</span>
            </span>
          </div>

          <div className="teacher-compact-options-grid">
            {letters.map((letter) => {
              const isCorrect = form.correctAnswer === letter
              const optVal = form[`option${letter}`] || ''
              return (
                <div
                  key={letter}
                  className={`teacher-compact-pill ${
                    isCorrect ? 'teacher-compact-pill--correct' : ''
                  }`}
                  onClick={() => {
                    if (form.correctAnswer !== letter) setField('correctAnswer', letter)
                  }}
                >
                  <button
                    type="button"
                    className="teacher-compact-letter-btn"
                    onClick={(e) => {
                      e.stopPropagation()
                      setField('correctAnswer', letter)
                    }}
                    title={isCorrect ? 'Correct Key' : `Set ${letter} as correct key`}
                  >
                    {letter}
                  </button>
                  {isPreview ? (
                    <div className="teacher-compact-option-preview">
                      <MCQRenderer text={optVal} />
                    </div>
                  ) : (
                    <input
                      id={`option-${letter.toLowerCase()}-${mcq._id}`}
                      className="teacher-compact-option-input"
                      value={optVal}
                      onChange={(event) => setField(`option${letter}`, event.target.value)}
                      placeholder={`Option ${letter}...`}
                      aria-label={`Option ${letter}`}
                      onClick={(e) => e.stopPropagation()}
                    />
                  )}
                  {isCorrect && (
                    <span className="teacher-compact-correct-tag">
                      ✓ Correct Key
                    </span>
                  )}
                </div>
              )
            })}
          </div>
        </div>

        <div className="teacher-compact-expl-wrapper">
          <button
            type="button"
            className="teacher-compact-toggle-expl-btn"
            onClick={() => setExplOpen(!explOpen)}
          >
            <span>💡 Step-by-Step Explanation</span>
            <span>{explOpen ? '▲ Hide' : '▼ Edit / Add'}</span>
          </button>

          {explOpen && (
            <div className="teacher-compact-expl-box">
              {isPreview && form.explanation ? (
                <div className="teacher-compact-preview-box" style={{ marginBottom: '0.75rem' }}>
                  <MCQRenderer text={form.explanation} images={form.explanationImages || []} />
                </div>
              ) : null}
              <AutoSizeTextarea
                id={`explanation-${mcq._id}`}
                className="teacher-compact-textarea teacher-compact-expl-textarea"
                minRows={2}
                value={form.explanation}
                onChange={(event) => setField('explanation', event.target.value)}
                placeholder="Provide step-by-step explanation for students..."
              />
              <McqImageManager
                id={`explanation-image-${mcq._id}`}
                label="Explanation image"
                images={form.explanationImages || []}
                onChange={(images) => setField('explanationImages', images)}
              />
            </div>
          )}
        </div>

        <div className="teacher-compact-actions">
          <button
            type="submit"
            className="btn teacher-compact-save-btn"
            disabled={saving}
          >
            {saving ? 'Saving...' : '💾 Save Changes'}
          </button>
          <button
            type="button"
            className="btn teacher-compact-reset-btn"
            onClick={handleReset}
            disabled={saving}
          >
            ↺ Reset
          </button>
          <button
            type="button"
            className="btn teacher-compact-delete-btn"
            onClick={handleDeleteLocal}
            disabled={deleting || saving}
          >
            {deleting ? 'Deleting...' : '🗑️ Delete'}
          </button>
        </div>
      </form>
    </article>
  )
}

function ReviewQueueReadonlyCard({ item, index, onEdit, onApprove, onDelete }) {
  const correctAnswerLetter =
    String(item.correctAnswer || '')
      .trim()
      .toUpperCase()
      .match(/[A-D]/)?.[0] || ''

  return (
    <article className="teacher-compact-card">
      <div className="teacher-compact-header">
        <div className="teacher-compact-left">
          <span className="teacher-compact-qnum">
            MCQ {item.originalQuestionNumber || item.questionNumber || item.row || index + 1}
          </span>
          <span className="review-compact-status review-compact-status--skipped">
            CSV row {item.csvRowIndex || item.row || index + 1}
          </span>
        </div>

        {correctAnswerLetter && (
          <div className="teacher-compact-right">
            <span className="review-compact-key">
              Official Key: <strong>{correctAnswerLetter}</strong>
            </span>
          </div>
        )}
      </div>

      {item.validationErrors?.length ? (
        <div className="review-validation-list" style={{ marginBottom: '0.75rem' }}>
          {item.validationErrors.map((error) => (
            <span className="state-chip state-chip--warning" key={error}>
              {error}
            </span>
          ))}
        </div>
      ) : null}

      {item.reason && (
        <div style={{ marginBottom: '0.75rem', fontSize: '0.85rem', color: '#f87171' }}>
          <strong>Issue:</strong> {item.reason}
        </div>
      )}

      <div className="review-compact-statement" style={{ marginBottom: '0.75rem' }}>
        <MCQRenderer text={item.questionText || item.question || ''} images={mcqQuestionImages(item)} />
      </div>

      <div className="review-compact-options-grid">
        {letters.map((letter, idx) => {
          const isCorrect = correctAnswerLetter === letter
          const optText = item[`option${letter}`] || item.options?.[idx]?.text || ''
          return (
            <div
              key={letter}
              className={`review-compact-pill ${isCorrect ? 'review-compact-pill--correct' : ''}`}
            >
              <span className="review-compact-letter">{letter}</span>
              <span className="review-compact-text">
                <MCQRenderer text={optText} images={mcqOptionImages(item, item.options?.[idx], letter)} />
              </span>
              {isCorrect && (
                <span className="review-compact-tag review-compact-tag--correct">
                  ✓ Official Key
                </span>
              )}
            </div>
          )
        })}
      </div>

      {(item.explanationText || item.explanation) && (
        <div className="review-compact-expl-box" style={{ marginTop: '0.75rem' }}>
          <div className="review-compact-expl-title">
            <span>💡</span> Explanation
          </div>
          <MCQRenderer text={item.explanationText || item.explanation || ''} images={mcqExplanationImages(item)} />
        </div>
      )}

      <div className="teacher-compact-actions" style={{ marginTop: '1rem' }}>
        <button
          className="btn btn-primary btn-sm teacher-compact-save-btn"
          type="button"
          onClick={onEdit}
        >
          ✏️ Edit
        </button>
        <button
          className="btn btn-secondary btn-sm teacher-compact-reset-btn"
          type="button"
          onClick={onApprove}
        >
          ✓ Push To Main MCQs
        </button>
        <button
          className="btn btn-danger btn-sm teacher-compact-delete-btn"
          type="button"
          onClick={onDelete}
        >
          🗑️ Delete
        </button>
      </div>
    </article>
  )
}

function McqList() {
  const { subject, chapterId } = useParams()
  const [searchParams, setSearchParams] = useSearchParams()
  const { user, isTeacher } = useAuth()
  const meta = subjectById(subject)
  const isPastPapers = subject === 'past-papers' || meta?.name === 'Past Papers'
  const isFlp = subject === 'flps' || subject === 'flp' || meta?.id === 'flps'
  const [teacherSubjectFilter, setTeacherSubjectFilter] = useState('all')
  const [selectedFlpSubjects, setSelectedFlpSubjects] = useState(() => [...FLP_SUBJECTS])
  const [csvUploadModal, setCsvUploadModal] = useState(false)
  const [csvTargetSubject, setCsvTargetSubject] = useState('Biology')
  const [csvUploadMode, setCsvUploadMode] = useState('append')
  const [lockMessage, setLockMessage] = useState('')
  const [loadError, setLoadError] = useState('')
  const [chapter, setChapter] = useState(null)
  const [topics, setTopics] = useState([])
  const [mcqs, setMcqs] = useState([])
  const [virtualTests, setVirtualTests] = useState([])
  const [totalChapterMcqs, setTotalChapterMcqs] = useState(0)
  const [siblingChapters, setSiblingChapters] = useState([])
  const [customCount, setCustomCount] = useState(10)
  const [reviewQueue, setReviewQueue] = useState([])
  const [loading, setLoading] = useState(true)
  const [modal, setModal] = useState(null)
  const [selectedTopicId, setSelectedTopicId] = useState(searchParams.get('topicId') || '')
  const initialViewMode = searchParams.get('view') === 'review' ? 'review' : 'mcqs'
  const [viewMode, setViewMode] = useState(initialViewMode)
  const [activeHeaderAction, setActiveHeaderAction] = useState(initialViewMode)
  const fileRef = useRef(null)
  const replaceCsvRef = useRef(false)
  const testPart = searchParams.get('testPart')
  const topicIdParam = searchParams.get('topicId')
  const studentMcqQuery = useMemo(() => {
    const params = new URLSearchParams()
    const activeTopicId = selectedTopicId || topicIdParam
    if (activeTopicId) params.set('topicId', activeTopicId)
    if (!isPastPapers && testPart) params.set('testPart', testPart)
    const query = params.toString()
    return query ? `?${query}` : ''
  }, [isPastPapers, selectedTopicId, testPart, topicIdParam])

  const totalBankCount = totalChapterMcqs || mcqs.length || 0

  const flpSubjectCounts = useMemo(() => {
    const counts = { all: mcqs.length }
    FLP_SUBJECTS.forEach((s) => {
      counts[s] = (chapter?.subjectCounts?.[s]) ?? mcqs.filter((m) => (m.subject || 'Biology').toLowerCase() === s.toLowerCase()).length
    })
    return counts
  }, [chapter?.subjectCounts, mcqs])

  const flpSelectedMcqCount = useMemo(() => {
    return selectedFlpSubjects.reduce((sum, subj) => sum + (flpSubjectCounts[subj] || 0), 0)
  }, [selectedFlpSubjects, flpSubjectCounts])

  const presetOptions = useMemo(() => {
    const defaultSteps = [10, 20, 30, 40, 50]
    const filtered = defaultSteps.filter((n) => n < totalBankCount)
    if (totalBankCount > 0 && !filtered.includes(totalBankCount)) {
      filtered.push(totalBankCount)
    }
    return filtered.length ? filtered : [totalBankCount || 10]
  }, [totalBankCount])

  const allCountOptions = useMemo(() => {
    const options = []
    for (let i = 10; i < totalBankCount; i += 10) {
      options.push(i)
    }
    if (totalBankCount > 0 && !options.includes(totalBankCount)) {
      options.push(totalBankCount)
    }
    return options.length ? options : [10]
  }, [totalBankCount])

  const selectedTopic =
    topics.find((topic) => topic.id === selectedTopicId) || null
  const mcqDisplayNumberOffset = useMemo(
    () => getMcqDisplayNumberOffset(mcqs, reviewQueue),
    [mcqs, reviewQueue],
  )

  const { searchQuery, setSearchQuery, setSearchPlaceholder } = useSearch()

  useEffect(() => {
    if (isTeacher || !subject) return
    let cancelled = false
    API.get(`/mcqs/${subject}/chapters`)
      .then((res) => {
        if (cancelled) return
        const list = (res.data?.chapters || [])
          .filter((ch) => ch?.id && ch.id !== chapterId)
          .slice(0, 8)
        setSiblingChapters(list)
      })
      .catch(() => {
        if (!cancelled) setSiblingChapters([])
      })
    return () => {
      cancelled = true
    }
  }, [isTeacher, subject, chapterId])

  useEffect(() => {
    if (!isTeacher) return
    setSearchPlaceholder('Search MCQs by question # or wording...')
    return () => {
      setSearchPlaceholder('Search courses, students, classes...')
      setSearchQuery('')
    }
  }, [isTeacher, setSearchPlaceholder, setSearchQuery])

  const [allPreview, setAllPreview] = useState(false)

  const filteredMcqs = useMemo(() => {
    let indexed = mcqs.map((mcq, idx) => ({ ...mcq, _originalIndex: idx }))
    if (isTeacher && isFlp && teacherSubjectFilter !== 'all') {
      indexed = indexed.filter((mcq) => (mcq.subject || 'Biology').toLowerCase() === teacherSubjectFilter.toLowerCase())
    }
    if (!isTeacher || !searchQuery.trim()) {
      return indexed
    }
    const q = searchQuery.trim()

    // 1. Check if pure number search: e.g. "50", "Q50", "Question 50", "#50"
    const cleanedNum = q.replace(/^(?:q(?:uestion)?|\#)\s*/i, '').trim()
    const isPureNumber = /^\d+$/.test(cleanedNum)
    const targetNum = isPureNumber ? parseInt(cleanedNum, 10) : null

    // 2. Check if prefix number + wording: e.g. "24. The minimum charge" or "Q24 minimum charge"
    const numAndWordsMatch = q.match(/^(?:q(?:uestion)?|\#)?\s*(\d+)[\.\:\-\s]+(.+)$/i)
    let wordingQuery = q
    let prefixNum = null
    if (numAndWordsMatch) {
      prefixNum = parseInt(numAndWordsMatch[1], 10)
      wordingQuery = numAndWordsMatch[2].trim()
    }

    const normQuery = normalizeForSearch(wordingQuery)
    const queryTokens = normQuery ? normQuery.split(/\s+/).filter(Boolean) : []
    const lowerRawQuery = q.toLowerCase()

    return indexed.filter((mcq) => {
      const displayNumber = getMcqDisplayNumber(mcq, mcq._originalIndex, mcqDisplayNumberOffset)
      const numOnly = parseInt(displayNumber, 10)

      // If pure number search
      if (isPureNumber && (numOnly === targetNum || String(displayNumber).includes(cleanedNum))) {
        return true
      }

      // If user typed "24. Some wording" and this is question 24, and no more query tokens
      if (prefixNum !== null && numOnly === prefixNum && (!normQuery || queryTokens.length === 0)) {
        return true
      }

      const statement = String(mcq.question || mcq.questionText || '')
      const explanation = String(mcq.explanation || mcq.explanationText || '')
      const optionsText = Array.isArray(mcq.options)
        ? mcq.options.map((o) => o?.text || o || '').join(' ')
        : ['A', 'B', 'C', 'D'].map((l) => mcq[`option${l}`] || '').join(' ')

      // 1. Direct raw case-insensitive includes on statement, options, or explanation
      if (statement.toLowerCase().includes(lowerRawQuery)) return true
      if (optionsText.toLowerCase().includes(lowerRawQuery)) return true
      if (explanation.toLowerCase().includes(lowerRawQuery)) return true

      // 2. Normalized search matching (handles symbols, punctuation, LaTeX, unicode math)
      if (normQuery) {
        const fullSearchable = normalizeForSearch(`${statement} ${optionsText} ${explanation}`)
        if (fullSearchable.includes(normQuery)) return true

        // 3. Multi-token match: every word in search query matches in the question
        if (queryTokens.length > 1 && queryTokens.every((token) => fullSearchable.includes(token))) {
          return true
        }

        // 4. If prefix number matched and at least one query token matches
        if (prefixNum !== null && numOnly === prefixNum) {
          if (queryTokens.some((token) => fullSearchable.includes(token))) {
            return true
          }
        }
      }

      return false
    })
  }, [isTeacher, isFlp, teacherSubjectFilter, mcqs, searchQuery, mcqDisplayNumberOffset])

  const load = async (forceRefresh = false) => {
    setLoading(true)
    setLoadError('')
    try {
      const params = new URLSearchParams()
      if (selectedTopicId) params.set('topicId', selectedTopicId)
      if (!isTeacher && !isPastPapers && testPart) params.set('testPart', testPart)
      const query = params.toString() ? `?${params.toString()}` : ''
      // Warm the returning-student check while the workspace itself loads. The
      // attempt page reuses this user-scoped cache instead of waiting 2-3 seconds.
      if (user && !isTeacher) {
        API.get(`/mcqs/${subject}/${chapterId}/latest-attempt${query}`).catch(() => null)
      }
      const res = await API.get(`/mcqs/${subject}/${chapterId}${query}`, {
        skipQueryCache: Boolean(forceRefresh),
      })
      setLockMessage('')
      setChapter(res.data.chapter)
      setTopics(res.data.topics || [])
      setMcqs(res.data.mcqs || [])
      setVirtualTests(res.data.virtualTests || [])
      const totalCount = res.data.totalChapterMcqs || res.data.totalMcqs || (res.data.mcqs || []).length
      setTotalChapterMcqs(totalCount)
      if (totalCount > 0) {
        setCustomCount((prev) => (prev > totalCount ? Math.min(10, totalCount) : prev))
      }
      setReviewQueue(res.data.reviewQueue || [])
    } catch (error) {
      if (error?.response?.data?.code === 'SUBSCRIPTION_REQUIRED') {
        setLockMessage(error.response.data.error)
        return
      }
      const friendlyMessage = getUserFriendlyErrorMessage(error, 'We could not load the MCQs right now.')
      setLoadError(friendlyMessage)
      toast.error(friendlyMessage)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
  }, [subject, chapterId, selectedTopicId, testPart]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!isTeacher) return
    const nextMode = searchParams.get('view') === 'review' ? 'review' : 'mcqs'
    setViewMode(nextMode)
    setActiveHeaderAction(nextMode)
  }, [isTeacher, searchParams])

  const updateViewMode = (nextMode) => {
    setViewMode(nextMode)
    setActiveHeaderAction(nextMode)
    if (!isTeacher) return
    const nextParams = new URLSearchParams(searchParams)
    nextParams.set('view', nextMode)
    setSearchParams(nextParams, { replace: true })
  }

  const saveTopic = async (payload) => {
    try {
      if (modal?.topic) {
        await API.put(
          `/mcqs/${subject}/chapters/${chapterId}/topics/${modal.topic.id}`,
          payload,
        )
        toast.success('Topic updated')
      } else {
        await API.post(`/mcqs/${subject}/chapters/${chapterId}/topics`, payload)
        toast.success('Topic added')
      }
      setModal(null)
      await load(true)
    } catch (error) {
      toast.error(getUserFriendlyErrorMessage(error, 'We could not save the topic right now.'))
      throw error
    }
  }

  const deleteTopic = async (topic) => {
    if (
      !window.confirm(
        `Delete topic "${topic.name}"? This only works when the topic has no MCQs.`,
      )
    )
      return
    try {
      await API.delete(
        `/mcqs/${subject}/chapters/${chapterId}/topics/${topic.id}`,
      )
      if (selectedTopicId === topic.id) setSelectedTopicId('')
      toast.success('Topic deleted')
      await load(true)
    } catch (error) {
      toast.error(getUserFriendlyErrorMessage(error, 'We could not delete the topic right now.'))
    }
  }

  const saveMcq = async (payload) => {
    try {
      if (modal?.mcq) {
        const options = letters.map((letter) => ({
          text: payload[`option${letter}`],
          images: payload[`option${letter}Images`] || [],
          isCorrect: payload.correctAnswer === letter,
        }))
        await API.put(`/mcqs/${modal.mcq._id}`, {
          question: payload.question,
          questionText: payload.question,
          questionImages: payload.questionImages || [],
          options,
          explanation: payload.explanation,
          explanationText: payload.explanation,
          explanationImages: payload.explanationImages || [],
          correctAnswer: payload.correctAnswer,
          topic: modal.mcq.topic || chapter?.name,
          chapterName: chapter?.name,
          chapterId,
          topicId: modal.mcq.topicId || null,
          subject: isFlp ? (payload.subject || modal.mcq.subject || 'Biology') : meta?.name,
          isPublished: true,
        })
        toast.success('MCQ updated')
      } else {
        await API.post(`/mcqs/${subject}/${chapterId}`, {
          ...payload,
          questionText: payload.question,
          explanationText: payload.explanation,
          topicId: selectedTopicId || null,
          subject: isFlp ? (payload.subject || (teacherSubjectFilter !== 'all' ? teacherSubjectFilter : 'Biology')) : undefined,
        })
        if (modal?.reviewItem?.id) {
          await API.delete(
            `/mcqs/${subject}/chapters/${chapterId}/review-queue/${modal.reviewItem.id}`,
          )
        }
        toast.success('MCQ added')
      }
      setModal(null)
      await load(true)
    } catch (error) {
      toast.error(getUserFriendlyErrorMessage(error, 'We could not save the MCQ right now.'))
    }
  }

  const saveReviewItem = async (payload) => {
    try {
      await API.put(
        `/mcqs/${subject}/chapters/${chapterId}/review-queue/${modal.reviewItem.id}`,
        payload,
      )
      toast.success('Review item updated')
      setModal(null)
      await load(true)
    } catch (error) {
      toast.error(getUserFriendlyErrorMessage(error, 'We could not update the review item right now.'))
    }
  }

  const deleteMcq = async (mcq) => {
    if (!window.confirm('Delete this MCQ?')) return
    try {
      await API.delete(`/mcqs/${mcq._id}`)
      toast.success('MCQ deleted')
      await load(true)
    } catch (error) {
      toast.error(getUserFriendlyErrorMessage(error, 'We could not delete the MCQ right now.'))
    }
  }

  const uploadCsv = async (event) => {
    const file = event.target.files?.[0]
    if (!file) return
    try {
      const csvText = await file.text()
      const replaceAllVal = isFlp ? (csvUploadMode !== 'append') : replaceCsvRef.current
      const targetSubjParam = isFlp && csvTargetSubject ? `&targetSubject=${encodeURIComponent(csvTargetSubject)}` : ''
      const res = await API.post(`/mcqs/${subject}/${chapterId}/upload-csv?replaceAll=${replaceAllVal}${targetSubjParam}`, {
        csvText,
        fileName: file.name,
        topicId: selectedTopicId || null,
        targetSubject: isFlp ? csvTargetSubject : undefined,
      })
      toast.success(
        `Total rows: ${res.data.totalRows ?? 'N/A'} | Imported: ${res.data.importedRows ?? res.data.imported} | Needs review: ${res.data.reviewRows ?? res.data.queuedForReview}`,
      )
      if (res.data.reviewQuestionNumbers?.length) {
        toast(
          `Review question numbers: ${res.data.reviewQuestionNumbers.join(', ')}`,
          { duration: 8000 },
        )
      }
      if (res.data.queuedForReview) {
        toast(
          `${res.data.queuedForReview} rejected row${res.data.queuedForReview === 1 ? '' : 's'} saved in this chapter's review queue.`,
          { duration: 7000 },
        )
      }
      if (res.data.skipped?.length) {
        toast.error(
          res.data.skipped
            .map((row) => `Question ${row.questionNumber || row.originalQuestionNumber || row.row} / CSV row ${row.csvRowIndex || row.row}: ${row.reason}`)
            .join('\n'),
          { duration: 8000 },
        )
      }
      await load(true)
    } catch (error) {
      toast.error(getUserFriendlyErrorMessage(error, 'We could not upload the CSV right now.'))
    } finally {
      event.target.value = ''
    }
  }

  const removeReviewItem = async (item) => {
    if (!window.confirm('Remove this rejected CSV row from the review queue?'))
      return
    try {
      await API.delete(
        `/mcqs/${subject}/chapters/${chapterId}/review-queue/${item.id}`,
      )
      toast.success('Review item removed')
      await load(true)
    } catch (error) {
      toast.error(getUserFriendlyErrorMessage(error, 'We could not remove the review item right now.'))
    }
  }

  const pushReviewItemToMain = async (item) => {
    if (
      !window.confirm(
        'Push this reviewed item into the main MCQ list now?',
      )
    )
      return
    try {
      await API.post(
        `/mcqs/${subject}/chapters/${chapterId}/review-queue/${item.id}/approve`,
        {
          question: item.question,
          optionA: item.optionA,
          optionB: item.optionB,
          optionC: item.optionC,
          optionD: item.optionD,
          correctAnswer: item.correctAnswer,
          explanation: item.explanation,
        },
      )
      toast.success('Review item pushed to main MCQs')
      updateViewMode('review')
      await load(true)
    } catch (error) {
      toast.error(getUserFriendlyErrorMessage(error, 'We could not push the review item right now.'))
    }
  }

  if (!meta)
    return (
      <EmptyState
        title="Subject not found"
        text="Choose Biology, Chemistry, Physics, English, or Past Papers."
        action={
          <Link className="btn btn-primary" to="/mcqs">
            Back to Subjects
          </Link>
        }
      />
    )

  if (lockMessage) {
    return (
      <div className="workspace-page animate-fade-up">
      <Helmet>
        <title>{chapter?.name} - {meta?.name} MCQs | ACE MDCAT</title>
        <meta name="description" content={`Solve ${chapter?.name} MCQs for ${meta?.name} MDCAT preparation. Get instant feedback and detailed explanations.`} />
        <link rel="canonical" href={`https://www.acemdcat.com/mcqs/${subject}/${chapterId}`} />
        <meta property="og:title" content={`${chapter?.name} - ${meta?.name} MCQs | ACE MDCAT`} />
        <meta property="og:description" content={`Solve ${chapter?.name} MCQs for ${meta?.name} MDCAT preparation. Get instant feedback and detailed explanations.`} />
        <script type="application/ld+json">
          {`
            {
              "@context": "https://schema.org",
              "@type": "Quiz",
              "name": "${chapter?.name} - ${meta?.name} MCQs",
              "description": "Interactive ${chapter?.name} MCQ test for ${meta?.name}.",
              "educationalAlignment": {
                "@type": "AlignmentObject",
                "alignmentType": "educationalSubject",
                "targetName": "${meta?.name}"
              }
            }
          `}
        </script>
      </Helmet>
        <EmptyState
          title="Subscription required"
          text={lockMessage}
          action={
            <Link className="btn btn-primary" to="/payments">
              Subscribe
            </Link>
          }
        />
      </div>
    )
  }
  const totalSeconds = mcqs.length * 50
  const formattedTime = `${Math.floor(totalSeconds / 60)}:${String(totalSeconds % 60).padStart(2, '0')}`

  const chapterTitle = chapter?.name ? `${chapter.name} — ${meta.name} MCQs | AceMDCAT` : `${meta.name} MCQs | AceMDCAT`
  const chapterDesc = `Practice ${totalBankCount || ''} ${chapter?.name || meta.name} MCQs for MDCAT 2026 with instant feedback, timer, and step-by-step explanations on AceMDCAT.`.trim()
  const chapterCanonical = `https://www.acemdcat.com/mcqs/${subject}/${chapterId}`
  const previewMcqs = Array.isArray(mcqs) ? mcqs.slice(0, 8) : []
  const previewQaItems = previewMcqs
    .filter((item) => item?.question && item?.correctAnswer)
    .map((item) => {
      const answerKey = String(item.correctAnswer || '').trim().toUpperCase()
      const answerText = item[`option${answerKey}`] || answerKey
      const fullAnswer = item.explanation
        ? `Option ${answerKey}: ${answerText}. ${item.explanation}`
        : `Option ${answerKey}: ${answerText}`
      return {
        '@type': 'Question',
        name: String(item.question).slice(0, 240),
        acceptedAnswer: {
          '@type': 'Answer',
          text: fullAnswer.slice(0, 800),
        },
      }
    })

  return (
    <div className="ace-study-page ace-page">
      <Helmet>
        <title>{chapterTitle}</title>
        <meta name="description" content={chapterDesc} />
        <link rel="canonical" href={chapterCanonical} />
        <meta property="og:title" content={chapterTitle} />
        <meta property="og:description" content={chapterDesc} />
        <meta property="og:url" content={chapterCanonical} />
        <script type="application/ld+json">
          {JSON.stringify({
            '@context': 'https://schema.org',
            '@type': 'BreadcrumbList',
            itemListElement: [
              { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://www.acemdcat.com/' },
              { '@type': 'ListItem', position: 2, name: `${meta.name} MCQs`, item: `https://www.acemdcat.com/mcqs/${subject}` },
              { '@type': 'ListItem', position: 3, name: chapter?.name || 'Chapter', item: chapterCanonical },
            ],
          })}
        </script>
        <script type="application/ld+json">
          {JSON.stringify({
            '@context': 'https://schema.org',
            '@type': 'Quiz',
            name: `${chapter?.name || meta.name} MCQs`,
            description: chapterDesc,
            numberOfQuestions: totalBankCount || mcqs.length || 0,
            educationalAlignment: {
              '@type': 'AlignmentObject',
              alignmentType: 'educationalSubject',
              targetName: meta.name,
            },
          })}
        </script>
      </Helmet>
      <section className="ace-card ace-page-hero">
        <div className="ace-page-hero-copy">
          <div className="ace-kicker" style={{ color: meta.accent }}>
            {meta.name} MCQ BANK
          </div>
          <h1 className="ace-page-title">
            {chapter?.name || `${meta.name} MCQ Workspace`}
          </h1>
          <p className="ace-page-sub">
            {isTeacher
              ? 'Manage and edit course questions, correct answers, and explanations directly on this page.'
              : 'Start a quiz when MCQs are available.'}
          </p>
        </div>
        <div className="ace-actions">
          <Link className="ace-btn ace-btn--glass" to={`/mcqs/${subject}`}>
            {subject === 'past-papers' ? 'Back to Past Papers' : 'Back to Chapters'}
          </Link>
          {isTeacher ? (
            <button
              className={`ace-btn ${activeHeaderAction === 'mcqs' ? 'ace-btn--emerald' : 'ace-btn--glass'}`}
              type="button"
              onClick={() => updateViewMode('mcqs')}
            >
              MCQs Test
            </button>
          ) : null}
          {isTeacher ? (
            <button
              className={`ace-btn ${activeHeaderAction === 'review' ? 'ace-btn--emerald' : 'ace-btn--glass'}`}
              type="button"
              onClick={() => updateViewMode('review')}
            >
              {`Review Queue${reviewQueue.length ? ` (${reviewQueue.length})` : ''}`}
            </button>
          ) : null}
          {isTeacher ? (
            <button
              className={`ace-btn ${activeHeaderAction === 'add' ? 'ace-btn--emerald' : 'ace-btn--glass'}`}
              type="button"
              onClick={() => {
                setActiveHeaderAction('add')
                setModal({ type: 'mcq' })
              }}
            >
              Add MCQ
            </button>
          ) : null}
          {isTeacher ? (
            isFlp ? (
              <button
                className={`ace-btn ${activeHeaderAction === 'upload' ? 'ace-btn--emerald' : 'ace-btn--glass'}`}
                type="button"
                onClick={() => {
                  setActiveHeaderAction('upload')
                  setCsvUploadModal(true)
                }}
              >
                Upload Subject CSV
              </button>
            ) : (
              <>
                <button
                  className={`ace-btn ${activeHeaderAction === 'upload' ? 'ace-btn--emerald' : 'ace-btn--glass'}`}
                  type="button"
                  onClick={() => {
                    setActiveHeaderAction('upload')
                    replaceCsvRef.current = false
                    fileRef.current?.click()
                  }}
                >
                  Upload CSV
                </button>
                <button
                  className="ace-btn ace-btn--glass"
                  type="button"
                  onClick={() => {
                    if (window.confirm('Warning: This will DELETE all existing MCQs for this chapter/topic and replace them with the new CSV. This cannot be undone. Do you want to proceed?')) {
                      setActiveHeaderAction('upload')
                      replaceCsvRef.current = true
                      fileRef.current?.click()
                    }
                  }}
                >
                  Replace MCQs
                </button>
              </>
            )
          ) : null}
          {!isTeacher ? (
            <Link
              className="ace-btn ace-btn--emerald"
              to={`/mcqs/${subject}/${chapterId}/attempt${!isTeacher && !isPastPapers ? studentMcqQuery : ''}`}
            >
              {isPastPapers ? 'Solve Past Paper' : 'Start Quiz'}
            </Link>
          ) : null}
        </div>
        <input
          ref={fileRef}
          type="file"
          accept=".csv,text/csv"
          hidden
          onChange={(event) => {
            setActiveHeaderAction('upload')
            uploadCsv(event)
          }}
        />
      </section>

      {loading ? (
        <LoadingCard label="Loading MCQs..." />
      ) : (
        <>
          {isTeacher && viewMode === 'review' ? (
            <section className="workspace-card review-queue-card">
          <div className="workspace-card-head review-queue-head">
            <div>
              <div className="label-xs">CSV Review Queue</div>
              <h3 className="workspace-card-title">
                Rejected CSV Rows
              </h3>
              <p>
                These rows were not added as MCQs. Review them here, then add
                them manually after correcting the data.
              </p>
            </div>
            <span className="state-chip state-chip--neutral">
              {reviewQueue.length} pending
            </span>
          </div>
          <div className="workspace-card-body">
            {reviewQueue.length > 0 ? (
              <div className="teacher-mcq-list teacher-mcq-list--editable">
                {reviewQueue.map((item, index) => (
                  <ReviewQueueReadonlyCard
                    key={item.id}
                    item={item}
                    index={index}
                    onEdit={() => setModal({ type: 'review', reviewItem: item })}
                    onApprove={() => pushReviewItemToMain(item)}
                    onDelete={() => removeReviewItem(item)}
                  />
                ))}
              </div>
            ) : (
              <EmptyState
                title="No rejected CSV rows"
                text="When CSV rows fail validation, they will appear here for teacher review."
                action={
                  <button
                    className="btn btn-secondary"
                    type="button"
                    onClick={() => updateViewMode('mcqs')}
                  >
                    Back To Main MCQs
                  </button>
                }
              />
            )}
          </div>
        </section>
      ) : null}

      {viewMode !== 'review' ? (
        isTeacher ? (
          mcqs.length > 0 || searchQuery.trim() ? (
            <>
              {isFlp && (
                <div className="flp-teacher-filter-bar" style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', marginBottom: '12px', padding: '8px 12px', background: 'rgba(168, 85, 247, 0.06)', borderRadius: '12px', border: '1px solid rgba(168, 85, 247, 0.15)' }}>
                  <button
                    type="button"
                    className={`btn btn-sm ${teacherSubjectFilter === 'all' ? 'btn-primary' : 'btn-secondary'}`}
                    onClick={() => setTeacherSubjectFilter('all')}
                    style={{ fontSize: '0.78rem', padding: '4px 12px', borderRadius: '8px' }}
                  >
                    All ({flpSubjectCounts.all})
                  </button>
                  {FLP_SUBJECTS.map((subj) => (
                    <button
                      key={subj}
                      type="button"
                      className={`btn btn-sm ${teacherSubjectFilter === subj ? 'btn-primary' : 'btn-secondary'}`}
                      onClick={() => setTeacherSubjectFilter(subj)}
                      style={{ fontSize: '0.78rem', padding: '4px 12px', borderRadius: '8px' }}
                    >
                      {subj} ({flpSubjectCounts[subj] || 0})
                    </button>
                  ))}
                </div>
              )}
              <div className="mcq-search-panel">
                <div className="mcq-search-input-wrapper">
                  <span className="mcq-search-icon" aria-hidden="true">
                    <svg viewBox="0 0 24 24" width="18" height="18" fill="none">
                      <circle cx="11" cy="11" r="6.5" stroke="currentColor" strokeWidth="2" />
                      <path d="m16 16 4 4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                    </svg>
                  </span>
                  <input
                    type="text"
                    className="mcq-search-input"
                    placeholder="Search MCQs by question number (e.g. 50) or wording (e.g. sucrose)..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    aria-label="Search MCQs"
                  />
                  {searchQuery ? (
                    <button
                      type="button"
                      className="mcq-search-clear-button"
                      onClick={() => setSearchQuery('')}
                      aria-label="Clear search"
                      title="Clear search"
                    >
                      ✕
                    </button>
                  ) : null}
                </div>
                <div className="mcq-search-results-info" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px' }}>
                  <div>
                    {searchQuery.trim() ? (
                      <span>
                        Found <strong>{filteredMcqs.length}</strong> of <strong>{mcqs.length}</strong> MCQs for <em>"{searchQuery}"</em>
                      </span>
                    ) : (
                      <span>Showing all <strong>{mcqs.length}</strong> MCQs</span>
                    )}
                  </div>
                  <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                    <button
                      type="button"
                      className={`btn btn-sm ${allPreview ? 'btn-primary' : 'btn-secondary'}`}
                      onClick={() => setAllPreview(!allPreview)}
                      style={{ padding: '4px 12px', fontSize: '0.8rem', borderRadius: '8px' }}
                      title={allPreview ? 'Switch all cards to edit mode' : 'Preview rendered LaTeX/formulas for all MCQs'}
                    >
                      {allPreview ? '✏️ Edit All Mode' : '👁️ Preview All Formulas'}
                    </button>
                    {searchQuery.trim() ? (
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() => setSearchQuery('')}
                        style={{ padding: '4px 12px', fontSize: '0.8rem', borderRadius: '8px' }}
                      >
                        Show All ({mcqs.length})
                      </button>
                    ) : null}
                  </div>
                </div>
              </div>

              {filteredMcqs.length > 0 ? (
                <div className="mcq-inline-list">
                  {filteredMcqs.map((mcq) => (
                    <TeacherInlineMcqCard
                      key={mcq._id}
                      mcq={mcq}
                      index={mcq._originalIndex}
                      displayNumberOffset={mcqDisplayNumberOffset}
                      chapterId={chapterId}
                      meta={meta}
                      onSaved={load}
                      onDelete={deleteMcq}
                      globalPreview={allPreview}
                    />
                  ))}
                </div>
              ) : (
                <div className="workspace-card">
                  <div className="workspace-card-body">
                    <EmptyState
                      title={`No MCQs matching "${searchQuery}"`}
                      text="Try searching for another question number or keyword, or clear your search to view all questions."
                      action={
                        <button
                          className="btn btn-secondary"
                          type="button"
                          onClick={() => setSearchQuery('')}
                        >
                          Clear Search (Show All {mcqs.length} MCQs)
                        </button>
                      }
                    />
                  </div>
                </div>
              )}
            </>
          ) : loadError ? (
            <div className="workspace-card">
              <div className="workspace-card-body">
                <EmptyState
                  title="Could not load MCQs"
                  text={loadError}
                  action={
                    <button
                      className="btn btn-primary"
                      type="button"
                      onClick={() => load(true)}
                    >
                      Retry
                    </button>
                  }
                />
              </div>
            </div>
          ) : (
            <div className="workspace-card">
              <div className="workspace-card-body">
                <EmptyState
                  title="No MCQs in this chapter yet"
                  text="Teachers will add real questions with correct answers and explanations."
                  action={
                    <button
                      className="btn btn-primary"
                      type="button"
                      onClick={() => setModal({ type: 'mcq' })}
                    >
                      Add First MCQ
                    </button>
                  }
                />
              </div>
            </div>
          )
        ) : (
          <div className="student-chapter-hub" style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
            {/* Top Stats Banner */}
            <div className="student-quiz-summary-grid">
              <div className="student-quiz-summary-card">
                <span className="student-quiz-summary-icon" style={{ fontSize: '1.2rem' }}>📚</span>
                <div>
                  <small>Chapter MCQ Bank</small>
                  <strong>{totalBankCount} MCQs</strong>
                </div>
              </div>
              <div className="student-quiz-summary-card">
                <span className="student-quiz-summary-icon student-quiz-summary-icon--timer">
                  <svg
                    viewBox="0 0 24 24"
                    width="22"
                    height="22"
                    fill="none"
                    aria-hidden="true"
                  >
                    <circle
                      cx="12"
                      cy="13"
                      r="8"
                      stroke="currentColor"
                      strokeWidth="2"
                    />
                    <path
                      d="M9 2h6M12 7v6l4 2"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                </span>
                <div>
                  <small>Time per Question</small>
                  <strong>50 seconds</strong>
                </div>
              </div>
              <div className="student-quiz-summary-card">
                <span className="student-quiz-summary-icon" style={{ fontSize: '1.2rem' }}>🎯</span>
                <div>
                  <small>{isPastPapers ? 'Test Format' : 'Standard Tests'}</small>
                  <strong>
                    {isPastPapers
                      ? `Complete Past Paper (${totalBankCount} MCQs)`
                      : virtualTests.length > 0
                        ? `${virtualTests.length} Tests (50 MCQs)`
                        : '1 Full Test'}
                  </strong>
                </div>
              </div>
            </div>

            {totalBankCount > 0 ? (
              isPastPapers ? (
                <section style={{ marginTop: '10px' }}>
                  <div className="ace-grid-2">
                    <article className="ace-card ace-panel" style={{ borderColor: 'var(--ace-emerald-border)' }}>
                      <div className="ace-panel-head">
                        <span className="ace-kicker">PAST PAPERS</span>
                        <span className="ace-badge ace-badge--emerald">{totalBankCount} MCQs</span>
                      </div>
                      <h3 className="ace-panel-title" style={{ fontSize: '1.3rem' }}>
                        {chapter?.name}
                      </h3>
                      <p style={{ color: 'var(--ace-text-secondary)', fontSize: '0.95rem', margin: 0, lineHeight: 1.55 }}>
                        Solve the complete {chapter?.name} containing all {totalBankCount} MCQs in original sequential order.
                      </p>
                      <div style={{ marginTop: 'auto', paddingTop: '8px' }}>
                        <Link
                          className="ace-btn ace-btn--emerald"
                          style={{ width: '100%', justifyContent: 'center' }}
                          to={`/mcqs/${subject}/${chapterId}/attempt`}
                        >
                          <span>Solve Past Paper ({totalBankCount} MCQs)</span>
                          <span aria-hidden="true">-&gt;</span>
                        </Link>
                      </div>
                    </article>
                  </div>
                </section>
              ) : (
                <>
                  {/* FEATURE 1: Custom Random Practice */}
                  <section className="ace-card ace-launcher-card">
                    <div>
                      <span className="ace-badge ace-badge--emerald">Custom Random Practice</span>
                      <h3 className="ace-study-title" style={{ fontSize: '1.25rem', marginTop: '10px' }}>
                        Solve Any Number of Random MCQs
                      </h3>
                      <p className="ace-study-sub" style={{ marginTop: '4px' }}>
                        Select how many questions you want to solve. Every time you practice, questions are picked at random from this chapter&apos;s MCQ bank.
                      </p>
                    </div>

                    <div style={{ display: 'grid', gap: '10px' }}>
                      <span className="ace-study-kicker">Quick Options</span>
                      <div className="ace-launcher-pills">
                        {presetOptions.map((countVal) => {
                          const isSelected = customCount === countVal
                          return (
                            <button
                              key={countVal}
                              type="button"
                              onClick={() => setCustomCount(countVal)}
                              className={`ace-pill-btn ${isSelected ? 'is-active' : ''}`}
                            >
                              {countVal === totalBankCount ? `All (${countVal})` : `${countVal} MCQs`}
                            </button>
                          )
                        })}
                      </div>
                    </div>

                    <div style={{ display: 'grid', gap: '8px' }}>
                      <label htmlFor="custom-mcq-dropdown" className="ace-study-kicker">
                        Select Count
                      </label>
                      <div className="ace-launcher-row">
                        <select
                          id="custom-mcq-dropdown"
                          className="ace-input"
                          value={customCount}
                          onChange={(e) => setCustomCount(Number(e.target.value))}
                        >
                          {allCountOptions.map((opt) => (
                            <option key={opt} value={opt}>
                              {opt === totalBankCount ? `All ${opt} MCQs (Approx. ${Math.ceil((opt * 50) / 60)} mins)` : `${opt} MCQs (Approx. ${Math.ceil((opt * 50) / 60)} mins)`}
                            </option>
                          ))}
                        </select>

                        <Link
                          className="ace-btn ace-btn--emerald ace-btn--pill"
                          to={`/mcqs/${subject}/${chapterId}/attempt?mode=random&count=${customCount}${selectedTopicId ? `&topicId=${selectedTopicId}` : ''}`}
                          state={{ retake: true, mode: 'random', count: customCount }}
                        >
                          Start Random Test ({customCount} MCQs) →
                        </Link>
                      </div>
                    </div>
                  </section>

                {/* FEATURE 2: Standard Chapter Tests */}
                <section style={{ display: 'grid', gap: '14px', marginTop: '8px' }}>
                  <div>
                    <span className="ace-study-kicker">Standard Tests</span>
                    <h3 className="ace-study-title" style={{ fontSize: '1.2rem' }}>
                      Chapter Practice Tests
                    </h3>
                    <p className="ace-study-sub">
                      {virtualTests.length > 0
                        ? `This chapter has ${totalBankCount} MCQs divided into ${virtualTests.length} tests (50 MCQs each).`
                        : `Attempt the full chapter test containing all ${totalBankCount} MCQs.`}
                    </p>
                  </div>

                  {virtualTests.length > 0 ? (
                    <div className="ace-test-grid">
                      {virtualTests.map((test) => (
                        <article
                          key={`test-part-${test.testPart}`}
                          className="ace-card ace-card--interactive ace-test-card"
                        >
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '12px' }}>
                            <span className="ace-study-kicker" style={{ color: meta?.accent }}>
                              {meta?.name || 'MDCAT'}
                            </span>
                            <span className="ace-badge ace-badge--emerald">
                              {test.mcqCount} MCQs
                            </span>
                          </div>
                          <div>
                            <h3>{test.name}</h3>
                            <p style={{ marginTop: '6px' }}>{test.description}</p>
                          </div>
                          <div style={{ marginTop: 'auto', paddingTop: '6px' }}>
                            <Link
                              className="ace-btn ace-btn--primary"
                              style={{ width: '100%' }}
                              to={`/mcqs/${subject}/${chapterId}/attempt?testPart=${test.testPart}${selectedTopicId ? `&topicId=${selectedTopicId}` : ''}`}
                            >
                              Start Test {test.testPart} →
                            </Link>
                          </div>
                        </article>
                      ))}
                    </div>
                  ) : (
                    <div className="ace-test-grid">
                      <article className="ace-card ace-card--interactive ace-test-card">
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '12px' }}>
                          <span className="ace-study-kicker" style={{ color: meta?.accent }}>
                            {meta?.name || 'MDCAT'}
                          </span>
                          <span className="ace-badge ace-badge--emerald">
                            {totalBankCount} MCQs
                          </span>
                        </div>
                        <div>
                          <h3>{chapter?.name} - Full Chapter Test</h3>
                          <p style={{ marginTop: '6px' }}>Complete practice containing all {totalBankCount} MCQs.</p>
                        </div>
                        <div style={{ marginTop: 'auto', paddingTop: '6px' }}>
                          <Link
                            className="ace-btn ace-btn--emerald"
                            style={{ width: '100%' }}
                            to={`/mcqs/${subject}/${chapterId}/attempt${selectedTopicId ? `?topicId=${selectedTopicId}` : ''}`}
                          >
                            Start Full Test →
                          </Link>
                        </div>
                      </article>
                    </div>
                  )}
                </section>
              </>
            )
          ) : loadError ? (
              <div className="workspace-card">
                <div className="workspace-card-body">
                  <EmptyState
                    title="Could not load MCQs"
                    text={loadError}
                    action={
                      <button
                        className="btn btn-primary"
                        type="button"
                        onClick={() => load(true)}
                      >
                        Retry
                      </button>
                    }
                  />
                </div>
              </div>
            ) : (
              <div className="workspace-card">
                <div className="workspace-card-body">
                  <EmptyState
                    title="No MCQs in this chapter yet"
                    text="MCQs will appear here once added by the instructor."
                  />
                </div>
              </div>
            )}

            {previewMcqs.length > 0 && (
              <section className="ace-card" aria-label="Sample practice MCQs preview" style={{ padding: '20px 22px' }}>
                {previewQaItems.length > 0 && (
                  <script type="application/ld+json">
                    {JSON.stringify({
                      '@context': 'https://schema.org',
                      '@type': 'FAQPage',
                      mainEntity: previewQaItems,
                    })}
                  </script>
                )}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '12px', flexWrap: 'wrap', marginBottom: '16px' }}>
                  <div>
                    <span className="ace-study-kicker" style={{ color: meta?.accent }}>SAMPLE QUESTIONS (AEO / QUICK PREVIEW)</span>
                    <h2 className="ace-study-title" style={{ fontSize: '1.25rem', marginTop: '4px' }}>
                      {chapter?.name || meta.name} — Sample Solved MCQs
                    </h2>
                  </div>
                  <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                    {subject === 'past-papers' && (
                      <Link className="ace-btn ace-btn--glass" to={`/past-papers/${chapterId}/answer-key`}>
                        View Full Answer Key →
                      </Link>
                    )}
                    <Link className="ace-btn ace-btn--emerald" to={`/mcqs/${subject}/${chapterId}/attempt`}>
                      Practice All {totalBankCount} MCQs →
                    </Link>
                  </div>
                </div>
                <div style={{ display: 'grid', gap: '14px' }}>
                  {previewMcqs.map((item, idx) => (
                    <article
                      key={item.id || idx}
                      style={{
                        padding: '14px 16px',
                        borderRadius: '10px',
                        border: '1px solid var(--ace-border, #d9d2c3)',
                        background: 'var(--ace-bg-elevated, #f8f5ee)',
                        color: 'var(--ace-text-primary, #11161f)',
                      }}
                    >
                      <p style={{ margin: '0 0 8px', fontWeight: 700, lineHeight: 1.5 }}>
                        Q{idx + 1}. {item.question}
                      </p>
                      <ul style={{ margin: '0 0 10px', paddingLeft: '18px', display: 'grid', gap: '4px', fontSize: '0.92rem' }}>
                        {['A', 'B', 'C', 'D'].map((optKey) => {
                          const optVal = item[`option${optKey}`]
                          return optVal ? <li key={optKey}><strong>{optKey}:</strong> {optVal}</li> : null
                        })}
                      </ul>
                      <details style={{ fontSize: '0.9rem' }}>
                        <summary style={{ cursor: 'pointer', fontWeight: 700, color: 'var(--ace-emerald, #004B3A)' }}>
                          Show Answer &amp; Explanation
                        </summary>
                        <div style={{ marginTop: '8px', lineHeight: 1.5 }}>
                          {item.correctAnswer ? (
                            <p style={{ margin: '0 0 4px' }}>
                              <strong>Correct Answer:</strong> {item.correctAnswer}
                            </p>
                          ) : (
                            <p style={{ margin: 0, color: 'var(--ace-text-secondary, #475569)' }}>
                              Start the chapter quiz above to unlock the official answer key &amp; step-by-step explanations.
                            </p>
                          )}
                          {item.explanation ? <p style={{ margin: 0 }}>{item.explanation}</p> : null}
                        </div>
                      </details>
                    </article>
                  ))}
                </div>
              </section>
            )}
            {siblingChapters.length > 0 && (
              <section className="ace-card ace-panel" style={{ padding: '22px' }} aria-label={`More ${meta?.name || ''} chapters`}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '12px', flexWrap: 'wrap', marginBottom: '14px' }}>
                  <div>
                    <span className="ace-study-kicker" style={{ color: meta?.accent }}>EXPLORE MORE CHAPTERS</span>
                    <h2 className="ace-study-title" style={{ fontSize: '1.2rem', marginTop: '4px' }}>
                      Other {meta?.name} Chapters
                    </h2>
                  </div>
                  <Link className="ace-btn ace-btn--ghost" to={`/mcqs/${subject}`}>
                    All {meta?.name} Chapters →
                  </Link>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: '10px' }}>
                  {siblingChapters.map((ch) => (
                    <Link
                      key={ch.id}
                      to={`/mcqs/${subject}/${ch.id}`}
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        gap: '10px',
                        padding: '12px 14px',
                        minHeight: '58px',
                        borderRadius: '12px',
                        background: 'var(--ace-bg-elevated, #f8fafc)',
                        border: '1.5px solid rgba(0, 75, 58, 0.16)',
                        textDecoration: 'none',
                        color: 'var(--ace-text-primary, #11161f)',
                        fontSize: '0.9rem',
                        fontWeight: 600,
                      }}
                    >
                      <span
                        title={ch.name}
                        style={{
                          display: '-webkit-box',
                          WebkitLineClamp: 2,
                          WebkitBoxOrient: 'vertical',
                          overflow: 'hidden',
                          lineHeight: 1.35,
                        }}
                      >
                        {ch.name}
                      </span>
                      <span className="ace-badge ace-badge--emerald" style={{ flexShrink: 0 }}>
                        {ch.mcqCount || 0} MCQs
                      </span>
                    </Link>
                  ))}
                </div>
              </section>
            )}
          </div>
        )
      ) : null}
      </>
      )}

      {modal ? (
        <Modal
          title={
            modal.type === 'topic'
              ? modal.topic
                ? 'Edit Topic'
                : 'Add Topic'
              : modal.type === 'review'
                ? 'Edit Review Item'
              : modal.mcq
                ? 'Edit MCQ'
                : modal.reviewItem
                  ? 'Add Review Queue MCQ'
                : 'Add MCQ'
          }
          onClose={() => setModal(null)}
        >
          {modal.type === 'topic' ? (
            <TopicForm key={modal.topic?.id || 'new'} initial={modal.topic} onSubmit={saveTopic} />
          ) : modal.type === 'review' ? (
            <ReviewQueueForm
              key={modal.reviewItem?.id || 'new'}
              initial={modal.reviewItem}
              onSubmit={saveReviewItem}
            />
          ) : (
            <McqForm
              key={modal.mcq?._id || modal.reviewItem?.id || 'new'}
              initial={modal.mcq || modal.reviewItem}
              onSubmit={saveMcq}
              isFlp={isFlp}
            />
          )}
        </Modal>
      ) : null}
      {csvUploadModal && (
        <Modal
          title="📤 Upload Subject CSV for FLP"
          onClose={() => setCsvUploadModal(false)}
        >
          <div style={{ display: 'flex', flexDirection: 'column', gap: '20px', padding: '4px 0' }}>
            <div>
              <label
                htmlFor="csv-target-subject"
                style={{
                  display: 'block',
                  fontSize: '0.82rem',
                  fontWeight: 800,
                  textTransform: 'uppercase',
                  letterSpacing: '0.05em',
                  color: '#c084fc',
                  marginBottom: '8px',
                }}
              >
                Target Subject
              </label>
              <select
                id="csv-target-subject"
                value={csvTargetSubject}
                onChange={(e) => setCsvTargetSubject(e.target.value)}
                style={{
                  width: '100%',
                  padding: '12px 14px',
                  borderRadius: '10px',
                  background: 'rgba(26, 26, 46, 0.95)',
                  color: '#ffffff',
                  border: '1.5px solid rgba(168, 85, 247, 0.35)',
                  fontSize: '0.95rem',
                  fontWeight: 600,
                }}
              >
                {FLP_SUBJECTS.map((s) => (
                  <option key={s} value={s}>{s} ({flpSubjectCounts[s] || 0} existing)</option>
                ))}
              </select>
              <p style={{ fontSize: '0.82rem', color: 'var(--text-secondary, #94a3b8)', marginTop: '6px', marginInline: 0 }}>
                All MCQs in this CSV will be assigned to <strong style={{ color: '#c084fc' }}>{csvTargetSubject}</strong>.
              </p>
            </div>

            <div>
              <label
                style={{
                  display: 'block',
                  fontSize: '0.82rem',
                  fontWeight: 800,
                  textTransform: 'uppercase',
                  letterSpacing: '0.05em',
                  color: '#c084fc',
                  marginBottom: '8px',
                }}
              >
                Upload Mode
              </label>
              <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                <button
                  type="button"
                  className={`btn btn-sm ${csvUploadMode === 'append' ? 'btn-primary' : 'btn-secondary'}`}
                  onClick={() => setCsvUploadMode('append')}
                  style={{
                    padding: '8px 16px',
                    borderRadius: '8px',
                    fontWeight: 700,
                    fontSize: '0.88rem',
                  }}
                >
                  ➕ Append (Add to existing)
                </button>
                <button
                  type="button"
                  className={`btn btn-sm ${csvUploadMode === 'replace' ? 'btn-danger' : 'btn-secondary'}`}
                  onClick={() => setCsvUploadMode('replace')}
                  style={{
                    padding: '8px 16px',
                    borderRadius: '8px',
                    fontWeight: 700,
                    fontSize: '0.88rem',
                    ...(csvUploadMode === 'replace' ? { background: '#ef4444', color: '#ffffff' } : {}),
                  }}
                >
                  🔄 Replace {csvTargetSubject} MCQs
                </button>
              </div>
              <p
                style={{
                  fontSize: '0.82rem',
                  color: csvUploadMode === 'replace' ? '#f87171' : 'var(--text-secondary, #94a3b8)',
                  marginTop: '6px',
                  marginInline: 0,
                  lineHeight: 1.4,
                }}
              >
                {csvUploadMode === 'append'
                  ? `New MCQs will be appended to ${csvTargetSubject}. Existing questions from all subjects are preserved.`
                  : `⚠️ All existing ${csvTargetSubject} MCQs in this paper will be DELETED and replaced with the new CSV.`}
              </p>
            </div>

            <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end', paddingTop: '10px', borderTop: '1px solid rgba(255, 255, 255, 0.08)' }}>
              <button className="btn btn-secondary" type="button" onClick={() => setCsvUploadModal(false)}>
                Cancel
              </button>
              <button
                className="btn btn-primary"
                type="button"
                onClick={() => {
                  if (csvUploadMode === 'replace') {
                    if (!window.confirm(`This will DELETE all existing ${csvTargetSubject} MCQs and replace them with the new CSV. Continue?`)) return
                  }
                  setCsvUploadModal(false)
                  fileRef.current?.click()
                }}
              >
                Choose CSV File &rarr;
              </button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  )
}

function QuizAttempt() {
  const { subject, chapterId } = useParams()
  const [searchParams, setSearchParams] = useSearchParams()
  const navigate = useNavigate()
  const location = useLocation()
  const { user, loading: authLoading, updateUser } = useAuth()
  const meta = subjectById(subject)
  const isPastPapers = subject === 'past-papers' || meta?.name === 'Past Papers'
  const isFlp = subject === 'flps' || subject === 'flp' || meta?.id === 'flps'
  const subjectsParam = searchParams.get('subjects')
  const flpSelectedSubjects = useMemo(() => {
    if (!isFlp || !subjectsParam) return null
    return subjectsParam.split(',').filter(Boolean)
  }, [isFlp, subjectsParam])
  const testPart = isPastPapers ? null : searchParams.get('testPart')
  const topicIdParam = searchParams.get('topicId')
  const modeParam = isPastPapers ? null : searchParams.get('mode')
  const countParam = isPastPapers ? null : searchParams.get('count')
  const isRandom = !isPastPapers && !isFlp && Boolean(modeParam === 'random' || Number(countParam) > 0)
  const chapterAttemptId = [
    chapterId,
    topicIdParam ? `topic-${topicIdParam}` : null,
    testPart ? `part-${testPart}` : null,
    isRandom ? `random-${countParam || 'custom'}` : null,
    isFlp && subjectsParam ? `subjects-${subjectsParam.toLowerCase()}` : null,
  ]
    .filter(Boolean)
    .join('-')
  const testPartQuery = (() => {
    const params = new URLSearchParams()
    if (topicIdParam) params.set('topicId', topicIdParam)
    if (!isPastPapers && !isFlp) {
      if (testPart) params.set('testPart', testPart)
      if (modeParam) params.set('mode', modeParam)
      if (countParam) params.set('count', countParam)
    }
    if (subjectsParam) params.set('subjects', subjectsParam)
    const query = params.toString()
    return query ? `?${query}` : ''
  })()
  const [chapter, setChapter] = useState(null)
  const [mcqs, setMcqs] = useState([])
  const [loading, setLoading] = useState(true)
  const [currentIndex, setCurrentIndex] = useState(0)
  const [answers, setAnswers] = useState({})
  const [skipped, setSkipped] = useState({})
  const [remaining, setRemaining] = useState(0)
  const [quizTiming, setQuizTiming] = useState({
    startedAt: null,
    expiresAt: null,
  })
  const [submitting, setSubmitting] = useState(false)
  const [showQuestionPanel, setShowQuestionPanel] = useState(false)
  const [showExitConfirm, setShowExitConfirm] = useState(false)
  const [reportingMcq, setReportingMcq] = useState(null)
  const currentIndexRef = useRef(0)
  const draftHydratedRef = useRef(false)
  const visitedHistoryRef = useRef([])
  const quizUserKey = useMemo(
    () => user?.email || user?._id || user?.id || 'guest',
    [user?.email, user?._id, user?.id],
  )
  const quizStorageKey = useMemo(() => {
    return `mcq-draft-${quizUserKey}-${subject}-${chapterAttemptId}`
  }, [chapterAttemptId, quizUserKey, subject])

  useEffect(() => {
    currentIndexRef.current = currentIndex
  }, [currentIndex])
  useEffect(() => {
    let alive = true

    const loadQuiz = async () => {
      // Only wait for authLoading on non-random standard tests where we check latest-attempt;
      // Random tests & guest/direct fetches start immediately in parallel!
      if (authLoading && !isRandom && !location.state?.retake) return
      draftHydratedRef.current = false
      setLoading(true)
      try {
        const effectiveRetake = Boolean(location.state?.retake)

        let activeDraft = null
        try {
          activeDraft = JSON.parse(localStorage.getItem(quizStorageKey) || 'null')
          if (!activeDraft && quizUserKey !== 'guest') {
            const guestDraftKey = `mcq-draft-guest-${subject}-${chapterAttemptId}`
            activeDraft = JSON.parse(localStorage.getItem(guestDraftKey) || 'null')
            if (activeDraft) {
              activeDraft.ownerKey = quizUserKey
              localStorage.setItem(quizStorageKey, JSON.stringify(activeDraft))
            }
          }
        } catch {
          activeDraft = null
        }

        // Discard legacy/corrupt random drafts that don't have full locked mcqs or don't match countParam
        if (isRandom && activeDraft && !effectiveRetake) {
          const expectedCount = Number(countParam) > 0 ? Number(countParam) : 0
          const hasValidLockedMcqs =
            Array.isArray(activeDraft.mcqs) &&
            activeDraft.mcqs.length > 0 &&
            (expectedCount === 0 || activeDraft.mcqs.length === expectedCount)
          if (!hasValidLockedMcqs) {
            localStorage.removeItem(quizStorageKey)
            activeDraft = null
          }
        }

        if (effectiveRetake) {
          localStorage.removeItem(quizStorageKey)
          activeDraft = null
        }

        // Consume retake flag from history so future refreshes (F5) don't reset the ongoing test
        if (location.state?.retake) {
          try {
            window.history.replaceState({ ...window.history.state, usr: { ...(location.state || {}), retake: false } }, '')
          } catch {}
        }

        // Fast path: Restore locked Random Practice MCQs directly from activeDraft on refresh (prevents count mismatch & changing MCQs!)
        if (isRandom && activeDraft && Array.isArray(activeDraft.mcqs) && activeDraft.mcqs.length > 0) {
          const lockedMcqs = activeDraft.mcqs
          const lockedIds = new Set(lockedMcqs.map((m) => String(m._id)))
          const savedAnswers = Object.fromEntries(
            Object.entries(activeDraft.answers || {}).filter(([id]) => lockedIds.has(String(id))),
          )
          const savedSkipped = Object.fromEntries(
            Object.entries(activeDraft.skipped || {}).filter(([id]) => lockedIds.has(String(id))),
          )
          const effectiveDefaultRemaining = lockedMcqs.length * 50
          const now = Date.now()
          let remainingTime = effectiveDefaultRemaining
          if (Number.isFinite(Number(activeDraft.remaining))) {
            if (activeDraft.expiresAt && Number(activeDraft.expiresAt) > now) {
              remainingTime = Math.max(0, Math.ceil((Number(activeDraft.expiresAt) - now) / 1000))
            } else {
              remainingTime = Math.max(0, Math.min(effectiveDefaultRemaining, Math.ceil(Number(activeDraft.remaining))))
            }
          }
          const startedAt = activeDraft.startedAt ? Number(activeDraft.startedAt) : now
          const expiresAt = now + remainingTime * 1000
          const restoredIndex = activeDraft.currentIndex !== undefined
            ? Math.max(0, Math.min(Number(activeDraft.currentIndex) || 0, lockedMcqs.length - 1))
            : 0

          setChapter(activeDraft.chapter || { id: chapterId, name: 'Random Practice' })
          setMcqs(lockedMcqs)
          currentIndexRef.current = restoredIndex
          visitedHistoryRef.current = Array.isArray(activeDraft.visitedHistory)
            ? activeDraft.visitedHistory.filter((idx) => Number.isInteger(idx) && idx >= 0 && idx < lockedMcqs.length)
            : []
          setCurrentIndex(restoredIndex)
          setAnswers(savedAnswers)
          setSkipped(savedSkipped)
          setQuizTiming({ startedAt, expiresAt })
          setRemaining(remainingTime)
          draftHydratedRef.current = true
          setLoading(false)
          return
        }

        // If there is NO active draft, check if previous result exists to redirect to result (logged-in users only)
        if (user && !activeDraft) {
          const storedResult = readStoredQuizResult(quizUserKey, subject, chapterAttemptId)
          if (storedResult && !effectiveRetake) {
            navigate(`/mcqs/${subject}/${chapterId}/result${testPartQuery}`, {
              replace: true,
              state: { result: storedResult },
            })
            return
          }
        }

        // Fast path: If preloaded random MCQs were passed from Chapter Hub, initialize or restore instantly!
        if (isRandom && Array.isArray(location.state?.preloadedMcqs) && location.state.preloadedMcqs.length > 0 && !activeDraft) {
          const preloaded = location.state.preloadedMcqs
          const defaultRemaining = preloaded.length * 50
          const now = Date.now()
          setChapter(location.state.chapter || { id: chapterId, name: 'Random Practice' })
          setMcqs(preloaded)
          currentIndexRef.current = 0
          visitedHistoryRef.current = []
          setCurrentIndex(0)
          setAnswers({})
          setSkipped({})
          setQuizTiming({ startedAt: now, expiresAt: now + defaultRemaining * 1000 })
          setRemaining(defaultRemaining)
          draftHydratedRef.current = true
          setLoading(false)
          return
        }

        // On a direct/uncached attempt URL, load questions in parallel with the
        // returning-student lookup instead of creating a two-request waterfall.
        const questionsRequest = API.get(`/mcqs/${subject}/${chapterId}${testPartQuery}`, { skipQueryCache: isRandom || isFlp })
          .catch((error) => ({ loadError: error }))
        if (user && !effectiveRetake && !isRandom && !activeDraft) {
          const previousAttempt = await API.get(`/mcqs/${subject}/${chapterId}/latest-attempt${testPartQuery}`)
          if (!alive) return
          if (previousAttempt.data?.result) {
            const resultPayload = JSON.stringify(previousAttempt.data.result)
            const resultKey = getQuizResultStorageKey(quizUserKey, subject, chapterAttemptId)
            localStorage.setItem(resultKey, resultPayload)
            sessionStorage.setItem(resultKey, resultPayload)
            navigate(`/mcqs/${subject}/${chapterId}/result${testPartQuery}`, {
              replace: true,
              state: { result: previousAttempt.data.result },
            })
            return
          }
        }
        const response = await questionsRequest
        if (response?.loadError) throw response.loadError

        if (!alive || !response) return
        let loadedMcqs = response.data.mcqs || []
        if (isFlp && flpSelectedSubjects && flpSelectedSubjects.length > 0) {
          const allowedLower = new Set(flpSelectedSubjects.map((s) => s.trim().toLowerCase()))
          loadedMcqs = loadedMcqs.filter((m) =>
            allowedLower.has(String(m.subject || 'Biology').trim().toLowerCase())
          )
        }
        if (isRandom && countParam && Number(countParam) > 0 && loadedMcqs.length > Number(countParam) && !activeDraft) {
          loadedMcqs = [...loadedMcqs].sort(() => 0.5 - Math.random()).slice(0, Number(countParam))
        }
        const defaultRemaining = loadedMcqs.length * 50
        // Never search another account's drafts. The exact user-scoped key is the only resumable source.
        let savedDraft = activeDraft
        if (savedDraft?.ownerKey && savedDraft.ownerKey !== quizUserKey) {
          savedDraft = null
        }
        const loadedIds = loadedMcqs.map((mcq) => String(mcq._id))
        const loadedIdSet = new Set(loadedIds)
        const savedIds = Array.isArray(savedDraft?.mcqIds)
          ? savedDraft.mcqIds.map(String)
          : []
        const savedAnswers = Object.fromEntries(
          Object.entries(savedDraft?.answers || {}).filter(([mcqId]) =>
            loadedIdSet.has(String(mcqId)),
          ),
        )
        const savedSkipped = Object.fromEntries(
          Object.entries(savedDraft?.skipped || {}).filter(([mcqId]) =>
            loadedIdSet.has(String(mcqId)),
          ),
        )

        // If savedDraft has mcqIds, preserve the EXACT order (and subset for random practice) from the draft!
        if (savedDraft && savedIds.length > 0) {
          const mcqMap = new Map(loadedMcqs.map((m) => [String(m._id), m]))
          const reordered = savedIds.map((id) => mcqMap.get(String(id))).filter(Boolean)
          if (reordered.length > 0) {
            loadedMcqs = reordered
          }
        }
        const effectiveDefaultRemaining = loadedMcqs.length * 50

        const canRestore = Boolean(
          savedDraft &&
          loadedIds.length > 0 &&
          (
            Number(savedDraft.currentIndex) >= 0 ||
            Object.keys(savedAnswers).length > 0 ||
            Object.values(savedSkipped).some(Boolean) ||
            Number(savedDraft.remaining) > 0 ||
            savedIds.length > 0
          )
        )
        const now = Date.now()
        let remainingTime = effectiveDefaultRemaining
        if (canRestore && Number.isFinite(Number(savedDraft?.remaining))) {
          if (savedDraft?.expiresAt && Number(savedDraft.expiresAt) > now) {
            remainingTime = Math.max(0, Math.ceil((Number(savedDraft.expiresAt) - now) / 1000))
          } else {
            remainingTime = Math.max(0, Math.min(effectiveDefaultRemaining, Math.ceil(Number(savedDraft.remaining))))
          }
        }
        const startedAt = canRestore && savedDraft?.startedAt ? Number(savedDraft.startedAt) : now
        const expiresAt = now + remainingTime * 1000

        setChapter(response.data.chapter)
        setMcqs(loadedMcqs)
        const restoredIndex = canRestore && savedDraft?.currentIndex !== undefined
          ? Math.max(0, Math.min(Number(savedDraft.currentIndex) || 0, loadedMcqs.length - 1))
          : 0
        currentIndexRef.current = restoredIndex
        visitedHistoryRef.current = canRestore && Array.isArray(savedDraft?.visitedHistory)
          ? savedDraft.visitedHistory.filter((idx) => Number.isInteger(idx) && idx >= 0 && idx < loadedMcqs.length)
          : []
        setCurrentIndex(restoredIndex)
        setAnswers(canRestore ? savedAnswers : {})
        setSkipped(canRestore ? savedSkipped : {})
        setQuizTiming({ startedAt, expiresAt })
        setRemaining(remainingTime)
        draftHydratedRef.current = true
      } catch (error) {
        if (alive)
          toast.error(getUserFriendlyErrorMessage(error, 'We could not load the quiz right now.'))
      } finally {
        if (alive && (!authLoading || isRandom || location.state?.retake)) setLoading(false)
      }
    }

    loadQuiz()
    return () => {
      alive = false
    }
  }, [authLoading, chapterAttemptId, chapterId, location.state?.retake, navigate, quizStorageKey, quizUserKey, subject, testPartQuery])

  useEffect(() => {
    if (!draftHydratedRef.current || loading || !mcqs.length) return
    const draft = {
      ownerKey: quizUserKey,
      chapter: isRandom ? chapter : undefined,
      mcqs: isRandom ? mcqs : undefined,
      mcqIds: mcqs.map((mcq) => mcq._id),
      currentIndex,
      visitedHistory: visitedHistoryRef.current,
      answers,
      skipped,
      remaining,
      startedAt: quizTiming.startedAt,
      expiresAt: quizTiming.expiresAt,
      updatedAt: new Date().toISOString(),
    }
    localStorage.setItem(quizStorageKey, JSON.stringify(draft))
  }, [answers, chapter, currentIndex, isRandom, loading, mcqs, quizStorageKey, quizTiming, quizUserKey, remaining, skipped])

  useEffect(() => {
    if (!draftHydratedRef.current || loading || !mcqs.length) return undefined
    const getLiveRemaining = () => (
      quizTiming.expiresAt
        ? Math.max(0, Math.ceil((Number(quizTiming.expiresAt) - Date.now()) / 1000))
        : remaining
    )
    const savePausedDraft = () => {
      if (!draftHydratedRef.current) return
      localStorage.setItem(quizStorageKey, JSON.stringify({
        ownerKey: quizUserKey,
        chapter: isRandom ? chapter : undefined,
        mcqs: isRandom ? mcqs : undefined,
        mcqIds: mcqs.map((mcq) => mcq._id),
        currentIndex: currentIndexRef.current,
        visitedHistory: visitedHistoryRef.current,
        answers,
        skipped,
        remaining: getLiveRemaining(),
        startedAt: quizTiming.startedAt,
        expiresAt: null,
        updatedAt: new Date().toISOString(),
      }))
    }
    const handleVisibilityChange = () => {
      if (document.hidden) {
        savePausedDraft()
        setQuizTiming((timing) => ({ ...timing, expiresAt: null }))
      } else {
        setQuizTiming((timing) => ({ ...timing, expiresAt: timing.expiresAt || Date.now() + remaining * 1000 }))
      }
    }
    document.addEventListener('visibilitychange', handleVisibilityChange)
    window.addEventListener('pagehide', savePausedDraft)
    window.addEventListener('beforeunload', savePausedDraft)
    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange)
      window.removeEventListener('pagehide', savePausedDraft)
      window.removeEventListener('beforeunload', savePausedDraft)
    }
  }, [answers, currentIndex, loading, mcqs, quizStorageKey, quizTiming.expiresAt, quizTiming.startedAt, quizUserKey, remaining, skipped])

  useEffect(() => {
    if (loading || !mcqs.length) return undefined

    // Ensure at least one guard entry exists; user-gesture clicks push per-MCQ entries in navigateToQuestion
    if (!window.history.state?.mcqQuizActive) {
      window.history.pushState({ mcqQuizActive: true, mcqIndex: currentIndexRef.current }, '')
    }

    const handlePopState = () => {
      setShowQuestionPanel(false)
      if (visitedHistoryRef.current.length > 0) {
        const prevIndex = visitedHistoryRef.current.pop()
        currentIndexRef.current = prevIndex
        setCurrentIndex(prevIndex)
        return
      }
      if (currentIndexRef.current > 0) {
        const prevIndex = Math.max(0, currentIndexRef.current - 1)
        currentIndexRef.current = prevIndex
        setCurrentIndex(prevIndex)
        return
      }
      // At Q1 with no earlier MCQ: keep guard alive and ask before exiting
      window.history.pushState({ mcqQuizActive: true, mcqIndex: 0 }, '')
      setShowExitConfirm(true)
    }

    window.addEventListener('popstate', handlePopState)
    return () => {
      window.removeEventListener('popstate', handlePopState)
    }
  }, [loading, mcqs.length])

  const submit = async ({ force = false } = {}) => {
    if (submitting || !mcqs.length) return
    if (!force) {
      const unansweredCount = mcqs.filter(
        (mcq) => answers[mcq._id] === undefined,
      ).length
      const skippedCount = mcqs.filter((mcq) => skipped[mcq._id]).length
      if (unansweredCount > 0 || skippedCount > 0) {
        const confirmed = window.confirm(
          `You have ${unansweredCount} unanswered and ${skippedCount} skipped MCQs. Submit anyway?`
        )
        if (!confirmed) return
      }
    }
    const timeLimitSeconds = mcqs.length * 50
    const startedAt = Number(quizTiming.startedAt)
    const timeSpentSeconds = Math.min(
      timeLimitSeconds,
      Math.max(0, timeLimitSeconds - remaining),
    )
    const submitPayload = {
      answers,
      mcqIds: mcqs.map((m) => String(m._id)),
      isRandom,
      timeLimitSeconds,
      timeSpentSeconds,
      startedAt:
        Number.isFinite(startedAt) && startedAt > 0
          ? new Date(startedAt).toISOString()
          : undefined,
      subjects: flpSelectedSubjects || undefined,
    }

    if (!user) {
      savePendingQuizSubmit(subject, chapterAttemptId, {
        subject,
        chapterId,
        chapterAttemptId,
        testPartQuery,
        quizStorageKey,
        payload: submitPayload,
      })
      toast('Please log in or sign up to submit your test and view your results.', {
        icon: '🔒',
      })
      const resultUrl = `/mcqs/${subject}/${chapterId}/result${testPartQuery}`
      navigate(`/login?next=${encodeURIComponent(resultUrl)}`)
      return
    }

    setSubmitting(true)
    try {
      const res = await API.post(`/mcqs/${subject}/${chapterId}/submit${testPartQuery}`, submitPayload)
      
      if (user) {
        if (res.data?.newStreak !== undefined) {
          updateUser({ currentStreak: res.data.newStreak });
        }
        API.get('/auth/profile', { skipQueryCache: true })
          .then((profileRes) => {
            if (profileRes.data && profileRes.data.user) {
              updateUser(profileRes.data.user);
            }
          })
          .catch((err) => {
            console.error('Could not refresh user profile for streak:', err);
          });
      }
      localStorage.removeItem(quizStorageKey)
      sessionStorage.setItem('pending_social_popup_after_test_submit', '1')
      const resultPayload = JSON.stringify(res.data)
      const resultKey = getQuizResultStorageKey(quizUserKey, subject, chapterAttemptId)
      const legacyResultKey = getLegacyQuizResultStorageKey(subject, chapterAttemptId)
      localStorage.setItem(resultKey, resultPayload)
      sessionStorage.setItem(resultKey, resultPayload)
      sessionStorage.setItem(legacyResultKey, resultPayload)
      startTransition(() => {
        navigate(`/mcqs/${subject}/${chapterId}/result${testPartQuery}`, {
          replace: true,
          state: { result: res.data },
        })
      })
    } catch (error) {
      toast.error(getUserFriendlyErrorMessage(error, 'We could not submit the quiz right now.'))
    } finally {
      setSubmitting(false)
    }
  }

  useEffect(() => {
    if (!showQuestionPanel) return undefined
    const previousOverflow = document.body.style.overflow
    const previousTouchAction = document.body.style.touchAction
    document.body.style.overflow = 'hidden'
    document.body.style.touchAction = 'none'
    return () => {
      document.body.style.overflow = previousOverflow
      document.body.style.touchAction = previousTouchAction
    }
  }, [showQuestionPanel])

  useEffect(() => {
    if (!mcqs.length || submitting || !quizTiming.expiresAt) return undefined
    const tick = () => {
      const nextRemaining = Math.max(
        0,
        Math.ceil((Number(quizTiming.expiresAt) - Date.now()) / 1000),
      )
      setRemaining(nextRemaining)
      if (nextRemaining <= 0) {
        submit({ force: true })
      }
    }
    tick()
    const timer = setInterval(tick, 1000)
    return () => clearInterval(timer)
  }, [mcqs.length, quizTiming.expiresAt, submitting]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!showQuestionPanel || typeof document === 'undefined') return undefined
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = prevOverflow
    }
  }, [showQuestionPanel])

  const current = mcqs[currentIndex]
  const selected = current ? answers[current._id] : undefined
  const mcqDisplayNumberOffset = useMemo(
    () => getMcqDisplayNumberOffset(mcqs),
    [mcqs],
  )
  const minutes = String(Math.floor(remaining / 60)).padStart(2, '0')
  const seconds = String(remaining % 60).padStart(2, '0')

  if (loading) {
    return (
      <div className="workspace-page animate-fade-up">
        <LoadingCard label="Preparing your quiz..." />
      </div>
    )
  }

  if (!current) {
    return (
      <div className="workspace-page">
        <EmptyState
          title="No MCQs available"
          text="This chapter has no published MCQs yet."
          action={
            <Link
              className="btn btn-primary"
              to={`/mcqs/${subject}/${chapterId}${testPartQuery}`}
            >
              Back to MCQs
            </Link>
          }
        />
      </div>
    )
  }

  const selectAnswer = (optionIndex) => {
    setAnswers((currentAnswers) => ({
      ...currentAnswers,
      [current._id]: optionIndex,
    }))
    setSkipped((currentSkipped) => ({
      ...currentSkipped,
      [current._id]: false,
    }))
  }

  const navigateToQuestion = (nextIndex, { recordHistory = true } = {}) => {
    const clamped = Math.max(0, Math.min(mcqs.length - 1, nextIndex))
    if (recordHistory && clamped !== currentIndexRef.current) {
      visitedHistoryRef.current = [...visitedHistoryRef.current.slice(-199), currentIndexRef.current]
      // Push a real user-activated history entry so browser/mobile Back steps back 1 MCQ cleanly
      try {
        window.history.pushState({ mcqQuizActive: true, mcqIndex: clamped }, '')
      } catch {}
    }
    currentIndexRef.current = clamped
    setCurrentIndex(clamped)
  }

  const skipQuestion = () => {
    setSkipped((currentSkipped) => ({ ...currentSkipped, [current._id]: true }))
    setAnswers((currentAnswers) => {
      const nextAnswers = { ...currentAnswers }
      delete nextAnswers[current._id]
      return nextAnswers
    })
    navigateToQuestion(currentIndex + 1)
  }

  const nextQuestion = () => {
    if (answers[current._id] === undefined) {
      setSkipped((currentSkipped) => ({
        ...currentSkipped,
        [current._id]: true,
      }))
    }
    navigateToQuestion(currentIndex + 1)
  }

  const pauseAndExitQuiz = () => {
    localStorage.setItem(quizStorageKey, JSON.stringify({
      ownerKey: quizUserKey,
      mcqIds: mcqs.map((mcq) => mcq._id),
      currentIndex,
      answers,
      skipped,
      remaining,
      startedAt: quizTiming.startedAt,
      expiresAt: null,
      updatedAt: new Date().toISOString(),
    }))
    navigate(`/mcqs/${subject}/${chapterId}${testPartQuery}`)
  }

  const timerStateClass =
    remaining <= 60
      ? 'ace-exam-timer--danger'
      : remaining <= 300
        ? 'ace-exam-timer--warn'
        : ''
  const examProgressPct = Math.round(((currentIndex + 1) / Math.max(1, mcqs.length)) * 100)

  return (
    <div className="ace-exam-page animate-fade-up">
      <div className="ace-card ace-exam-topbar">
        <div className="ace-exam-meta">
          <button className="ace-exam-back" type="button" onClick={pauseAndExitQuiz}>
            <span aria-hidden="true">&#8592;</span>
            {isFlp ? 'Back to FLP' : isPastPapers ? 'Back to past paper' : 'Back to chapter'}
          </button>
          <div className="ace-study-kicker" style={{ color: meta?.accent }}>
            {isFlp ? 'FLP' : meta?.name}: {chapter?.name}
          </div>
          <div className="ace-exam-qcounter">
            <strong>{Object.keys(answers).length}</strong> of {mcqs.length} answered
          </div>
        </div>
        <div className="ace-exam-tools">
          <button
            className="ace-btn ace-btn--glass ace-btn--sm ace-exam-palette-toggle"
            type="button"
            onClick={() => setShowQuestionPanel(true)}
          >
            Questions
          </button>
          <div className={`ace-exam-timer ${timerStateClass}`}>
            <span aria-hidden="true">⏱</span>
            <span>{minutes}:{seconds}</span>
          </div>
        </div>
      </div>

      <div className="ace-exam-progress-bar" aria-hidden="true">
        <div className="ace-exam-progress-fill" style={{ width: `${examProgressPct}%` }} />
      </div>

      <div className="ace-exam-layout">
        <div className="ace-card ace-exam-card">
          <div className="ace-exam-card-head">
            <span className="ace-exam-qcounter">
              Question <strong>{currentIndex + 1}</strong> of {mcqs.length}
            </span>
            <button
              type="button"
              className="ace-exam-report-btn"
              onClick={() => setReportingMcq(current)}
              title="Report issue in this MCQ to subject teacher"
            >
              🚩 Report Issue
            </button>
          </div>

          <div className="ace-exam-stem">
            <MCQRenderer text={current.questionText || current.question} images={mcqQuestionImages(current)} />
          </div>
          {current.needsReview ? (
            <div className="ace-badge ace-badge--gold">Under Review</div>
          ) : null}
          <div className="ace-exam-options">
            {current.options.map((option, index) => (
              <button
                key={`${current._id}-${index}`}
                className={`ace-exam-option ${selected === index ? 'ace-exam-option--selected' : ''}`}
                type="button"
                onClick={() => selectAnswer(index)}
                disabled={current.needsReview}
              >
                <span className="ace-exam-option-letter">
                  {String.fromCharCode(65 + index)}
                </span>
                <div className="ace-exam-option-text">
                  <MCQRenderer text={option.text || option} images={mcqOptionImages(current, option, String.fromCharCode(65 + index))} />
                </div>
              </button>
            ))}
          </div>

          <div className="ace-exam-nav">
            <button
              className="ace-btn ace-btn--ghost ace-btn--sm ace-exam-btn-prev"
              type="button"
              disabled={currentIndex === 0}
              onClick={() => navigateToQuestion(currentIndex - 1)}
            >
              ← Previous
            </button>
            <button
              className="ace-btn ace-btn--ghost ace-btn--sm ace-exam-btn-skip"
              type="button"
              onClick={skipQuestion}
            >
              Skip
            </button>
            <button
              className="ace-btn ace-btn--emerald ace-btn--sm ace-exam-btn-submit"
              type="button"
              onClick={() => submit()}
              disabled={submitting}
            >
              {submitting ? 'Submitting…' : 'Submit Test'}
            </button>
            <button
              className="ace-btn ace-btn--primary ace-btn--sm ace-exam-btn-next"
              type="button"
              disabled={currentIndex === mcqs.length - 1}
              onClick={nextQuestion}
            >
              Next →
            </button>
          </div>
        </div>

        {showQuestionPanel ? (
          <button
            className="ace-exam-backdrop"
            type="button"
            aria-label="Close question list"
            onClick={() => setShowQuestionPanel(false)}
          />
        ) : null}
        <aside
          className={`ace-card ace-exam-palette ${showQuestionPanel ? 'ace-exam-palette--open' : ''}`}
        >
          <div className="ace-exam-palette-head">
            <div>
              <div className="ace-study-kicker">Jump To</div>
              <h3 style={{ margin: '2px 0 0', fontSize: '15px' }}>Question Palette</h3>
            </div>
            <button
              className="ace-exam-palette-close"
              type="button"
              onClick={() => setShowQuestionPanel(false)}
              aria-label="Close question list"
            >
              ×
            </button>
          </div>
          <div className="ace-exam-dots">
            {mcqs.map((mcq, index) => {
              const answered = answers[mcq._id] !== undefined
              const isSkipped = skipped[mcq._id]
              return (
                <button
                  key={mcq._id}
                  className={`ace-exam-dot ${index === currentIndex ? 'ace-exam-dot--active' : ''} ${answered ? 'ace-exam-dot--answered' : ''} ${isSkipped ? 'ace-exam-dot--skipped' : ''}`}
                  type="button"
                  onClick={() => {
                    navigateToQuestion(index)
                    setShowQuestionPanel(false)
                  }}
                >
                  {index + 1}
                </button>
              )
            })}
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', fontSize: '11.5px', color: 'var(--ace-text-muted)' }}>
            <span>● Answered: {Object.keys(answers).length}</span>
            <span>● Skipped: {Object.values(skipped).filter(Boolean).length}</span>
          </div>
        </aside>
      </div>

      {/* Exit Confirmation Modal */}
      {showExitConfirm && (
        <div
          className="report-modal-backdrop"
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(5, 7, 15, 0.88)',
            backdropFilter: 'blur(8px)',
            zIndex: 10000,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '16px',
          }}
        >
          <div
            style={{
              width: '100%',
              maxWidth: '460px',
              backgroundColor: '#121422',
              border: '1.5px solid rgba(239, 68, 68, 0.4)',
              borderRadius: '16px',
              padding: '24px',
              color: '#f8fafc',
              boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.8)',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '12px' }}>
              <span style={{ fontSize: '1.6rem' }}>⚠️</span>
              <h3 style={{ margin: 0, fontSize: '1.2rem', fontWeight: 800, color: '#fca5a5' }}>
                Leave Quiz in Progress?
              </h3>
            </div>
            <p style={{ fontSize: '0.9rem', color: '#cbd5e1', lineHeight: 1.5, margin: '0 0 20px 0' }}>
              Your test is currently active ({Object.keys(answers).length}/{mcqs.length} answered). Leaving now will save your progress so you can resume later.
            </p>
            <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end', flexWrap: 'wrap' }}>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => setShowExitConfirm(false)}
                style={{ padding: '10px 18px', fontWeight: 700 }}
              >
                ▶ Continue Quiz
              </button>
              <button
                type="button"
                className="btn btn-danger"
                onClick={() => {
                  setShowExitConfirm(false)
                  pauseAndExitQuiz()
                }}
                style={{ padding: '10px 18px', fontWeight: 700 }}
              >
                ⏸ Save & Exit
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Report MCQ Modal */}
      {reportingMcq && (
        <ReportMcqModal
          isOpen={Boolean(reportingMcq)}
          onClose={() => setReportingMcq(null)}
          mcq={reportingMcq}
          subjectName={reportingMcq.subject || meta?.name || subject}
          chapterName={chapter?.name || ''}
          topicName={reportingMcq.topic || ''}
        />
      )}
    </div>
  )
}

function QuizResult() {
  const { subject, chapterId } = useParams()
  const [searchParams, setSearchParams] = useSearchParams()
  const location = useLocation()
  const navigate = useNavigate()
  const { user, loading: authLoading, updateUser } = useAuth()
  const meta = location.state?.meta || location.state?.result?.meta
  const isFlp = subject === 'flps' || subject === 'flp' || meta?.id === 'flps'
  const testPart = searchParams.get('testPart')
  const topicIdParam = searchParams.get('topicId')
  const modeParam = searchParams.get('mode')
  const countParam = searchParams.get('count')
  const isRandom = Boolean(modeParam === 'random' || Number(countParam) > 0)
  const chapterAttemptId = [
    chapterId,
    topicIdParam ? `topic-${topicIdParam}` : null,
    testPart ? `part-${testPart}` : null,
    isRandom ? `random-${countParam || 'custom'}` : null,
  ]
    .filter(Boolean)
    .join('-')
  const testPartQuery = (() => {
    const params = new URLSearchParams()
    if (topicIdParam) params.set('topicId', topicIdParam)
    if (testPart) params.set('testPart', testPart)
    if (modeParam) params.set('mode', modeParam)
    if (countParam) params.set('count', countParam)
    const query = params.toString()
    return query ? `?${query}` : ''
  })()
  const quizUserKey = useMemo(
    () => user?.email || user?._id || user?.id || 'guest',
    [user?.email, user?._id, user?.id],
  )
  const [result, setResult] = useState(() => {
    if (location.state?.result) return location.state.result
    if (readPendingQuizSubmit(subject, chapterAttemptId)) return null
    return readStoredQuizResult(quizUserKey, subject, chapterAttemptId)
  })
  const [loadingResult, setLoadingResult] = useState(false)
  const [submitError, setSubmitError] = useState('')
  const pendingSubmitStartedRef = useRef(false)
  const isMountedRef = useRef(true)

  useEffect(() => {
    isMountedRef.current = true
    return () => {
      isMountedRef.current = false
    }
  }, [])

  useEffect(() => {
    if (location.state?.result) {
      setResult(location.state.result)
      setLoadingResult(false)
      return
    }
    if (readPendingQuizSubmit(subject, chapterAttemptId)) {
      return
    }
    const stored = readStoredQuizResult(quizUserKey, subject, chapterAttemptId)
    if (stored) {
      setResult(stored)
      setLoadingResult(false)
    }
  }, [location.state?.result, quizUserKey, subject, chapterAttemptId])

  useEffect(() => {
    if (!user || result || pendingSubmitStartedRef.current) return
    let alive = true
    const pending = readPendingQuizSubmit(subject, chapterAttemptId)

    if (pending?.payload) {
      pendingSubmitStartedRef.current = true
      setLoadingResult(true)
      setSubmitError('')
      API.post(`/mcqs/${subject}/${chapterId}/submit${testPartQuery}`, pending.payload)
        .then((res) => {
          clearPendingQuizSubmit(subject, chapterAttemptId)
          if (pending.quizStorageKey) {
            localStorage.removeItem(pending.quizStorageKey)
          }
          sessionStorage.setItem('pending_social_popup_after_test_submit', '1')
          const resultPayload = JSON.stringify(res.data)
          const resultKey = getQuizResultStorageKey(quizUserKey, subject, chapterAttemptId)
          const legacyResultKey = getLegacyQuizResultStorageKey(subject, chapterAttemptId)
          localStorage.setItem(resultKey, resultPayload)
          sessionStorage.setItem(resultKey, resultPayload)
          sessionStorage.setItem(legacyResultKey, resultPayload)
          if (isMountedRef.current) {
            setResult(res.data)
            setLoadingResult(false)
          }
          // Non-blocking streak/profile refresh so it never cancels or delays result display
          if (res.data?.newStreak !== undefined) {
            updateUser({ currentStreak: res.data.newStreak })
          }
          API.get('/auth/profile', { skipQueryCache: true })
            .then((profileRes) => {
              if (profileRes.data?.user) {
                updateUser(profileRes.data.user)
              }
            })
            .catch(() => {})
        })
        .catch((error) => {
          pendingSubmitStartedRef.current = false
          if (isMountedRef.current) {
            setSubmitError(getUserFriendlyErrorMessage(error, 'We could not submit your test right now.'))
            setLoadingResult(false)
          }
        })
      return
    }

    if (!isRandom) {
      setLoadingResult(true)
      API.get(`/mcqs/${subject}/${chapterId}/latest-attempt${testPartQuery}`)
        .then((res) => {
          if (!alive || !res.data?.result) return
          const resultPayload = JSON.stringify(res.data.result)
          const resultKey = getQuizResultStorageKey(quizUserKey, subject, chapterAttemptId)
          localStorage.setItem(resultKey, resultPayload)
          sessionStorage.setItem(resultKey, resultPayload)
          setResult(res.data.result)
        })
        .catch(() => {})
        .finally(() => {
          if (alive) setLoadingResult(false)
        })
    }

    return () => {
      alive = false
    }
  }, [user, result, subject, chapterId, chapterAttemptId, testPartQuery, quizUserKey, isRandom, updateUser])

  const solveAgain = () => {
    clearStoredQuizResult(quizUserKey, subject, chapterAttemptId)
    navigate(`/mcqs/${subject}/${chapterId}/attempt${testPartQuery}`, {
      replace: true,
      state: { retake: true },
    })
  }
  const [savedStatus, setSavedStatus] = useState({})

  useEffect(() => {
    if (sessionStorage.getItem('pending_social_popup_after_test_submit')) {
      sessionStorage.removeItem('pending_social_popup_after_test_submit')
      const timer = setTimeout(() => {
        openSocialCommunityModal()
      }, 1200)
      return () => clearTimeout(timer)
    }
  }, [])

  useEffect(() => {
    if (!user || !result?.detailed) return
    const ids = result.detailed.map(d => d.mcqId || d.id).filter(Boolean)
    if (!ids.length) return
    API.post('/flashcards/status', { mcqIds: ids }, { skipQueryCache: true })
      .then(res => setSavedStatus(res.data.savedStatus || {}))
      .catch(() => {})
  }, [result, user])

  const toggleFlashcard = (mcqId, subjectName, chapId) => {
    if (!user) {
      toast.info('Create a free account to save questions to your flashcards!')
      return
    }
    API.post('/flashcards/toggle', { mcqId, subject: subjectName, chapterId: chapId }, { skipQueryCache: true })
      .then(res => {
        setSavedStatus(prev => ({ ...prev, [mcqId]: res.data.saved }))
        toast.success(res.data.saved ? 'Saved to Flashcards' : 'Removed from Flashcards')
      })
      .catch(() => toast.error('Could not save flashcard'))
  }

  if (loadingResult) {
    return (
      <div className="workspace-page animate-fade-up">
        <LoadingCard label="Finalizing your test and loading your results..." />
      </div>
    )
  }

  if (!result) {
    return (
      <div className="workspace-page">
        <EmptyState
          title={submitError ? 'Could not load result' : 'Result unavailable'}
          text={submitError || 'Submit a quiz attempt first to view the result page.'}
          action={
            <Link
              className="btn btn-primary"
              to={`/mcqs/${subject}/${chapterId}${testPartQuery}`}
            >
              Back to MCQs
            </Link>
          }
        />
      </div>
    )
  }
  const answerKeyItems = Array.isArray(result.detailed) ? result.detailed : []

  const pct = result.percentage || 0
  const motivation =
    pct >= 80
      ? 'Excellent performance! Keep it up.'
      : pct >= 60
        ? 'Good effort. Review the mistakes below to improve.'
        : 'Keep practicing, and review every explanation carefully.'

  const nextUrl = encodeURIComponent(location.pathname + location.search)

  return (
    <div className="ace-study-page animate-fade-up">
      {!user && (
        <div
          className="ace-card"
          style={{
            padding: '18px 22px',
            borderColor: 'var(--ace-blue-border)',
            background: 'linear-gradient(135deg, rgba(50, 133, 255, 0.14), rgba(24, 214, 163, 0.1))',
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '14px',
          }}
        >
          <div>
            <strong style={{ color: 'var(--ace-emerald)', fontSize: '1rem' }}>🎉 Test Completed as Guest!</strong>
            <p className="ace-study-sub" style={{ marginTop: '4px' }}>
              Log in or create a free account to save your scores, track your streak, and access 10,000+ MDCAT MCQs.
            </p>
          </div>
          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'center' }}>
            <Link to={`/login?next=${nextUrl}`} className="ace-btn ace-btn--ghost ace-btn--sm">
              Log In
            </Link>
            <Link to={`/register?next=${nextUrl}`} className="ace-btn ace-btn--emerald ace-btn--sm">
              Save My Score (Free Sign Up)
            </Link>
          </div>
        </div>
      )}

      <section className="ace-card ace-result-hero">
        <div className="ace-result-score-ring">
          <strong>{result.percentage}%</strong>
          <span>{result.score}/{result.totalQuestions}</span>
        </div>
        <div className="ace-study-banner-copy">
          <div className="ace-study-kicker">
            <span className="ace-result-trophy" aria-hidden="true">🏆</span>{' '}
            <Link to={`/mcqs/${subject}`} style={{ color: 'inherit', textDecoration: 'underline', textUnderlineOffset: '3px' }}>
              {result.subject}
            </Link>
            {' > '}
            <Link to={`/mcqs/${subject}/${chapterId}${testPartQuery}`} style={{ color: 'inherit', textDecoration: 'underline', textUnderlineOffset: '3px' }}>
              {result.chapter?.name}
            </Link>
          </div>
          <h1 className="ace-study-title">Test Completed!</h1>
          <p className="ace-study-sub">{motivation}</p>
        </div>
        <div className="ace-study-actions">
          <button
            className="ace-btn ace-btn--emerald ace-btn--pill"
            type="button"
            onClick={solveAgain}
          >
            Solve Again
          </button>
          <button
            className="ace-btn ace-btn--glass ace-btn--pill"
            type="button"
            onClick={() => navigate(`/mcqs/${subject}/${chapterId}${testPartQuery}`)}
          >
            Back to MCQs
          </button>
        </div>
      </section>

      <div className="ace-result-stats">
        <div className="ace-card ace-result-stat">
          <span>Total MCQs</span>
          <strong>{result.totalQuestions}</strong>
        </div>
        <div className="ace-card ace-result-stat">
          <span>Correct</span>
          <strong style={{ color: 'var(--ace-emerald)' }}>{result.correct}</strong>
        </div>
        <div className="ace-card ace-result-stat">
          <span>Wrong</span>
          <strong style={{ color: 'var(--ace-coral)' }}>{result.wrong}</strong>
        </div>
        <div className="ace-card ace-result-stat">
          <span>Skipped</span>
          <strong style={{ color: 'var(--ace-gold)' }}>{result.skipped}</strong>
        </div>
        <div className="ace-card ace-result-stat">
          <span>Score</span>
          <strong>{result.score}/{result.totalQuestions}</strong>
        </div>
        <div className="ace-card ace-result-stat">
          <span>Percentage</span>
          <strong style={{ color: 'var(--ace-emerald)' }}>{result.percentage}%</strong>
        </div>
      </div>

      {isFlp && result.subjectBreakdown && (
        <section className="ace-card" style={{ padding: '22px', display: 'grid', gap: '14px' }}>
          <div>
            <span className="ace-study-kicker">FLP Breakdown</span>
            <h3 className="ace-study-title" style={{ fontSize: '1.15rem' }}>Subject-Wise Performance</h3>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))', gap: '12px' }}>
            {FLP_SUBJECTS.map((subj) => {
              const data = result.subjectBreakdown[subj]
              if (!data || data.total === 0) return null
              const scorePct = data.percentage ?? Math.round((data.correct / data.total) * 100)
              const barColor = scorePct >= 70 ? 'var(--ace-emerald)' : scorePct >= 50 ? 'var(--ace-gold)' : 'var(--ace-coral)'
              return (
                <div
                  key={subj}
                  style={{
                    padding: '14px',
                    borderRadius: 'var(--ace-radius-md)',
                    background: 'var(--ace-bg-elevated)',
                    border: '1px solid var(--ace-border)',
                    display: 'grid',
                    gap: '8px',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={{ fontWeight: 700, fontSize: '0.92rem', color: 'var(--ace-text-primary)' }}>{subj}</span>
                    <strong style={{ fontSize: '1rem', color: barColor }}>{scorePct}%</strong>
                  </div>
                  <div style={{ display: 'flex', gap: '12px', fontSize: '0.8rem', color: 'var(--ace-text-muted)' }}>
                    <span>✓ {data.correct}</span>
                    <span>✕ {data.wrong}</span>
                    <span>○ {data.skipped}</span>
                    <span style={{ marginLeft: 'auto', fontWeight: 700, color: 'var(--ace-text-secondary)' }}>{data.correct}/{data.total}</span>
                  </div>
                  <div style={{ height: '6px', borderRadius: '999px', background: 'var(--ace-bg-input)', overflow: 'hidden' }}>
                    <div style={{ height: '100%', width: `${scorePct}%`, borderRadius: '999px', background: barColor }} />
                  </div>
                </div>
              )
            })}
          </div>
        </section>
      )}

      <ReviewSection title="Answer Key & Explanations" items={answerKeyItems} savedStatus={savedStatus} toggleFlashcard={toggleFlashcard} subjectName={subject} chapterId={chapterId} />
    </div>
  )
}

function ReviewSection({ title, items, savedStatus, toggleFlashcard, subjectName, chapterId }) {
  const wrongCount = useMemo(() => items.filter((item) => item.skipped || !item.isCorrect).length, [items])
  const correctCount = useMemo(() => items.filter((item) => item.isCorrect && !item.skipped).length, [items])
  const skippedCount = useMemo(() => items.filter((item) => item.skipped).length, [items])

  // Default to showing wrong answers only if student has mistakes!
  const [activeFilter, setActiveFilter] = useState(() => (wrongCount > 0 ? 'wrong' : 'all'))
  const [expandedExplanations, setExpandedExplanations] = useState({})
  const [allExpanded, setAllExpanded] = useState(false)
  const [reportingItem, setReportingItem] = useState(null)

  const toggleExplanation = (mcqId) => {
    setExpandedExplanations((prev) => ({
      ...prev,
      [mcqId]: !prev[mcqId],
    }))
  }

  const toggleExpandAll = () => {
    if (allExpanded) {
      setExpandedExplanations({})
      setAllExpanded(false)
    } else {
      const next = {}
      items.forEach((item) => {
        next[String(item.mcqId || item.id)] = true
      })
      setExpandedExplanations(next)
      setAllExpanded(true)
    }
  }

  const filteredItems = useMemo(() => {
    if (activeFilter === 'wrong') {
      return items.filter((item) => item.skipped || !item.isCorrect)
    }
    if (activeFilter === 'correct') {
      return items.filter((item) => item.isCorrect && !item.skipped)
    }
    if (activeFilter === 'skipped') {
      return items.filter((item) => item.skipped)
    }
    return items
  }, [activeFilter, items])

  return (
    <div style={{ display: 'grid', gap: '16px' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '10px' }}>
        <h2 className="ace-study-title" style={{ fontSize: '1.2rem' }}>{title}</h2>
        <span style={{ color: 'rgba(255, 255, 255, 0.88)', fontSize: '13px', fontWeight: 600 }}>
          Showing {filteredItems.length} of {items.length} questions
        </span>
      </div>

      {/* Top Filter Bar */}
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
            All ({items.length})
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

      {filteredItems.length === 0 ? (
        <div className="ace-card" style={{ textAlign: 'center', padding: '36px 20px', display: 'grid', justifyItems: 'center', gap: '10px' }}>
          {activeFilter === 'wrong' ? (
            <>
              <span className="ace-badge ace-badge--emerald">Perfect Score</span>
              <h3 style={{ margin: 0, color: 'var(--ace-emerald)' }}>No Wrong Answers</h3>
              <p className="ace-study-sub">You answered every question correctly in this test!</p>
              <button type="button" className="ace-btn ace-btn--emerald ace-btn--sm" onClick={() => setActiveFilter('all')}>
                View All Questions ({items.length})
              </button>
            </>
          ) : (
            <p className="ace-study-sub">No questions match this filter.</p>
          )}
        </div>
      ) : null}

      {filteredItems.map((item) => {
        const itemId = String(item.mcqId || item.id)
        const isExpanded = Boolean(expandedExplanations[itemId])
        const qNum = item.originalQuestionNumber || item.questionNumber || (items.indexOf(item) + 1)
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
                  onClick={() => toggleFlashcard(itemId, subjectName, chapterId)}
                  className="ace-btn ace-btn--ghost ace-btn--sm"
                  title="Save to Flashcards"
                >
                  {savedStatus[itemId] ? '★ Saved' : '☆ Save'}
                </button>
                <button
                  type="button"
                  onClick={() => setReportingItem(item)}
                  className="ace-exam-report-btn"
                  title="Report issue in this MCQ to subject teacher"
                >
                  🚩 Report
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
                      <MCQRenderer text={option.text || option} images={mcqOptionImages(item, option, letter)} />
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

      {reportingItem && (
        <ReportMcqModal
          isOpen={Boolean(reportingItem)}
          onClose={() => setReportingItem(null)}
          mcq={reportingItem}
          subjectName={reportingItem.subject || subjectName || ''}
          chapterName={chapterId || ''}
          topicName={reportingItem.topic || ''}
        />
      )}
    </div>
  )
}

export { CourseSelection, ChapterList, McqList, QuizAttempt, QuizResult }

export default CourseSelection








