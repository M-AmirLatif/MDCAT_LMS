import { useQuery } from '@tanstack/react-query'
import { useParams, Link } from 'react-router-dom'
import { Helmet } from 'react-helmet-async'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import API from '../services/api'
import './Blog.css'

export default function BlogPost() {
  const { slug } = useParams()
  
  const { data, isLoading, error } = useQuery({
    queryKey: ['blog', slug],
    queryFn: () => API.get(`/blog/${slug}`).then(res => res.data),
    retry: false
  })

  const { data: allBlogsData } = useQuery({
    queryKey: ['blogs'],
    queryFn: () => API.get('/blog').then(res => res.data),
    staleTime: 5 * 60 * 1000,
  })

  if (isLoading) return <div className="route-loading">Loading article...</div>
  
  if (error || !data?.data) {
    return (
      <div className="blog-container">
        <div className="blog-error">
          <h2>Article Not Found</h2>
          <p>The article you are looking for does not exist or has been removed.</p>
          <Link to="/mdcat-tips">← Back to Blog</Link>
        </div>
      </div>
    )
  }

  const blog = data.data
  const canonicalUrl = `https://www.acemdcat.com/mdcat-tips/${blog.slug}`

  return (
    <main className="blog-container blog-post">
      <Helmet>
        <title>{blog.seoTitle || blog.title}</title>
        <meta name="description" content={blog.seoDescription || blog.excerpt} />
        <link rel="canonical" href={canonicalUrl} />
        
        {/* Open Graph / WhatsApp / Facebook */}
        <meta property="og:type" content="article" />
        <meta property="og:title" content={blog.seoTitle || blog.title} />
        <meta property="og:description" content={blog.seoDescription || blog.excerpt} />
        <meta property="og:url" content={canonicalUrl} />
        <meta property="og:site_name" content="AceMDCAT" />
        {/* Default image if no blog specific image exists */}
        <meta property="og:image" content="https://www.acemdcat.com/og-acemdcat-2026.jpg" />
        
        {/* Twitter / X */}
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content={blog.seoTitle || blog.title} />
        <meta name="twitter:description" content={blog.seoDescription || blog.excerpt} />
        <meta name="twitter:image" content="https://www.acemdcat.com/og-acemdcat-2026.jpg" />

        <script type="application/ld+json">
          {JSON.stringify({
            '@context': 'https://schema.org',
            '@type': 'BlogPosting',
            headline: blog.seoTitle || blog.title,
            description: blog.seoDescription || blog.excerpt || '',
            image: 'https://www.acemdcat.com/og-acemdcat-2026.jpg',
            datePublished: blog.publishedAt,
            dateModified: blog.updatedAt || blog.publishedAt,
            author: {
              '@type': 'Person',
              name: `${blog.author?.firstName || 'AceMDCAT'} ${blog.author?.lastName || 'Editorial'}`.trim(),
            },
            publisher: {
              '@type': 'Organization',
              name: 'AceMDCAT',
              logo: {
                '@type': 'ImageObject',
                url: 'https://www.acemdcat.com/mdcatFinalLogo.png',
              },
            },
            mainEntityOfPage: {
              '@type': 'WebPage',
              '@id': canonicalUrl,
            },
          })}
        </script>
        <script type="application/ld+json">
          {JSON.stringify({
            '@context': 'https://schema.org',
            '@type': 'BreadcrumbList',
            itemListElement: [
              { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://www.acemdcat.com/' },
              { '@type': 'ListItem', position: 2, name: 'MDCAT Tips', item: 'https://www.acemdcat.com/mdcat-tips' },
              { '@type': 'ListItem', position: 3, name: blog.title, item: canonicalUrl },
            ],
          })}
        </script>
      </Helmet>

      <Link to="/mdcat-tips" className="blog-back">← Back to all tips</Link>
      
      <article>
        <header className="blog-post-header">
          <h1>{blog.title}</h1>
          <div className="blog-meta">
            <span>By {blog.author?.firstName ? `${blog.author.firstName} ${blog.author.lastName || ''}`.trim() : 'AceMDCAT Editorial'}</span>
            <span> • {new Date(blog.publishedAt || blog.createdAt).toLocaleDateString()}</span>
            <span> • ✓ Reviewed by AceMDCAT Academic Team</span>
          </div>
        </header>
        <div className="blog-content">
          <ReactMarkdown remarkPlugins={[remarkGfm]}>
            {blog.content}
          </ReactMarkdown>
        </div>

        <section
          aria-label="Free MDCAT Practice Resources"
          style={{
            marginTop: '36px',
            padding: '22px',
            borderRadius: '14px',
            background: '#f8fafc',
            border: '1.5px solid #cbd5e1',
          }}
        >
          <h2 style={{ margin: '0 0 8px', fontSize: '1.15rem', color: '#004B3A' }}>
            Practice Free on AceMDCAT
          </h2>
          <p style={{ margin: '0 0 14px', fontSize: '0.95rem', color: '#334155' }}>
            Turn this guide into marks with free PMDC 2026 chapter MCQs, timed FLPs, and merit tools:
          </p>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
            <Link className="lp-btn lp-btn-primary lp-btn-sm" to="/mcqs/biology">Biology MCQs</Link>
            <Link className="lp-btn lp-btn-primary lp-btn-sm" to="/mcqs/chemistry">Chemistry MCQs</Link>
            <Link className="lp-btn lp-btn-primary lp-btn-sm" to="/mcqs/physics">Physics MCQs</Link>
            <Link className="lp-btn lp-btn-primary lp-btn-sm" to="/mcqs/flps">200-MCQ FLPs</Link>
            <Link
              className="lp-btn lp-btn-sm"
              to="/aggregate-calculator"
              style={{ background: '#ffffff', color: '#004B3A', border: '1.5px solid #004B3A' }}
            >
              Aggregate Calculator
            </Link>
            <Link
              className="lp-btn lp-btn-sm"
              to="/mdcat-2026-syllabus"
              style={{ background: '#ffffff', color: '#004B3A', border: '1.5px solid #004B3A' }}
            >
              PMDC 2026 Syllabus
            </Link>
          </div>
        </section>

        {Array.isArray(allBlogsData?.data) && allBlogsData.data.filter((b) => b.slug !== blog.slug).length > 0 && (
          <section
            aria-label="Related MDCAT Guides"
            style={{
              marginTop: '24px',
              padding: '22px',
              borderRadius: '14px',
              background: '#ffffff',
              border: '1.5px solid #cbd5e1',
            }}
          >
            <h2 style={{ margin: '0 0 12px', fontSize: '1.1rem', color: '#004B3A' }}>
              Related MDCAT 2026 Guides
            </h2>
            <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'grid', gap: '10px' }}>
              {allBlogsData.data
                .filter((b) => b.slug !== blog.slug)
                .slice(0, 3)
                .map((rel) => (
                  <li key={rel.slug}>
                    <Link
                      to={`/mdcat-tips/${rel.slug}`}
                      style={{ color: '#004B3A', fontWeight: 700, textDecoration: 'underline' }}
                    >
                      {rel.title} →
                    </Link>
                  </li>
                ))}
            </ul>
          </section>
        )}
      </article>
    </main>
  )
}
