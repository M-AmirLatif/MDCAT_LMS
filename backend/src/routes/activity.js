const express = require('express')
const { optionalProtect } = require('../middlewares/auth')
const { logActivity } = require('../utils/activityLogger')

const router = express.Router()

const ALLOWED_CATEGORIES = new Set([
  'page_view',
  'heartbeat',
  'mcq_practice',
  'lecture',
  'flashcard',
])

const ALLOWED_ACTIONS = new Set([
  'page_visit',
  'time_spent',
  'quiz_start',
  'quiz_submit',
  'explanation_view',
  'lecture_view',
  'flashcard_open',
])

// Public/optional-auth endpoint to record page visits and active time spent
router.post('/track', optionalProtect, (req, res) => {
  const body = req.body && typeof req.body === 'object' ? req.body : {}
  const category = ALLOWED_CATEGORIES.has(body.category) ? body.category : 'page_view'
  const action = ALLOWED_ACTIONS.has(body.action) ? body.action : 'page_visit'
  const path = String(body.path || '').trim()

  if (!path && category === 'page_view') {
    return res.status(204).end()
  }

  logActivity({
    req,
    user: req.user || null,
    visitorId: body.visitorId,
    sessionId: body.sessionId,
    category,
    action,
    path,
    pageTitle: body.pageTitle || '',
    durationSeconds: Number(body.durationSeconds) || 0,
    mcqsSolved: Number(body.mcqsSolved) || 0,
    details: body.details || (category === 'page_view' ? `Visited ${path}` : `Spent ${Number(body.durationSeconds) || 0}s on ${path || 'site'}`),
    meta: body.meta && typeof body.meta === 'object' ? body.meta : null,
  })

  return res.status(204).end()
})

module.exports = router
