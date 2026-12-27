const mongoose = require('mongoose')

const courseSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Please provide course name'],
      trim: true,
    },
    description: {
      type: String,
      required: [true, 'Please provide course description'],
    },
    slug: {
      type: String,
      unique: true,
      lowercase: true,
    },
    category: {
      type: String,
      enum: ['Biology', 'Chemistry', 'Physics', 'English', 'Logical Reasoning', 'Past Papers', 'FLPs', 'Full Length Papers'],
      required: true,
    },
    subject: {
      type: String,
      enum: ['Biology', 'Chemistry', 'Physics', 'English', 'Logical Reasoning', 'Past Papers', 'FLPs', 'Full Length Papers'],
      default: function subjectDefault() {
        return this.category
      },
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    enrolledStudents: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
      },
    ],
    topics: [
      {
        name: {
          type: String,
          required: true,
        },
        description: String,
      },
    ],
    chapters: [
      {
        id: String,
        name: {
          type: String,
          required: true,
        },
        description: String,
        topics: [
          {
            id: String,
            name: {
              type: String,
              required: true,
            },
            description: String,
          },
        ],
        reviewQueue: [
          {
            id: String,
            row: Number,
            questionNumber: {
              type: String,
              default: null,
            },
            originalQuestionNumber: {
              type: String,
              default: null,
            },
            originalQuestionNumberSort: {
              type: Number,
              default: null,
            },
            csvRowIndex: {
              type: Number,
              default: null,
            },
            importBatchId: {
              type: mongoose.Schema.Types.ObjectId,
              ref: 'ImportBatch',
              default: null,
            },
            importStatus: {
              type: String,
              enum: ['imported', 'review', 'pending', 'fixed', 'rejected'],
              default: 'review',
            },
            validationErrors: {
              type: [String],
              default: [],
            },
            topicId: {
              type: String,
              default: null,
            },
            topicName: {
              type: String,
              default: null,
            },
            reason: String,
            question: String,
            optionA: String,
            optionB: String,
            optionC: String,
            optionD: String,
            correctAnswer: String,
            explanation: String,
            rawRow: [String],
            createdAt: {
              type: Date,
              default: Date.now,
            },
          },
        ],
      },
    ],
    price: {
      type: Number,
      default: 0, // 0 means free
    },
    isFree: {
      type: Boolean,
      default: true,
    },
    thumbnail: {
      type: String,
      default: null,
    },
    isPublished: {
      type: Boolean,
      default: false,
    },
  },
  { timestamps: true },
)

// Auto-generate slug from name
courseSchema.pre('save', function (next) {
  if (!this.slug) {
    this.slug = this.name.toLowerCase().replace(/\s+/g, '-')
  }
  next()
})

// ==================== INDEXES ====================
courseSchema.index({ category: 1, isPublished: 1 })
courseSchema.index({ createdBy: 1 })
courseSchema.index({ name: 'text', description: 'text' })

module.exports = mongoose.model('Course', courseSchema)
