const mongoose = require('mongoose')

const activityEventSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
      index: true,
    },
    visitorId: {
      type: String,
      default: '',
      index: true,
    },
    sessionId: {
      type: String,
      default: '',
      index: true,
    },
    role: {
      type: String,
      enum: ['guest', 'student', 'teacher', 'admin'],
      default: 'guest',
      index: true,
    },
    userName: {
      type: String,
      default: '',
      trim: true,
    },
    userEmail: {
      type: String,
      default: '',
      trim: true,
      lowercase: true,
    },
    category: {
      type: String,
      enum: [
        'page_view',
        'heartbeat',
        'auth',
        'mcq_practice',
        'teacher_action',
        'flashcard',
        'lecture',
        'report',
        'profile',
        'admin_action',
      ],
      required: true,
      index: true,
    },
    action: {
      type: String,
      required: true,
      trim: true,
      index: true,
    },
    path: {
      type: String,
      default: '',
      trim: true,
      index: true,
    },
    pageTitle: {
      type: String,
      default: '',
      trim: true,
    },
    durationSeconds: {
      type: Number,
      default: 0,
      min: 0,
      max: 3600,
    },
    mcqsSolved: {
      type: Number,
      default: 0,
      min: 0,
    },
    details: {
      type: String,
      default: '',
      trim: true,
    },
    meta: {
      type: mongoose.Schema.Types.Mixed,
      default: null,
    },
    ip: {
      type: String,
      default: '',
    },
    userAgent: {
      type: String,
      default: '',
    },
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
  }
)

activityEventSchema.index({ createdAt: -1 })
activityEventSchema.index({ role: 1, createdAt: -1 })
activityEventSchema.index({ category: 1, createdAt: -1 })
activityEventSchema.index({ userId: 1, createdAt: -1 })
activityEventSchema.index({ visitorId: 1, createdAt: -1 })
// Auto-expire raw granular events after 90 days to keep database size bounded
activityEventSchema.index({ createdAt: 1 }, { expireAfterSeconds: 90 * 24 * 60 * 60 })

module.exports = mongoose.model('ActivityEvent', activityEventSchema)
