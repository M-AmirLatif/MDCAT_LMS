const Blog = require('../models/Blog')
const Course = require('../models/Course')

exports.generateSitemap = async (req, res) => {
  try {
    const baseUrl = 'https://www.acemdcat.com'
    
    // Static indexable routes (excludes /login and /register since robots.txt disallows them)
    const staticRoutes = [
      { path: '/', priority: '1.0', freq: 'daily' },
      { path: '/aggregate-calculator', priority: '0.95', freq: 'weekly' },
      { path: '/mdcat-2026-syllabus', priority: '0.95', freq: 'weekly' },
      { path: '/mdcat-merit-lists', priority: '0.95', freq: 'weekly' },
      { path: '/uhs-mdcat-punjab', priority: '0.9', freq: 'weekly' },
      { path: '/kmu-mdcat-kpk', priority: '0.9', freq: 'weekly' },
      { path: '/duhs-sindh-mdcat', priority: '0.9', freq: 'weekly' },
      { path: '/szabmu-mdcat-islamabad', priority: '0.9', freq: 'weekly' },
      { path: '/bumhs-mdcat-balochistan', priority: '0.9', freq: 'weekly' },
      { path: '/mcqs/biology', priority: '0.95', freq: 'daily' },
      { path: '/mcqs/chemistry', priority: '0.95', freq: 'daily' },
      { path: '/mcqs/physics', priority: '0.95', freq: 'daily' },
      { path: '/mcqs/english', priority: '0.9', freq: 'daily' },
      { path: '/mcqs/logical-reasoning', priority: '0.9', freq: 'daily' },
      { path: '/mcqs/flps', priority: '0.95', freq: 'daily' },
      { path: '/mcqs/past-papers', priority: '0.95', freq: 'daily' },
      { path: '/past-papers/nums-2026-answer-key', priority: '1.0', freq: 'hourly' },
      { path: '/past-papers/nums-mdcat-2026-paper', priority: '1.0', freq: 'hourly' },
      { path: '/start-free-mdcat-2026', priority: '0.9', freq: 'weekly' },
      { path: '/free-mdcat-preparation', priority: '0.9', freq: 'weekly' },
      { path: '/mdcat-tips', priority: '0.9', freq: 'daily' },
      { path: '/mdcat-biology-mcqs', priority: '0.85', freq: 'weekly' },
      { path: '/mdcat-chemistry-mcqs', priority: '0.85', freq: 'weekly' },
      { path: '/mdcat-physics-mcqs', priority: '0.85', freq: 'weekly' },
      { path: '/mdcat-english-mcqs', priority: '0.85', freq: 'weekly' },
      { path: '/about', priority: '0.5', freq: 'monthly' },
      { path: '/contact', priority: '0.5', freq: 'monthly' },
      { path: '/privacy-policy', priority: '0.3', freq: 'monthly' },
      { path: '/terms', priority: '0.3', freq: 'monthly' },
    ]

    // Fetch dynamic blog posts, past paper courses, and all published subject courses in parallel
    const [blogs, pastPaperCourses, publishedCourses] = await Promise.all([
      Blog.find({ isPublished: true }).select('slug updatedAt publishedAt').lean(),
      Course.find({
        $or: [
          { category: 'Past Papers' },
          { isPastPaper: true },
          { name: /past paper/i },
        ],
      }).select('chapters updatedAt').lean(),
      Course.find({ isPublished: true }).select('category subject chapters updatedAt').lean(),
    ])

    let xml = '<?xml version="1.0" encoding="UTF-8"?>\n'
    xml += '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'

    // Add static routes
    staticRoutes.forEach(route => {
      xml += '  <url>\n'
      xml += `    <loc>${baseUrl}${route.path}</loc>\n`
      xml += `    <changefreq>${route.freq}</changefreq>\n`
      xml += `    <priority>${route.priority}</priority>\n`
      xml += '  </url>\n'
    })

    // Add dynamic blog routes
    blogs.forEach(blog => {
      xml += '  <url>\n'
      xml += `    <loc>${baseUrl}/mdcat-tips/${blog.slug}</loc>\n`
      const date = blog.updatedAt || blog.publishedAt || new Date()
      xml += `    <lastmod>${new Date(date).toISOString().split('T')[0]}</lastmod>\n`
      xml += '    <changefreq>weekly</changefreq>\n'
      xml += '    <priority>0.9</priority>\n'
      xml += '  </url>\n'
    })

    // Add dynamic past paper chapter routes
    const seenPaperPaths = new Set(['/past-papers/nums-2026-answer-key', '/past-papers/nums-mdcat-2026-paper'])
    pastPaperCourses.forEach(course => {
      (course.chapters || []).forEach(chapter => {
        const path = `/past-papers/${chapter.id}`
        if (!seenPaperPaths.has(path)) {
          seenPaperPaths.add(path)
          xml += '  <url>\n'
          xml += `    <loc>${baseUrl}${path}</loc>\n`
          xml += '    <changefreq>daily</changefreq>\n'
          xml += '    <priority>0.9</priority>\n'
          xml += '  </url>\n'
        }
      })
    })

    // Add dynamic published subject/FLP chapter routes (/mcqs/:subject/:chapterId)
    const subjectSlugMap = {
      Biology: 'biology',
      Chemistry: 'chemistry',
      Physics: 'physics',
      English: 'english',
      'Logical Reasoning': 'logical-reasoning',
      FLPs: 'flps',
      'Full Length Papers': 'flps',
      'Past Papers': 'past-papers',
    }
    const seenChapterPaths = new Set()
    publishedCourses.forEach((course) => {
      const subjectKey = course.subject || course.category
      const subjectSlug = subjectSlugMap[subjectKey]
      if (!subjectSlug) return
      const lastmod = course.updatedAt ? new Date(course.updatedAt).toISOString().split('T')[0] : null
      ;(course.chapters || []).forEach((chapter) => {
        if (!chapter?.id) return
        const chapterPath = `/mcqs/${subjectSlug}/${chapter.id}`
        if (seenChapterPaths.has(chapterPath)) return
        seenChapterPaths.add(chapterPath)
        xml += '  <url>\n'
        xml += `    <loc>${baseUrl}${chapterPath}</loc>\n`
        if (lastmod) xml += `    <lastmod>${lastmod}</lastmod>\n`
        xml += '    <changefreq>weekly</changefreq>\n'
        xml += '    <priority>0.85</priority>\n'
        xml += '  </url>\n'
      })
    })

    xml += '</urlset>'

    res.header('Content-Type', 'application/xml')
    res.header('Cache-Control', 'public, max-age=300, s-maxage=1800, stale-while-revalidate=86400')
    res.header('CDN-Cache-Control', 'public, s-maxage=1800, stale-while-revalidate=86400')
    res.send(xml)
  } catch (error) {
    console.error('Sitemap generation error:', error)
    res.status(500).send('Error generating sitemap')
  }
}
