const Blog = require('../models/Blog')
const User = require('../models/User')
const Role = require('../models/Role')
const { SEO_BLOG_QUEUE } = require('../data/seoBlogQueue')
const { pingIndexNow } = require('./indexNow')

const DRIP_INTERVAL_DAYS = Math.max(1, parseInt(process.env.SEO_BLOG_DRIP_DAYS, 10) || 3)
const INITIAL_IMMEDIATE_POSTS = Math.max(0, parseInt(process.env.SEO_BLOG_INITIAL_POSTS, 10) || 2)

let seededOnce = false

const findDefaultAuthorId = async () => {
  try {
    const adminRole = await Role.findOne({ name: { $in: ['admin', 'superadmin'] } })
      .select('_id')
      .lean()
    if (!adminRole) return null
    const adminUser = await User.findOne({ role: adminRole._id }).select('_id').lean()
    return adminUser?._id || null
  } catch {
    return null
  }
}

/**
 * Idempotently seeds missing SEO drip articles into MongoDB.
 * Already-existing slugs are left untouched so manual edits are preserved.
 */
const seedSeoBlogQueue = async () => {
  if (seededOnce) return
  seededOnce = true

  try {
    const existing = await Blog.find({
      slug: { $in: SEO_BLOG_QUEUE.map((item) => item.slug) },
    })
      .select('slug')
      .lean()

    const existingSlugs = new Set(existing.map((b) => b.slug))
    const missing = SEO_BLOG_QUEUE.filter((item) => !existingSlugs.has(item.slug))
    if (missing.length === 0) return

    const authorId = await findDefaultAuthorId()
    const now = Date.now()
    const docsToInsert = missing.map((item, idx) => {
      const isImmediate = idx < INITIAL_IMMEDIATE_POSTS
      const delayDays = isImmediate ? 0 : (idx - INITIAL_IMMEDIATE_POSTS + 1) * DRIP_INTERVAL_DAYS
      const scheduledAt = new Date(now + delayDays * 24 * 60 * 60 * 1000)

      return {
        title: item.title,
        slug: item.slug,
        content: item.content,
        excerpt: item.excerpt,
        seoTitle: item.seoTitle,
        seoDescription: item.seoDescription,
        tags: item.tags,
        isPublished: false,
        publishedAt: null,
        scheduledAt,
        ...(authorId ? { author: authorId } : {}),
      }
    })

    await Blog.insertMany(docsToInsert, { ordered: false }).catch((err) => {
      if (err?.code !== 11000) throw err
    })
    console.log(`SEO blog queue seeded ${docsToInsert.length} scheduled article(s)`)
  } catch (error) {
    seededOnce = false
    console.error('SEO blog queue seeding error:', error.message)
  }
}

/**
 * Atomically publishes any scheduled blog posts whose scheduledAt <= now,
 * and pings IndexNow for instant search-engine discovery.
 */
const publishDueScheduledBlogs = async () => {
  try {
    const now = new Date()
    const publishedPaths = []

    for (let i = 0; i < 10; i++) {
      const published = await Blog.findOneAndUpdate(
        {
          isPublished: false,
          scheduledAt: { $ne: null, $lte: now },
        },
        {
          $set: {
            isPublished: true,
            publishedAt: now,
            scheduledAt: null,
          },
        },
        { new: true, lean: true },
      )
      if (!published) break
      if (published.slug) {
        publishedPaths.push(`/mdcat-tips/${published.slug}`)
      }
    }

    if (publishedPaths.length > 0) {
      publishedPaths.push('/mdcat-tips')
      console.log(`Auto-published ${publishedPaths.length - 1} scheduled SEO blog(s)`)
      void pingIndexNow(publishedPaths)
    }
  } catch (error) {
    console.error('Scheduled SEO blog publisher error:', error.message)
  }
}

module.exports = {
  seedSeoBlogQueue,
  publishDueScheduledBlogs,
}
