import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { Helmet } from 'react-helmet-async'
import API from '../services/api'
import AceBrandLogo from '../components/AceBrandLogo'
import ThemeToggle from '../components/ThemeToggle'
import { useAuth } from '../context/AuthContext'
import './Home.css'
import './Blog.css'

export default function BlogList() {
  const { user } = useAuth()
  const { data, isLoading, error } = useQuery({
    queryKey: ['blogs'],
    queryFn: () => API.get('/blog').then(res => res.data)
  })

  return (
    <main className="landing">
      <Helmet>
        <title>MDCAT Tips & Resources - MDCAT LMS</title>
        <meta name="description" content="Read the latest tips, tricks, and resources for MDCAT 2026 preparation." />
      </Helmet>

      <header className="lp-nav ace-home-nav">
        <Link className="lp-brand" to="/">
          <AceBrandLogo variant="nav" height={40} />
        </Link>
        <nav className="lp-links" aria-label="Blog navigation">
          <Link to="/">Home</Link>
          <Link to="/mcqs/biology">Subjects</Link>
          <Link to="/mcqs/flps">FLPs</Link>
          <Link to="/mdcat-2026-syllabus">Syllabus</Link>
          <Link to="/aggregate-calculator">Aggregate Calculator</Link>
        </nav>
        <div className="lp-actions">
          <ThemeToggle className="theme-toggle--public" />
          {user ? (
            <Link className="lp-btn lp-btn-primary lp-btn-sm" to="/dashboard">Dashboard</Link>
          ) : (
            <Link className="lp-btn lp-btn-primary lp-btn-sm" to="/register">Sign Up Free</Link>
          )}
        </div>
      </header>

      <div className="blog-container" style={{ paddingTop: '110px' }}>
      
      <header className="blog-header" style={{ color: '#ffffff' }}>
        <h1 style={{ color: '#ffffff' }}>MDCAT Tips &amp; Resources</h1>
        <p style={{ color: 'rgba(255, 255, 255, 0.86)' }}>Master your prep with guides written by top scorers.</p>
      </header>

      {isLoading ? (
        <div className="route-loading">Loading articles...</div>
      ) : error ? (
        <div className="blog-error">
          <h2>Coming Soon!</h2>
          <p>We are currently setting up the new blog engine. Check back shortly!</p>
        </div>
      ) : (
        <div className="blog-grid">
          {data?.data?.length === 0 ? (
            <p>No articles published yet.</p>
          ) : (
            data?.data?.map(blog => (
              <article key={blog.id} className="blog-card">
                <h2><Link to={`/mdcat-tips/${blog.slug}`}>{blog.title}</Link></h2>
                <div className="blog-meta">
                  <span>{new Date(blog.publishedAt || blog.createdAt).toLocaleDateString()}</span>
                  <span> • {blog.author?.firstName ? `${blog.author.firstName} ${blog.author.lastName || ''}`.trim() : 'AceMDCAT Editorial'}</span>
                </div>
                <p>{blog.excerpt}</p>
                <Link to={`/mdcat-tips/${blog.slug}`} className="blog-read-more">Read More →</Link>
              </article>
            ))
          )}
        </div>
      )}
      </div>
    </main>
  )
}
