const express = require('express')
const {
  createUser,
  getAllUsers,
  updateUser,
  deactivateUser,
  getAllCoursesAdmin,
  getAdminOverview,
  getPendingTeachers,
  getAllTeachersForApproval,
  approveTeacher,
  rejectTeacher,
  restrictTeacher,
  deleteTeacher,
  updateTeacherSubjects,
  getStudentActivity,
  getStudentDetailActivity,
  getSiteActivityAnalytics,
  getUserFullTimeline,
} = require('../controllers/adminController')
const {
  getPendingPaymentRequests,
  getAllPaymentRequests,
  approvePaymentRequest,
  rejectPaymentRequest,
} = require('../controllers/paymentController')
const { protectWithPermissions, authorize } = require('../middlewares/auth')

const router = express.Router()

router.use(protectWithPermissions, authorize('manage_users'))

// Overview & Activity Tracking
router.get('/overview', getAdminOverview)
router.get('/student-activity', getStudentActivity)
router.get('/students/:studentId/activity', getStudentDetailActivity)
router.get('/activity-analytics', getSiteActivityAnalytics)
router.get('/activity-user/:key', getUserFullTimeline)

// Payments
router.get('/payments/pending', getPendingPaymentRequests)
router.get('/payments/all', getAllPaymentRequests)
router.patch('/payments/:id/approve', approvePaymentRequest)
router.patch('/payments/:id/reject', rejectPaymentRequest)

// Teachers
router.get('/teachers/pending', getPendingTeachers)
router.get('/teachers/all', getAllTeachersForApproval)
router.patch('/teachers/:id/approve', approveTeacher)
router.patch('/teachers/:id/reject', rejectTeacher)
router.patch('/teachers/:id/restrict', restrictTeacher)
router.delete('/teachers/:id', deleteTeacher)
router.patch('/teachers/:id/subjects', updateTeacherSubjects)

// Users
router.get('/users', getAllUsers)
router.post('/users', createUser)
router.put('/users/:userId', updateUser)
router.delete('/users/:userId', deactivateUser)

// Courses
router.get('/courses', getAllCoursesAdmin)

module.exports = router
