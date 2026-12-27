import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Helmet } from 'react-helmet-async'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import toast from 'react-hot-toast'
import API from '../services/api'
import './Blog.css'

export default function AdminBlog() {
  const queryClient = useQueryClient()
  const [editingId, setEditingId] = useState(null)
  
  const [formData, setFormData] = useState({
    title: '', slug: '', excerpt: '', content: '',
    seoTitle: '', seoDescription: '', isPublished: false
  })

  const { data: blogs, isLoading } = useQuery({
    queryKey: ['admin-blogs'],
    queryFn: () => API.get('/blog', { skipQueryCache: true }).then(res => res.data)
  })

  const saveMutation = useMutation({
    mutationFn: (data) => {
      if (editingId) return API.put(`/blog/${editingId}`, data)
      return API.post('/blog', data)
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-blogs'] })
      toast.success('Blog saved successfully!')
      handleCancel()
    },
    onError: (err) => {
      toast.error(err.response?.data?.message || 'Failed to save blog')
    }
  })

  const deleteMutation = useMutation({
    mutationFn: (id) => API.delete(`/blog/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-blogs'] })
      toast.success('Blog deleted')
    }
  })

  const handleEdit = (blog) => {
    setEditingId(blog.id)
    setFormData({
      title: blog.title, slug: blog.slug, excerpt: blog.excerpt || '',
      content: blog.content, seoTitle: blog.seoTitle || '',
      seoDescription: blog.seoDescription || '', isPublished: blog.isPublished
    })
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const handleCancel = () => {
    setEditingId(null)
    setFormData({ title: '', slug: '', excerpt: '', content: '', seoTitle: '', seoDescription: '', isPublished: false })
  }

  const handleSubmit = (e) => {
    e.preventDefault()
    saveMutation.mutate(formData)
  }

  if (isLoading) return <div className="route-loading">Loading Admin...</div>

  return (
    <div className="ace-page">
      <Helmet><title>Admin Blog - MDCAT LMS</title></Helmet>

      <section className="ace-card ace-page-hero">
        <div className="ace-page-hero-copy">
          <div className="ace-kicker">Editorial CMS</div>
          <h1 className="ace-page-title">Blog Management</h1>
          <p className="ace-page-sub">Write, preview, and publish MDCAT study guides and SEO articles.</p>
        </div>
      </section>

      <div className="ace-grid-2">
        <div className="ace-card ace-panel">
          <div className="ace-panel-head">
            <h2 className="ace-panel-title">{editingId ? 'Edit Post' : 'Write Post'}</h2>
          </div>
          <form className="ace-form" onSubmit={handleSubmit}>
            <div className="ace-field">
              <label>Post Title</label>
              <input placeholder="Enter title..." value={formData.title} onChange={e => setFormData({...formData, title: e.target.value})} required className="ace-input" />
            </div>

            <div className="ace-field">
              <label>URL Slug</label>
              <input placeholder="e.g. top-50-biology-mcqs" value={formData.slug} onChange={e => setFormData({...formData, slug: e.target.value})} required className="ace-input" />
            </div>

            <div className="ace-field">
              <label>SEO Meta Description / Excerpt</label>
              <textarea placeholder="Short summary for Google..." value={formData.excerpt} onChange={e => setFormData({...formData, excerpt: e.target.value, seoDescription: e.target.value})} rows="3" className="ace-textarea" />
            </div>

            <div className="ace-field">
              <label>Markdown Content</label>
              <textarea placeholder="Write your article here..." value={formData.content} onChange={e => setFormData({...formData, content: e.target.value})} required rows="12" className="ace-textarea" style={{ fontFamily: 'monospace' }} />
            </div>

            <label style={{ display: 'flex', alignItems: 'center', gap: '10px', cursor: 'pointer', color: 'var(--ace-text-secondary)', fontSize: '13.5px' }}>
              <input type="checkbox" style={{ width: '18px', height: '18px', accentColor: 'var(--ace-emerald)' }} checked={formData.isPublished} onChange={e => setFormData({...formData, isPublished: e.target.checked})} />
              <span>Publish immediately?</span>
            </label>

            <div className="ace-actions">
              <button type="submit" className="ace-btn ace-btn--emerald" disabled={saveMutation.isPending}>
                {saveMutation.isPending ? 'Saving...' : (editingId ? 'Update Post' : 'Create Post')}
              </button>
              {editingId && (
                <button type="button" onClick={handleCancel} className="ace-btn ace-btn--glass">Cancel</button>
              )}
            </div>
          </form>
        </div>

        <div className="ace-card ace-panel">
          <div className="ace-panel-head">
            <h2 className="ace-panel-title">Live Preview</h2>
          </div>
          <div className="blog-content" style={{ flex: 1, padding: '20px', border: '1px solid var(--ace-border)', borderRadius: 'var(--ace-radius-md)', background: 'var(--ace-bg-elevated)', color: 'var(--ace-text-primary)', overflowY: 'auto', maxHeight: '720px' }}>
            <h1 style={{ color: 'var(--ace-text-primary)', marginBottom: '16px' }}>{formData.title || 'Post Title Preview'}</h1>
            <ReactMarkdown remarkPlugins={[remarkGfm]}>{formData.content || '*Content will appear here...*'}</ReactMarkdown>
          </div>
        </div>
      </div>

      <div className="ace-card ace-panel">
        <div className="ace-panel-head">
          <h2 className="ace-panel-title">All Posts</h2>
        </div>
        <div className="ace-table-wrap">
          <table className="ace-table">
            <thead>
              <tr>
                <th>Title</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {blogs?.data?.length === 0 && (
                <tr>
                  <td colSpan="3"><div className="ace-empty"><p>No posts found.</p></div></td>
                </tr>
              )}
              {blogs?.data?.map(blog => (
                <tr key={blog.id}>
                  <td>{blog.title}</td>
                  <td>
                    <span className={`ace-badge ${blog.isPublished ? 'ace-badge--emerald' : 'ace-badge--gold'}`}>
                      {blog.isPublished ? 'PUBLISHED' : 'DRAFT'}
                    </span>
                  </td>
                  <td>
                    <div className="ace-actions">
                      <button className="ace-btn ace-btn--glass ace-btn--sm" type="button" onClick={() => handleEdit(blog)}>Edit</button>
                      <button className="ace-btn ace-btn--ghost ace-btn--sm" style={{ color: 'var(--ace-coral)', border: '1.5px solid rgba(255, 90, 54, 0.55)' }} type="button" onClick={() => { if (window.confirm('Delete this post forever?')) deleteMutation.mutate(blog.id) }}>Delete</button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
