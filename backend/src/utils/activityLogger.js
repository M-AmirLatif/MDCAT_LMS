const ActivityEvent = require('../models/ActivityEvent')

const normalizeRole = (user) => {
  const raw = String(user?.role?.name || user?.role || '').trim().toLowerCase()
  if (raw === 'superadmin' || raw === 'admin') return 'admin'
  if (raw === 'teacher') return 'teacher'
  if (raw === 'student') return 'student'
  return 'guest'
}

const getClientIp = (req) => {
  if (!req) return ''
  const cf = req.headers?.['cf-connecting-ip']
  if (cf) return String(cf).trim()
  const forwarded = req.headers?.['x-forwarded-for']
  if (forwarded) return String(forwarded).split(',')[0].trim()
  return String(req.ip || req.socket?.remoteAddress || '').trim()
}

const formatUserName = (user) => {
  if (!user) return ''
  const full = `${user.firstName || ''} ${user.lastName || ''}`.trim()
  return full || user.email || ''
}

/**
 * Fire-and-forget activity logger. Never throws or blocks the caller.
 */
const logActivity = ({
  req = null,
  user = null,
  visitorId = '',
  sessionId = '',
  category,
  action,
  path = '',
  pageTitle = '',
  durationSeconds = 0,
  mcqsSolved = 0,
  details = '',
  meta = null,
}) => {
  try {
    const activeUser = user || req?.user || null
    const role = activeUser ? normalizeRole(activeUser) : 'guest'
    const safeDuration = Math.min(Math.max(Number(durationSeconds) || 0, 0), 3600)
    const safeMcqs = Math.max(Number(mcqsSolved) || 0, 0)

    ActivityEvent.create({
      userId: activeUser?._id || activeUser?.id || null,
      visitorId: String(visitorId || req?.headers?.['x-visitor-id'] || '').slice(0, 120),
      sessionId: String(sessionId || req?.headers?.['x-session-id'] || '').slice(0, 120),
      role,
      userName: formatUserName(activeUser),
      userEmail: String(activeUser?.email || '').toLowerCase(),
      category,
      action: String(action || '').slice(0, 100),
      path: String(path || '').slice(0, 300),
      pageTitle: String(pageTitle || '').slice(0, 200),
      durationSeconds: safeDuration,
      mcqsSolved: safeMcqs,
      details: String(details || '').slice(0, 500),
      meta: meta || null,
      ip: getClientIp(req),
      userAgent: String(req?.headers?.['user-agent'] || '').slice(0, 300),
    }).catch(() => {})
  } catch {
    // Never let telemetry break application flows
  }
}

const describeMutation = (req) => {
  const method = req.method
  const fullPath = `${req.baseUrl || ''}${req.path || ''}`
  const p = req.path || ''

  if (fullPath.includes('/mcqs')) {
    if (p.includes('/upload-csv')) return { category: 'teacher_action', action: 'mcq_csv_upload', details: `Uploaded CSV MCQs in ${req.params?.subject || ''} (${req.params?.chapterId || ''})` }
    if (p.includes('/review-queue') && p.endsWith('/approve')) return { category: 'teacher_action', action: 'review_approve', details: `Approved CSV review MCQ in ${req.params?.subject || ''}` }
    if (p.includes('/review-queue') && method === 'PUT') return { category: 'teacher_action', action: 'review_update', details: `Edited CSV review MCQ in ${req.params?.subject || ''}` }
    if (p.includes('/review-queue') && method === 'DELETE') return { category: 'teacher_action', action: 'review_delete', details: `Deleted CSV review MCQ in ${req.params?.subject || ''}` }
    if (p.includes('/topics') && method === 'POST') return { category: 'teacher_action', action: 'topic_create', details: `Created topic "${req.body?.name || ''}" in ${req.params?.subject || ''}` }
    if (p.includes('/topics') && method === 'PUT') return { category: 'teacher_action', action: 'topic_update', details: `Updated topic in ${req.params?.subject || ''}` }
    if (p.includes('/topics') && method === 'DELETE') return { category: 'teacher_action', action: 'topic_delete', details: `Deleted topic in ${req.params?.subject || ''}` }
    if (p.includes('/chapters') && method === 'POST') return { category: 'teacher_action', action: 'chapter_create', details: `Created chapter "${req.body?.name || ''}" in ${req.params?.subject || ''}` }
    if (p.includes('/chapters') && method === 'PUT') return { category: 'teacher_action', action: 'chapter_update', details: `Updated chapter in ${req.params?.subject || ''}` }
    if (p.includes('/chapters') && method === 'DELETE') return { category: 'teacher_action', action: 'chapter_delete', details: `Deleted chapter in ${req.params?.subject || ''}` }
    if (method === 'POST' && req.params?.chapterId) return { category: 'teacher_action', action: 'mcq_create', details: `Added MCQ in ${req.params?.subject || ''} (${req.params?.chapterId})` }
    if (method === 'PUT') return { category: 'teacher_action', action: 'mcq_update', details: `Updated MCQ ${req.params?.id || ''}` }
    if (method === 'DELETE') return { category: 'teacher_action', action: 'mcq_delete', details: `Deleted MCQ ${req.params?.id || ''}` }
  }

  if (fullPath.includes('/lectures')) {
    return { category: 'teacher_action', action: `lecture_${method.toLowerCase()}`, details: `${method} lecture ${req.body?.title || req.params?.id || ''}`.trim() }
  }
  if (fullPath.includes('/assignments')) {
    return { category: 'teacher_action', action: `assignment_${method.toLowerCase()}`, details: `${method} assignment ${req.body?.title || req.params?.id || ''}`.trim() }
  }
  if (fullPath.includes('/live-sessions')) {
    return { category: 'teacher_action', action: `live_session_${method.toLowerCase()}`, details: `${method} live session ${req.body?.title || req.params?.id || ''}`.trim() }
  }
  if (fullPath.includes('/reports')) {
    const role = normalizeRole(req.user)
    return {
      category: role === 'teacher' || role === 'admin' ? 'teacher_action' : 'report',
      action: method === 'POST' ? 'mcq_report_submit' : 'mcq_report_update',
      details: method === 'POST' ? 'Reported an MCQ issue' : `Updated MCQ report (${req.body?.status || req.params?.id || ''})`,
    }
  }
  if (fullPath.includes('/flashcards')) {
    return { category: 'flashcard', action: p.includes('review') ? 'flashcard_review' : 'flashcard_toggle', details: `Flashcard ${p.replace('/', '') || 'action'}` }
  }
  if (fullPath.includes('/admin')) {
    return { category: 'admin_action', action: `admin_${method.toLowerCase()}`, details: `Admin ${method} ${fullPath}` }
  }

  return null
}

/**
 * Express middleware that logs successful mutations for teachers, students, and admins.
 */
const auditMutationMiddleware = (req, res, next) => {
  if (!['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method)) return next()
  // Skip telemetry, quiz submits (logged with exact score/count in controller), and auth (logged in authController)
  const fullPath = `${req.baseUrl || ''}${req.path || ''}`
  if (
    fullPath.startsWith('/api/activity') ||
    fullPath.startsWith('/api/auth') ||
    fullPath.endsWith('/submit')
  ) {
    return next()
  }

  res.on('finish', () => {
    if (res.statusCode >= 400 || !req.user) return
    const info = describeMutation(req)
    if (!info) return
    logActivity({
      req,
      user: req.user,
      category: info.category,
      action: info.action,
      path: fullPath,
      details: info.details,
      meta: {
        method: req.method,
        subject: req.params?.subject || undefined,
        chapterId: req.params?.chapterId || undefined,
      },
    })
  })

  return next()
}

module.exports = {
  logActivity,
  auditMutationMiddleware,
}
