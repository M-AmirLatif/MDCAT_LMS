const express = require('express')
const { getBlogs, getBlog, createBlog, updateBlog, deleteBlog } = require('../controllers/blogController')
const { protect, authorize } = require('../middlewares/auth')
const { cacheAnonymousEdge } = require('../utils/cacheHeaders')

const router = express.Router()

// Public routes (with optional auth for admin previews)
router.route('/').get(cacheAnonymousEdge({ maxAge: 60, sMaxAge: 300 }), getBlogs)
router.route('/:slug').get(cacheAnonymousEdge({ maxAge: 60, sMaxAge: 300 }), getBlog)

// Admin only routes
router.use(protect)
router.use(authorize('admin'))

router.route('/').post(createBlog)
router.route('/:id').put(updateBlog).delete(deleteBlog)

module.exports = router

