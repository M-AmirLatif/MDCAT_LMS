const mongoose = require('mongoose')
const User = require('../models/User')
const ActivityEvent = require('../models/ActivityEvent')
const Course = require('../models/Course')
const Role = require('../models/Role')
const PaymentRequest = require('../models/PaymentRequest')
const TestSession = require('../models/TestSession')
const MCQ = require('../models/MCQ')
const {
  normalizeSubject,
  normalizeSubjects,
  getTeacherSubjects,
} = require('../utils/teacherSubjects')
const { invalidateAuthUserCache } = require('../middlewares/auth')
const { invalidateMcqReadCache } = require('./mcqController')

const normalizeString = (value) =>
  typeof value === 'string' ? value.trim() : ''

const normalizeEmail = (value) => normalizeString(value).toLowerCase()

const isValidEmail = (value) => {
  const emailRegex = /^\w+([\.-]?\w+)*@\w+([\.-]?\w+)*(\.\w{2,3})+$/
  return emailRegex.test(value)
}

const normalizeRoleName = (value) =>
  String(value || '').toLowerCase() === 'superadmin' ? 'admin' : String(value || '').toLowerCase()

const VALID_SUBSCRIPTION_PLANS = ['free', 'monthly', 'quarterly', 'premium', 'enterprise']
const VALID_SUBSCRIPTION_STATUSES = ['none', 'pending', 'active', 'expired', 'cancelled']
const VALID_ACCESS_STATUSES = ['active', 'restricted', 'expired']

const normalizeEnumValue = (value, allowedValues) => {
  const normalized = String(value || '').trim().toLowerCase()
  return allowedValues.includes(normalized) ? normalized : ''
}

const parseOptionalDate = (value) => {
  if (value === '' || value === null || typeof value === 'undefined') return null
  const parsed = new Date(value)
  return Number.isNaN(parsed.getTime()) ? 'invalid' : parsed
}

const serializeTeacherRequest = (teacher) => ({
  _id: teacher._id,
  firstName: teacher.firstName,
  lastName: teacher.lastName,
  email: teacher.email,
  status: teacher.status || 'active',
  assignedSubject: teacher.assignedSubject || null,
  assignedSubjects: getTeacherSubjects(teacher),
  approvedBy: teacher.approvedBy || null,
  approvedAt: teacher.approvedAt || null,
  rejectedAt: teacher.rejectedAt || null,
  rejectionReason: teacher.rejectionReason || '',
  createdAt: teacher.createdAt,
})

const buildUserMetrics = async (userIds) => {
  if (!userIds.length) return new Map()

  const [testMetrics, paymentMetrics] = await Promise.all([
    TestSession.aggregate([
      { $match: { studentId: { $in: userIds } } },
      {
        $group: {
          _id: '$studentId',
          totalTests: { $sum: 1 },
          lastAttemptAt: { $max: '$submittedAt' },
          averageScore: { $avg: '$percentage' },
        },
      },
    ]),
    PaymentRequest.aggregate([
      { $match: { studentId: { $in: userIds } } },
      {
        $group: {
          _id: '$studentId',
          totalPayments: { $sum: 1 },
          completedPayments: {
            $sum: { $cond: [{ $eq: ['$status', 'approved'] }, 1, 0] },
          },
          totalPaidAmount: {
            $sum: { $cond: [{ $eq: ['$status', 'approved'] }, '$amount', 0] },
          },
          latestPaymentStatus: { $last: '$status' },
        },
      },
    ]),
  ])

  const metrics = new Map()
  testMetrics.forEach((item) => {
    metrics.set(String(item._id), {
      totalTests: item.totalTests || 0,
      lastAttemptAt: item.lastAttemptAt || null,
      averageScore: Math.round(item.averageScore || 0),
    })
  })

  paymentMetrics.forEach((item) => {
    const current = metrics.get(String(item._id)) || {
      totalTests: 0,
      lastAttemptAt: null,
      averageScore: 0,
    }
    metrics.set(String(item._id), {
      ...current,
      totalPayments: item.totalPayments || 0,
      completedPayments: item.completedPayments || 0,
      totalPaidAmount: item.totalPaidAmount || 0,
      latestPaymentStatus: item.latestPaymentStatus || 'none',
    })
  })

  return metrics
}

const serializeUser = (user, metrics = {}) => ({
  ...user,
  role: normalizeRoleName(user.role?.name),
  subscriptionPlan: user.subscriptionPlan || 'free',
  subscriptionStatus: user.subscriptionStatus || 'none',
  subscriptionStartDate: user.subscriptionStartDate || null,
  subscriptionEndDate: user.subscriptionEndDate || null,
  status: user.status || 'active',
  assignedSubject: user.assignedSubject || null,
  assignedSubjects: getTeacherSubjects(user),
  approvedAt: user.approvedAt || null,
  rejectedAt: user.rejectedAt || null,
  rejectionReason: user.rejectionReason || '',
  accessStatus: user.accessStatus || 'active',
  metrics: {
    totalTests: metrics.totalTests || 0,
    lastAttemptAt: metrics.lastAttemptAt || null,
    averageScore: metrics.averageScore || 0,
    totalPayments: metrics.totalPayments || 0,
    completedPayments: metrics.completedPayments || 0,
    totalPaidAmount: metrics.totalPaidAmount || 0,
    latestPaymentStatus: metrics.latestPaymentStatus || 'none',
  },
})

// ==================== CREATE USER (Admin/Superadmin) ====================
exports.createUser = async (req, res) => {
  try {
    const firstName = normalizeString(req.body.firstName)
    const lastName = normalizeString(req.body.lastName)
    const email = normalizeEmail(req.body.email)
    const password = req.body.password
    const roleInput = normalizeString(req.body.role)
    const role = roleInput ? normalizeRoleName(roleInput) : 'teacher'
    const assignedSubjects = normalizeSubjects((req.body || {}).assignedSubjects, (req.body || {}).subjectIds, (req.body || {}).assignedSubject, (req.body || {}).subjectId)
    const assignedSubject = assignedSubjects[0] || ''

    if (!firstName || !lastName || !email || !password) {
      return res
        .status(400)
        .json({ error: 'Please provide all required fields' })
    }

    if (!isValidEmail(email)) {
      return res.status(400).json({ error: 'Please provide a valid email' })
    }

    if (password.length < 6) {
      return res
        .status(400)
        .json({ error: 'Password must be at least 6 characters' })
    }

    if (role === 'student') {
      return res
        .status(400)
        .json({ error: 'Students must self-register.' })
    }

    const requesterRole = normalizeRoleName(req.user.role?.name)
    const allowedRoles = ['teacher', 'admin']

    if (!allowedRoles.includes(role)) {
      return res.status(403).json({ error: 'Not authorized for this role' })
    }

    if (role === 'teacher' && !assignedSubjects.length) {
      return res.status(400).json({ error: 'Teacher account requires at least one assigned subject' })
    }

    const existingUser = await User.findOne({ email })
    if (existingUser) {
      return res.status(400).json({ error: 'Email already in use' })
    }

    const roleDoc = await Role.findOne({ name: role })
    if (!roleDoc) {
      return res.status(500).json({ error: 'Role not configured in the system' })
    }

    const user = await User.create({
      firstName,
      lastName,
      email,
      password,
      role: roleDoc._id,
      isEmailVerified: true,
      isActive: true,
      status: 'active',
      assignedSubject: role === 'teacher' ? assignedSubject : null,
      assignedSubjects: role === 'teacher' ? assignedSubjects : [],
      approvedBy: req.user.id,
      approvedAt: new Date(),
    })

    res.status(201).json({
      success: true,
      message: 'User created successfully',
      user: {
        id: user._id,
        firstName: user.firstName,
        lastName: user.lastName,
        email: user.email,
        role: normalizeRoleName(roleDoc.name),
        roleId: roleDoc._id,
        isActive: user.isActive,
        status: user.status,
        assignedSubject: user.assignedSubject,
        assignedSubjects: getTeacherSubjects(user),
      },
    })
  } catch (error) {
    res.status(500).json({ error: error.stack || error.message })
  }
}

// ==================== GET ALL USERS (Admin) ====================
exports.getAllUsers = async (req, res) => {
  try {
    const filter = {}
    const search = normalizeString(req.query.search)
    const requestedRole = normalizeRoleName(req.query.role)

    if (search) {
      filter.$or = [
        { firstName: { $regex: search, $options: 'i' } },
        { lastName: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } },
      ]
    }

    if (requestedRole) {
      const roleDoc = await Role.findOne({ name: requestedRole }).select('_id')
      if (!roleDoc) {
        return res.status(200).json({
          success: true,
          count: 0,
          users: [],
          page: 1,
          limit: 50,
          total: 0,
          totalPages: 0,
        })
      }
      filter.role = roleDoc._id
    }

    const page = Math.max(1, parseInt(req.query.page, 10) || 1)
    const limit = Math.min(200, Math.max(1, parseInt(req.query.limit, 10) || 50))
    const skip = (page - 1) * limit

    const [users, total] = await Promise.all([
      User.find(filter)
        .select('-password')
        .populate('role', 'name')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      User.countDocuments(filter),
    ])

    const userMetrics = await buildUserMetrics(users.map((user) => user._id))

    res.status(200).json({
      success: true,
      count: users.length,
      users: users.map((user) => serializeUser(user, userMetrics.get(String(user._id)))),
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    })
  } catch (error) {
    res.status(500).json({ error: error.stack || error.message })
  }
}

// ==================== UPDATE USER (Admin) ====================
exports.updateUser = async (req, res) => {
  try {
    const {
      role,
      isActive,
      subscriptionPlan,
      subscriptionStatus,
      subscriptionStartDate,
      subscriptionEndDate,
      accessStatus,
      status,
      assignedSubject,
      assignedSubjects,
      rejectionReason,
    } = req.body

    const user = await User.findById(req.params.userId).populate('role', 'name')
    if (!user) {
      return res.status(404).json({ error: 'User not found' })
    }

    if (String(user._id) === String(req.user.id)) {
      if (role && String(role).toLowerCase() !== user.role?.name) {
        return res
          .status(400)
          .json({ error: 'You cannot change your own role' })
      }
      if (typeof isActive === 'boolean' && isActive === false) {
        return res
          .status(400)
          .json({ error: 'You cannot deactivate your own account' })
      }
    }

    if (role) {
      const roleDoc = await Role.findOne({ name: normalizeRoleName(role) })
      if (!roleDoc) {
        return res.status(400).json({ error: 'Invalid role' })
      }
      user.role = roleDoc._id
    }

    if (typeof subscriptionPlan !== 'undefined') {
      const normalizedPlan = normalizeEnumValue(subscriptionPlan, VALID_SUBSCRIPTION_PLANS)
      if (!normalizedPlan) {
        return res.status(400).json({ error: 'Invalid subscription plan' })
      }
      user.subscriptionPlan = normalizedPlan
    }

    if (typeof subscriptionStatus !== 'undefined') {
      const normalizedStatus = normalizeEnumValue(subscriptionStatus, VALID_SUBSCRIPTION_STATUSES)
      if (!normalizedStatus) {
        return res.status(400).json({ error: 'Invalid subscription status' })
      }
      user.subscriptionStatus = normalizedStatus
    }

    if (typeof accessStatus !== 'undefined') {
      const normalizedAccessStatus = normalizeEnumValue(accessStatus, VALID_ACCESS_STATUSES)
      if (!normalizedAccessStatus) {
        return res.status(400).json({ error: 'Invalid access status' })
      }
      user.accessStatus = normalizedAccessStatus
    }

    if (typeof status !== 'undefined') {
      const normalizedStatus = normalizeEnumValue(status, ['active', 'pending', 'rejected', 'restricted'])
      if (!normalizedStatus) {
        return res.status(400).json({ error: 'Invalid account status' })
      }
      user.status = normalizedStatus
      if (normalizedStatus === 'active' && !user.approvedAt) {
        user.approvedAt = new Date()
        user.approvedBy = req.user.id
      }
      if (normalizedStatus === 'rejected' || normalizedStatus === 'restricted') {
        user.rejectedAt = new Date()
        user.rejectionReason = normalizeString(rejectionReason)
      }
    }

    if (typeof assignedSubject !== 'undefined') {
      const normalizedSubject = assignedSubject ? normalizeSubject(assignedSubject) : ''
      if (assignedSubject && !normalizedSubject) {
        return res.status(400).json({ error: 'Invalid assigned subject' })
      }
      user.assignedSubject = normalizedSubject || null
      user.assignedSubjects = normalizedSubject ? [normalizedSubject] : []
    }

    if (typeof assignedSubjects !== 'undefined') {
      const normalizedSubjects = normalizeSubjects(assignedSubjects)
      if (Array.isArray(assignedSubjects) && assignedSubjects.length && !normalizedSubjects.length) {
        return res.status(400).json({ error: 'Invalid assigned subjects' })
      }
      user.assignedSubjects = normalizedSubjects
      user.assignedSubject = normalizedSubjects[0] || null
    }

    if (typeof subscriptionStartDate !== 'undefined') {
      const parsedStartDate = parseOptionalDate(subscriptionStartDate)
      if (parsedStartDate === 'invalid') {
        return res.status(400).json({ error: 'Invalid subscription start date' })
      }
      user.subscriptionStartDate = parsedStartDate
    }

    if (typeof subscriptionEndDate !== 'undefined') {
      const parsedEndDate = parseOptionalDate(subscriptionEndDate)
      if (parsedEndDate === 'invalid') {
        return res.status(400).json({ error: 'Invalid subscription end date' })
      }
      user.subscriptionEndDate = parsedEndDate
    }

    if (typeof isActive === 'boolean') {
      user.isActive = isActive
    }

    if (
      user.subscriptionStartDate &&
      user.subscriptionEndDate &&
      user.subscriptionStartDate > user.subscriptionEndDate
    ) {
      return res.status(400).json({ error: 'Subscription end date must be after the start date' })
    }

    await user.save()

    const updated = await User.findById(user._id)
      .select('-password')
      .populate('role', 'name')
      .lean()

    const userMetrics = await buildUserMetrics([user._id])

    res.status(200).json({
      success: true,
      message: 'User updated successfully',
      user: serializeUser(updated, userMetrics.get(String(user._id))),
    })
  } catch (error) {
    res.status(500).json({ error: error.stack || error.message })
  }
}

// ==================== DEACTIVATE USER (Admin) ====================
exports.deactivateUser = async (req, res) => {
  try {
    if (String(req.params.userId) === String(req.user.id)) {
      return res
        .status(400)
        .json({ error: 'You cannot deactivate your own account' })
    }

    const target = await User.findById(req.params.userId).populate('role', 'name')
    if (!target) {
      return res.status(404).json({ error: 'User not found' })
    }

    const user = await User.findByIdAndUpdate(
      req.params.userId,
      { isActive: false },
      { new: true },
    )
      .select('-password')
      .populate('role', 'name')

    if (!user) {
      return res.status(404).json({ error: 'User not found' })
    }

    res.status(200).json({
      success: true,
      message: 'User deactivated successfully',
      user: {
        ...user.toObject(),
        role: normalizeRoleName(user.role?.name),
      },
    })
  } catch (error) {
    res.status(500).json({ error: error.stack || error.message })
  }
}

// ==================== GET ALL COURSES (Admin) ====================
exports.getAllCoursesAdmin = async (req, res) => {
  try {
    const courses = await Course.find()
      .populate('createdBy', 'firstName lastName email')
      .lean()
      .sort({ createdAt: -1 })

    const coursesWithCounts = courses.map((course) => ({
      ...course,
      enrolledCount: course.enrolledStudents
        ? course.enrolledStudents.length
        : 0,
      enrolledStudents: undefined,
    }))

    res.status(200).json({
      success: true,
      count: coursesWithCounts.length,
      courses: coursesWithCounts,
    })
  } catch (error) {
    res.status(500).json({ error: error.stack || error.message })
  }
}

// ==================== ADMIN OVERVIEW ====================
exports.getAdminOverview = async (req, res) => {
  try {
    const [studentRole, teacherRole, totalCourses, totalMcqs, totalAttempts, roleCounts, paymentSummary, chapterSummary] = await Promise.all([
      Role.findOne({ name: 'student' }).select('_id').lean(),
      Role.findOne({ name: 'teacher' }).select('_id').lean(),
      Course.countDocuments(),
      MCQ.countDocuments(),
      TestSession.countDocuments(),
      Role.aggregate([
        {
          $lookup: {
            from: 'users',
            localField: '_id',
            foreignField: 'role',
            as: 'users',
          },
        },
        {
          $project: {
            name: 1,
            total: { $size: '$users' },
            active: {
              $size: {
                $filter: {
                  input: '$users',
                  as: 'user',
                  cond: { $eq: ['$$user.isActive', true] },
                },
              },
            },
          },
        },
      ]),
      PaymentRequest.aggregate([
        {
          $facet: {
            totals: [
              {
                $group: {
                  _id: '$status',
                  count: { $sum: 1 },
                  amount: { $sum: '$amount' },
                },
              },
            ],
            currentMonthRevenue: [
              {
                $match: {
                  status: 'approved',
                  approvedAt: {
                    $gte: new Date(new Date().getFullYear(), new Date().getMonth(), 1),
                  },
                },
              },
              {
                $group: {
                  _id: null,
                  amount: { $sum: '$amount' },
                },
              },
            ],
          },
        },
      ]),
      Course.aggregate([
        {
          $project: {
            chapterCount: { $size: { $ifNull: ['$chapters', []] } },
          },
        },
        {
          $group: {
            _id: null,
            totalChapters: { $sum: '$chapterCount' },
          },
        },
      ]),
    ])

    const studentRoleId = studentRole?._id || null
    const teacherRoleId = teacherRole?._id || null
    const now = new Date()
    const weekAhead = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)

    const [activeSubscriptions, expiringSoon, restrictedStudents, recentStudents] = await Promise.all([
      studentRoleId
        ? User.countDocuments({
            role: studentRoleId,
            $or: [
              { 'subscriptions.endDate': { $gte: now } },
              { subscriptionStatus: 'active' },
              { subscriptionEndDate: { $gte: now } },
            ],
          })
        : 0,
      studentRoleId
        ? User.countDocuments({
            role: studentRoleId,
            $or: [
              { 'subscriptions.endDate': { $gte: now, $lte: weekAhead } },
              { subscriptionEndDate: { $gte: now, $lte: weekAhead } },
            ],
          })
        : 0,
      studentRoleId
        ? User.countDocuments({
            role: studentRoleId,
            $or: [{ accessStatus: { $in: ['restricted', 'expired'] } }, { isActive: false }],
          })
        : 0,
      studentRoleId
        ? User.find({ role: studentRoleId })
            .select('firstName lastName email isActive subscriptionPlan subscriptionStatus subscriptionEndDate accessStatus createdAt')
            .populate('role', 'name')
            .sort({ createdAt: -1 })
            .limit(5)
            .lean()
        : [],
    ])

    const recentStudentMetrics = await buildUserMetrics(recentStudents.map((student) => student._id))
    const roleSummary = new Map(roleCounts.map((item) => [item.name, item]))
    const paymentTotals = new Map((paymentSummary[0]?.totals || []).map((item) => [item._id, item]))

    res.status(200).json({
      success: true,
      metrics: {
        totalStudents: roleSummary.get('student')?.total || 0,
        activeStudents: roleSummary.get('student')?.active || 0,
        totalTeachers: roleSummary.get('teacher')?.total || 0,
        activeTeachers: roleSummary.get('teacher')?.active || 0,
        totalCourses,
        totalMcqs,
        totalAttempts,
        totalChapters: chapterSummary[0]?.totalChapters || 0,
        activeSubscriptions,
        expiringSoon,
        restrictedStudents,
        pendingPayments: paymentTotals.get('pending')?.count || 0,
        completedPayments: paymentTotals.get('approved')?.count || 0,
        monthlyRevenue: paymentSummary[0]?.currentMonthRevenue?.[0]?.amount || 0,
      },
      recentStudents: recentStudents.map((student) =>
        serializeUser(student, recentStudentMetrics.get(String(student._id)))),
    })
  } catch (error) {
    res.status(500).json({ error: error.stack || error.message })
  }
}

// ==================== TEACHER APPROVAL QUEUE ====================
exports.getPendingTeachers = async (req, res) => {
  try {
    const teacherRole = await Role.findOne({ name: 'teacher' }).select('_id').lean()
    if (!teacherRole) {
      return res.status(200).json({ success: true, count: 0, teachers: [] })
    }

    const teachers = await User.find({ role: teacherRole._id, status: 'pending' })
      .select('firstName lastName email status assignedSubject assignedSubjects createdAt')
      .sort({ createdAt: -1 })
      .lean()

    res.status(200).json({
      success: true,
      count: teachers.length,
      teachers: teachers.map(serializeTeacherRequest),
    })
  } catch (error) {
    res.status(500).json({ error: error.stack || error.message })
  }
}

exports.getAllTeachersForApproval = async (req, res) => {
  try {
    const teacherRole = await Role.findOne({ name: 'teacher' }).select('_id').lean()
    if (!teacherRole) {
      return res.status(200).json({ success: true, count: 0, teachers: [] })
    }

    const status = normalizeString(req.query.status).toLowerCase()
    const filter = { role: teacherRole._id }
    if (['active', 'pending', 'rejected', 'restricted'].includes(status)) filter.status = status

    const teachers = await User.find(filter)
      .select('firstName lastName email status assignedSubject assignedSubjects approvedBy approvedAt rejectedAt rejectionReason createdAt')
      .populate('approvedBy', 'firstName lastName email')
      .sort({ createdAt: -1 })
      .lean()

    res.status(200).json({
      success: true,
      count: teachers.length,
      teachers: teachers.map(serializeTeacherRequest),
    })
  } catch (error) {
    res.status(500).json({ error: error.stack || error.message })
  }
}

exports.approveTeacher = async (req, res) => {
    try {
      const teacherRole = await Role.findOne({ name: 'teacher' }).select('_id').lean()
      const teacher = teacherRole
        ? await User.findOne({ _id: req.params.id, role: teacherRole._id })
        : null

      if (!teacher) return res.status(404).json({ error: 'Teacher request not found' })

      const assignedSubjects = normalizeSubjects((req.body || {}).assignedSubjects, (req.body || {}).subjectIds, (req.body || {}).assignedSubject, teacher.assignedSubjects, teacher.assignedSubject)
      if (!assignedSubjects.length) {
        return res.status(400).json({ error: 'Teacher must have at least one valid assigned subject' })
      }

      teacher.status = 'active'
      teacher.isActive = true
      teacher.assignedSubject = assignedSubjects[0]
      teacher.assignedSubjects = assignedSubjects
      teacher.approvedBy = req.user._id || req.user.id
      teacher.approvedAt = new Date()
      teacher.rejectedAt = null
      teacher.rejectionReason = ''
      await teacher.save()
      invalidateAuthUserCache(teacher._id)
      invalidateMcqReadCache()

      res.status(200).json({
        success: true,
        message: 'Teacher approved',
        teacher: serializeTeacherRequest(teacher.toObject()),
      })
    } catch (error) {
      try {
        require('fs').writeFileSync('C:/Users/user/.gemini/antigravity/brain/87583f55-b9b2-4dbc-9fc3-b6517ce7a8a3/error_log.txt', String(error.stack || error.message));
      } catch(e) {}
    res.status(500).json({ error: error.stack || error.message })
  }
}

exports.rejectTeacher = async (req, res) => {
  try {
    const teacherRole = await Role.findOne({ name: 'teacher' }).select('_id').lean()
    const teacher = teacherRole
      ? await User.findOne({ _id: req.params.id, role: teacherRole._id })
      : null

    if (!teacher) return res.status(404).json({ error: 'Teacher request not found' })

    teacher.status = 'rejected'
    teacher.isActive = true
    teacher.rejectedAt = new Date()
    teacher.rejectionReason = normalizeString((req.body || {}).rejectionReason || (req.body || {}).reason)
    await teacher.save()
    invalidateAuthUserCache(teacher._id)
    invalidateMcqReadCache()

    res.status(200).json({
      success: true,
      message: 'Teacher rejected',
      teacher: serializeTeacherRequest(teacher.toObject()),
    })
  } catch (error) {
    res.status(500).json({ error: error.stack || error.message })
  }
}

exports.restrictTeacher = async (req, res) => {
  try {
    const teacherRole = await Role.findOne({ name: 'teacher' }).select('_id').lean()
    const teacher = teacherRole
      ? await User.findOne({ _id: req.params.id, role: teacherRole._id })
      : null

    if (!teacher) return res.status(404).json({ error: 'Teacher not found' })

    teacher.status = 'restricted'
    teacher.isActive = true
    teacher.rejectedAt = new Date()
    teacher.rejectionReason = normalizeString((req.body || {}).restrictionReason || (req.body || {}).reason)
    await teacher.save()
    invalidateAuthUserCache(teacher._id)
    invalidateMcqReadCache()

    res.status(200).json({
      success: true,
      message: 'Teacher restricted',
      teacher: serializeTeacherRequest(teacher.toObject()),
    })
  } catch (error) {
    res.status(500).json({ error: error.stack || error.message })
  }
}

exports.deleteTeacher = async (req, res) => {
  try {
    const teacherRole = await Role.findOne({ name: 'teacher' }).select('_id').lean()
    const teacher = teacherRole
      ? await User.findOne({ _id: req.params.id, role: teacherRole._id })
      : null

    if (!teacher) return res.status(404).json({ error: 'Teacher not found' })

    if (!['restricted', 'rejected'].includes(teacher.status)) {
      return res.status(400).json({ error: 'Restrict the teacher before removing them.' })
    }

    await User.deleteOne({ _id: teacher._id })
    invalidateAuthUserCache(teacher._id)
    invalidateMcqReadCache()

    res.status(200).json({
      success: true,
      message: 'Teacher removed. If they register again with the same email, they will require admin approval.',
    })
  } catch (error) {
    res.status(500).json({ error: error.stack || error.message })
  }
}

exports.updateTeacherSubjects = async (req, res) => {
  try {
    const teacherRole = await Role.findOne({ name: 'teacher' }).select('_id').lean()
    const teacher = teacherRole
      ? await User.findOne({ _id: req.params.id, role: teacherRole._id })
      : null

    if (!teacher) return res.status(404).json({ error: 'Teacher not found' })

    const assignedSubjects = normalizeSubjects(
      (req.body || {}).assignedSubjects,
      (req.body || {}).subjectIds,
      (req.body || {}).assignedSubject,
    )
    if (!assignedSubjects.length) {
      return res.status(400).json({ error: 'Please select at least one subject for this teacher' })
    }

    teacher.assignedSubjects = assignedSubjects
    teacher.assignedSubject = assignedSubjects[0]
    await teacher.save()

    invalidateAuthUserCache(teacher._id)
    invalidateMcqReadCache()

    res.status(200).json({
      success: true,
      message: 'Teacher subject access updated',
      teacher: serializeTeacherRequest(teacher.toObject()),
    })
  } catch (error) {
    res.status(500).json({ error: error.stack || error.message })
  }
}

// ==================== STUDENT ACTIVITY & AUDIT TRACKER ====================
exports.getStudentActivity = async (req, res) => {
  try {
    const { studentId, subject, dateRange = 'all', search = '', page = 1, limit = 50 } = req.query
    const pageNum = Math.max(1, parseInt(page, 10) || 1)
    const limitNum = Math.min(200, Math.max(1, parseInt(limit, 10) || 50))
    const skip = (pageNum - 1) * limitNum

    const studentRole = await Role.findOne({ name: 'student' }).select('_id').lean()
    const studentRoleId = studentRole?._id || null

    // Date range boundaries
    const now = new Date()
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate())
    const startOfYesterday = new Date(startOfToday.getTime() - 24 * 60 * 60 * 1000)
    const sevenDaysAgo = new Date(startOfToday.getTime() - 7 * 24 * 60 * 60 * 1000)
    const thirtyDaysAgo = new Date(startOfToday.getTime() - 30 * 24 * 60 * 60 * 1000)

    // Calculate High-level Summary Metrics
    const [
      activeStudentsTodayCount,
      activeStudentsWeekCount,
      testsTodayCount,
      totalRegisteredStudents,
      registeredTodayCount,
    ] = await Promise.all([
      TestSession.distinct('studentId', { submittedAt: { $gte: startOfToday } }).then((ids) => ids.length),
      TestSession.distinct('studentId', { submittedAt: { $gte: sevenDaysAgo } }).then((ids) => ids.length),
      TestSession.countDocuments({ submittedAt: { $gte: startOfToday } }),
      studentRoleId ? User.countDocuments({ role: studentRoleId }) : 0,
      studentRoleId ? User.countDocuments({ role: studentRoleId, createdAt: { $gte: startOfToday } }) : 0,
    ])

    // Build Match filter for activities
    const matchFilter = {}

    if (studentId && mongoose.Types.ObjectId.isValid(studentId)) {
      matchFilter.studentId = new mongoose.Types.ObjectId(studentId)
    }

    if (subject && subject !== 'all') {
      const isFlp = subject.toLowerCase() === 'flps' || subject.toLowerCase() === 'flp'
      const isPastPaper = subject.toLowerCase() === 'past-papers' || subject.toLowerCase() === 'past papers'
      if (isFlp) {
        matchFilter.$or = [{ subject: 'FLPs' }, { subject: /flp/i }]
      } else if (isPastPaper) {
        matchFilter.$or = [{ subject: 'Past Papers' }, { subject: /past paper/i }]
      } else {
        matchFilter.subject = new RegExp(`^${subject}$`, 'i')
      }
    }

    if (dateRange === 'today') {
      matchFilter.submittedAt = { $gte: startOfToday }
    } else if (dateRange === 'yesterday') {
      matchFilter.submittedAt = { $gte: startOfYesterday, $lt: startOfToday }
    } else if (dateRange === '7d') {
      matchFilter.submittedAt = { $gte: sevenDaysAgo }
    } else if (dateRange === '30d') {
      matchFilter.submittedAt = { $gte: thirtyDaysAgo }
    }

    // Handle search query if present
    if (search && search.trim()) {
      const searchRegex = new RegExp(search.trim(), 'i')
      const matchingUsers = await User.find({
        $or: [
          { firstName: searchRegex },
          { lastName: searchRegex },
          { email: searchRegex },
        ],
      }).select('_id').lean()

      const matchingUserIds = matchingUsers.map((u) => u._id)
      matchFilter.$or = [
        { studentId: { $in: matchingUserIds } },
        { chapterName: searchRegex },
        { topic: searchRegex },
        { subject: searchRegex },
      ]
    }

    const [total, sessions] = await Promise.all([
      TestSession.countDocuments(matchFilter),
      TestSession.find(matchFilter)
        .populate('studentId', 'firstName lastName email createdAt')
        .sort({ submittedAt: -1, createdAt: -1 })
        .skip(skip)
        .limit(limitNum)
        .lean(),
    ])

    const activities = sessions.map((session) => {
      const student = session.studentId && typeof session.studentId === 'object' ? session.studentId : null
      const studentName = student
        ? `${student.firstName || ''} ${student.lastName || ''}`.trim() || student.email || 'Student'
        : 'Student'
      const studentEmail = student?.email || 'N/A'
      const studentCreatedAt = student?.createdAt || null
      const studentIdStr = student ? String(student._id) : String(session.studentId || '')
      const finalScore = (session.finalScore && session.finalScore > 0)
        ? session.finalScore
        : (session.score ?? 0)

      return {
        _id: String(session._id),
        id: String(session._id),
        studentId: studentIdStr,
        student: {
          _id: studentIdStr,
          firstName: student?.firstName || '',
          lastName: student?.lastName || '',
          name: studentName,
          email: studentEmail,
          createdAt: studentCreatedAt,
        },
        studentName,
        studentEmail,
        studentCreatedAt,
        subject: session.subject || 'General Practice',
        chapterId: session.chapterId || '',
        chapterName: session.chapterName || session.topic || 'Practice Test',
        totalQuestions: session.totalQuestions || 0,
        score: finalScore,
        finalScore,
        percentage: session.percentage || 0,
        accuracy: session.percentage || 0,
        timeSpentSeconds: session.timeSpentSeconds || null,
        submittedAt: session.submittedAt || session.createdAt,
        timestamp: session.submittedAt || session.createdAt,
      }
    })

    res.status(200).json({
      success: true,
      stats: {
        activeStudentsToday: activeStudentsTodayCount,
        activeStudentsWeek: activeStudentsWeekCount,
        testsToday: testsTodayCount,
        totalRegistered: totalRegisteredStudents,
        registeredToday: registeredTodayCount,
      },
      metrics: {
        activeStudentsToday: activeStudentsTodayCount,
        activeStudentsWeek: activeStudentsWeekCount,
        testsToday: testsTodayCount,
        totalRegistered: totalRegisteredStudents,
        registeredToday: registeredTodayCount,
      },
      activities,
      pagination: {
        total,
        page: pageNum,
        limit: limitNum,
        pages: Math.ceil(total / limitNum) || 1,
      },
    })
  } catch (error) {
    res.status(500).json({ error: error.stack || error.message })
  }
}

exports.getStudentDetailActivity = async (req, res) => {
  try {
    const { studentId } = req.params
    if (!mongoose.Types.ObjectId.isValid(studentId)) {
      return res.status(400).json({ error: 'Invalid student ID' })
    }

    const [student, sessions] = await Promise.all([
      User.findById(studentId)
        .select('firstName lastName email phone isActive subscriptionPlan subscriptionStatus subscriptionEndDate accessStatus createdAt lastActiveAt currentStreak badges')
        .populate('role', 'name')
        .lean(),
      TestSession.find({ studentId })
        .sort({ submittedAt: -1, createdAt: -1 })
        .limit(200)
        .lean(),
    ])

    if (!student) {
      return res.status(404).json({ error: 'Student not found' })
    }

    const totalTests = sessions.length
    const totalScore = sessions.reduce((sum, s) => sum + (s.finalScore ?? s.score ?? 0), 0)
    const totalQuestions = sessions.reduce((sum, s) => sum + (s.totalQuestions || 0), 0)
    const overallAccuracy = totalQuestions > 0 ? Math.round((totalScore / totalQuestions) * 100) : 0
    const bestPercentage = sessions.reduce((max, s) => Math.max(max, s.percentage || 0), 0)

    // Subject breakdown
    const subjectStats = {}
    sessions.forEach((s) => {
      const subj = s.subject || 'Other'
      if (!subjectStats[subj]) {
        subjectStats[subj] = { attempts: 0, questions: 0, score: 0 }
      }
      subjectStats[subj].attempts += 1
      subjectStats[subj].questions += s.totalQuestions || 0
      subjectStats[subj].score += s.finalScore ?? s.score ?? 0
    })

    const subjectBreakdown = Object.entries(subjectStats).map(([name, stats]) => ({
      name,
      attempts: stats.attempts,
      accuracy: stats.questions > 0 ? Math.round((stats.score / stats.questions) * 100) : 0,
    }))

    const studentName = `${student.firstName || ''} ${student.lastName || ''}`.trim() || student.email || 'Student'
    const formattedSessions = sessions.map((s) => ({
      _id: String(s._id),
      id: String(s._id),
      subject: s.subject || 'Practice',
      chapterId: s.chapterId || '',
      chapterName: s.chapterName || s.topic || 'Practice Test',
      totalQuestions: s.totalQuestions || 0,
      score: s.finalScore ?? s.score ?? 0,
      finalScore: s.finalScore ?? s.score ?? 0,
      percentage: s.percentage || 0,
      timeSpentSeconds: s.timeSpentSeconds || null,
      submittedAt: s.submittedAt || s.createdAt,
    }))

    res.status(200).json({
      success: true,
      student: {
        ...student,
        name: studentName,
        role: student.role?.name || 'student',
      },
      metrics: {
        totalTests,
        totalQuestions,
        totalScore,
        overallAccuracy,
        avgPercentage: overallAccuracy,
        bestPercentage,
        registeredAt: student.createdAt,
        lastAttemptAt: sessions[0]?.submittedAt || null,
        subjectBreakdown,
      },
      summary: {
        totalTests,
        totalQuestions,
        totalScore,
        overallAccuracy,
        avgPercentage: overallAccuracy,
        bestPercentage,
        registeredAt: student.createdAt,
        lastAttemptAt: sessions[0]?.submittedAt || null,
        subjectBreakdown,
      },
      history: formattedSessions,
      sessions: formattedSessions,
    })
  } catch (error) {
    res.status(500).json({ error: error.stack || error.message })
  }
}

// ==================== COMPREHENSIVE SITE & TEACHER ACTIVITY ANALYTICS ====================
const PKT_OFFSET_MS = 5 * 60 * 60 * 1000

const getPktDayBounds = (daysAgo = 0) => {
  const nowPkt = new Date(Date.now() + PKT_OFFSET_MS)
  const y = nowPkt.getUTCFullYear()
  const m = nowPkt.getUTCMonth()
  const d = nowPkt.getUTCDate() - daysAgo
  const startUtc = new Date(Date.UTC(y, m, d) - PKT_OFFSET_MS)
  const endUtc = new Date(Date.UTC(y, m, d + 1) - PKT_OFFSET_MS)
  return { startUtc, endUtc }
}

const buildRangeMatch = (range) => {
  if (range === 'today') {
    const { startUtc } = getPktDayBounds(0)
    return { $gte: startUtc }
  }
  if (range === 'yesterday') {
    const { startUtc, endUtc } = getPktDayBounds(1)
    return { $gte: startUtc, $lt: endUtc }
  }
  if (range === '7d') {
    const { startUtc } = getPktDayBounds(6)
    return { $gte: startUtc }
  }
  if (range === '30d') {
    const { startUtc } = getPktDayBounds(29)
    return { $gte: startUtc }
  }
  return null
}

const distinctEntityExpr = {
  $cond: [
    { $ne: ['$userId', null] },
    { $concat: ['u:', { $toString: '$userId' }] },
    { $cond: [{ $ne: ['$visitorId', ''] }, { $concat: ['v:', '$visitorId'] }, { $concat: ['ip:', '$ip'] }] },
  ],
}

exports.getSiteActivityAnalytics = async (req, res) => {
  try {
    const range = String(req.query.range || 'today')
    const granularity = ['day', 'week', 'month'].includes(req.query.granularity)
      ? req.query.granularity
      : 'day'
    const roleFilter = String(req.query.role || 'all')
    const categoryFilter = String(req.query.category || 'all')
    const search = normalizeString(req.query.search)
    const page = Math.max(parseInt(req.query.page, 10) || 1, 1)
    const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 30, 1), 100)
    const skip = (page - 1) * limit

    const createdAtFilter = buildRangeMatch(range)
    const baseMatch = {}
    if (createdAtFilter) baseMatch.createdAt = createdAtFilter
    if (roleFilter !== 'all') baseMatch.role = roleFilter
    if (categoryFilter !== 'all') baseMatch.category = categoryFilter
    if (search) {
      const regex = new RegExp(search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i')
      baseMatch.$or = [
        { userName: regex },
        { userEmail: regex },
        { path: regex },
        { action: regex },
        { details: regex },
      ]
    }

    const { startUtc: todayStart } = getPktDayBounds(0)
    const { startUtc: yesterdayStart, endUtc: yesterdayEnd } = getPktDayBounds(1)
    const { startUtc: weekStart } = getPktDayBounds(6)
    const { startUtc: monthStart } = getPktDayBounds(29)

    const dateFormat =
      granularity === 'month' ? '%Y-%m' : granularity === 'week' ? '%G-W%V' : '%Y-%m-%d'

    const countDistinctInWindow = async (dateFilter) => {
      const resArr = await ActivityEvent.aggregate([
        { $match: { createdAt: dateFilter } },
        { $group: { _id: distinctEntityExpr } },
        { $count: 'count' },
      ])
      return resArr[0]?.count || 0
    }

    const [
      distinctToday,
      distinctYesterday,
      distinctWeek,
      distinctMonth,
      distinctTotal,
      summaryAgg,
      timelineAgg,
      topPagesAgg,
      userSummariesAgg,
      events,
      totalEvents,
    ] = await Promise.all([
      countDistinctInWindow({ $gte: todayStart }),
      countDistinctInWindow({ $gte: yesterdayStart, $lt: yesterdayEnd }),
      countDistinctInWindow({ $gte: weekStart }),
      countDistinctInWindow({ $gte: monthStart }),
      countDistinctInWindow({ $gte: new Date(0) }),
      ActivityEvent.aggregate([
        { $match: baseMatch },
        {
          $group: {
            _id: null,
            distinctSet: { $addToSet: distinctEntityExpr },
            pageViews: { $sum: { $cond: [{ $eq: ['$category', 'page_view'] }, 1, 0] } },
            timeSpentSeconds: { $sum: '$durationSeconds' },
            mcqsSolved: { $sum: '$mcqsSolved' },
            teacherActions: { $sum: { $cond: [{ $eq: ['$category', 'teacher_action'] }, 1, 0] } },
          },
        },
        {
          $project: {
            _id: 0,
            distinctInRange: { $size: '$distinctSet' },
            pageViews: 1,
            timeSpentSeconds: 1,
            mcqsSolved: 1,
            teacherActions: 1,
          },
        },
      ]),
      ActivityEvent.aggregate([
        { $match: baseMatch },
        {
          $group: {
            _id: {
              $dateToString: {
                format: dateFormat,
                date: '$createdAt',
                timezone: '+05:00',
              },
            },
            distinctSet: { $addToSet: distinctEntityExpr },
            registeredSet: {
              $addToSet: {
                $cond: [{ $ne: ['$userId', null] }, { $toString: '$userId' }, '$$REMOVE'],
              },
            },
            pageViews: { $sum: { $cond: [{ $eq: ['$category', 'page_view'] }, 1, 0] } },
            timeSpentSeconds: { $sum: '$durationSeconds' },
            mcqsSolved: { $sum: '$mcqsSolved' },
            teacherActions: { $sum: { $cond: [{ $eq: ['$category', 'teacher_action'] }, 1, 0] } },
          },
        },
        {
          $project: {
            _id: 0,
            period: '$_id',
            distinctUsers: { $size: '$distinctSet' },
            registeredUsers: { $size: '$registeredSet' },
            pageViews: 1,
            timeSpentSeconds: 1,
            mcqsSolved: 1,
            teacherActions: 1,
          },
        },
        { $sort: { period: -1 } },
        { $limit: 45 },
      ]),
      ActivityEvent.aggregate([
        { $match: { ...baseMatch, path: { $ne: '' } } },
        {
          $group: {
            _id: '$path',
            visits: { $sum: { $cond: [{ $eq: ['$category', 'page_view'] }, 1, 0] } },
            distinctSet: { $addToSet: distinctEntityExpr },
            totalTimeSeconds: { $sum: '$durationSeconds' },
            mcqsSolved: { $sum: '$mcqsSolved' },
          },
        },
        {
          $project: {
            _id: 0,
            path: '$_id',
            visits: 1,
            distinctUsers: { $size: '$distinctSet' },
            totalTimeSeconds: 1,
            mcqsSolved: 1,
          },
        },
        { $sort: { visits: -1, totalTimeSeconds: -1 } },
        { $limit: 20 },
      ]),
      ActivityEvent.aggregate([
        { $match: baseMatch },
        { $sort: { createdAt: -1 } },
        {
          $group: {
            _id: distinctEntityExpr,
            userId: { $first: '$userId' },
            visitorId: { $first: '$visitorId' },
            userName: { $first: '$userName' },
            userEmail: { $first: '$userEmail' },
            role: { $first: '$role' },
            pageViews: { $sum: { $cond: [{ $eq: ['$category', 'page_view'] }, 1, 0] } },
            timeSpentSeconds: { $sum: '$durationSeconds' },
            mcqsSolved: { $sum: '$mcqsSolved' },
            teacherActions: { $sum: { $cond: [{ $eq: ['$category', 'teacher_action'] }, 1, 0] } },
            totalEvents: { $sum: 1 },
            lastPath: { $first: '$path' },
            lastAction: { $first: '$details' },
            lastActiveAt: { $first: '$createdAt' },
          },
        },
        { $sort: { lastActiveAt: -1 } },
        { $limit: 50 },
      ]),
      ActivityEvent.find({ ...baseMatch, category: { $ne: 'heartbeat' } })
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      ActivityEvent.countDocuments({ ...baseMatch, category: { $ne: 'heartbeat' } }),
    ])

    const rangeStats = summaryAgg[0] || {
      distinctInRange: 0,
      pageViews: 0,
      timeSpentSeconds: 0,
      mcqsSolved: 0,
      teacherActions: 0,
    }

    res.status(200).json({
      success: true,
      distinctSummary: {
        today: distinctToday,
        yesterday: distinctYesterday,
        week: distinctWeek,
        month: distinctMonth,
        total: distinctTotal,
      },
      rangeStats,
      timeline: timelineAgg,
      topPages: topPagesAgg,
      userSummaries: userSummariesAgg,
      events,
      pagination: {
        page,
        limit,
        total: totalEvents,
        pages: Math.max(Math.ceil(totalEvents / limit), 1),
      },
    })
  } catch (error) {
    res.status(500).json({ error: error.message })
  }
}

exports.getUserFullTimeline = async (req, res) => {
  try {
    const rawKey = decodeURIComponent(String(req.params.key || '')).trim()
    if (!rawKey) return res.status(400).json({ error: 'User or visitor key is required' })

    let match = {}
    if (rawKey.startsWith('u:') && mongoose.Types.ObjectId.isValid(rawKey.slice(2))) {
      match = { userId: new mongoose.Types.ObjectId(rawKey.slice(2)) }
    } else if (rawKey.startsWith('v:')) {
      match = { visitorId: rawKey.slice(2) }
    } else if (rawKey.startsWith('ip:')) {
      match = { ip: rawKey.slice(3) }
    } else if (mongoose.Types.ObjectId.isValid(rawKey)) {
      match = { userId: new mongoose.Types.ObjectId(rawKey) }
    } else {
      match = { visitorId: rawKey }
    }

    const [events, summaryAgg, pageBreakdown] = await Promise.all([
      ActivityEvent.find({ ...match, category: { $ne: 'heartbeat' } })
        .sort({ createdAt: -1 })
        .limit(150)
        .lean(),
      ActivityEvent.aggregate([
        { $match: match },
        {
          $group: {
            _id: null,
            userName: { $first: '$userName' },
            userEmail: { $first: '$userEmail' },
            role: { $first: '$role' },
            pageViews: { $sum: { $cond: [{ $eq: ['$category', 'page_view'] }, 1, 0] } },
            timeSpentSeconds: { $sum: '$durationSeconds' },
            mcqsSolved: { $sum: '$mcqsSolved' },
            teacherActions: { $sum: { $cond: [{ $eq: ['$category', 'teacher_action'] }, 1, 0] } },
            firstSeenAt: { $min: '$createdAt' },
            lastSeenAt: { $max: '$createdAt' },
          },
        },
      ]),
      ActivityEvent.aggregate([
        { $match: { ...match, path: { $ne: '' } } },
        {
          $group: {
            _id: '$path',
            visits: { $sum: { $cond: [{ $eq: ['$category', 'page_view'] }, 1, 0] } },
            timeSpentSeconds: { $sum: '$durationSeconds' },
            mcqsSolved: { $sum: '$mcqsSolved' },
            lastVisitedAt: { $max: '$createdAt' },
          },
        },
        { $project: { _id: 0, path: '$_id', visits: 1, timeSpentSeconds: 1, mcqsSolved: 1, lastVisitedAt: 1 } },
        { $sort: { lastVisitedAt: -1 } },
        { $limit: 30 },
      ]),
    ])

    res.status(200).json({
      success: true,
      summary: summaryAgg[0] || null,
      pageBreakdown,
      events,
    })
  } catch (error) {
    res.status(500).json({ error: error.message })
  }
}
