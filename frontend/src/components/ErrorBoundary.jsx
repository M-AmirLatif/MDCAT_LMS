import { Component } from 'react'
import { clearApiCache } from '../services/queryClient'

export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props)
    this.state = { hasError: false, error: null }
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error }
  }

  componentDidUpdate(prevProps) {
    if (this.state.hasError && prevProps.resetKey !== this.props.resetKey) {
      this.setState({ hasError: false, error: null })
    }
  }

  componentDidCatch(error, errorInfo) {
    // Structured log so a single screenshot or console export can diagnose the crash.
    console.error('ErrorBoundary caught:', {
      message: error?.message,
      stack: error?.stack,
      componentStack: errorInfo?.componentStack,
      buildId: import.meta.env.VITE_BUILD_ID || 'dev',
      url: window.location.href,
    })
  }

  handleRefresh = () => {
    const url = new URL(window.location.href)
    url.searchParams.set('_cb', String(Date.now()))
    window.location.replace(url.toString())
  }

  handleClearCacheReload = async () => {
    try { clearApiCache() } catch { /* ignore */ }
    try {
      if ('caches' in window) {
        const keys = await window.caches.keys()
        await Promise.all(keys.map((key) => window.caches.delete(key)))
      }
    } catch { /* ignore */ }
    this.handleRefresh()
  }

  render() {
    if (this.state.hasError) {
      const errorHint = String(this.state.error?.message || '').slice(0, 120)
      const isDark = typeof document !== 'undefined' && document.documentElement.getAttribute('data-theme') === 'dark'

      return (
        <div style={{
          minHeight: '100vh',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          flexDirection: 'column',
          gap: '16px',
          padding: '40px 20px',
          textAlign: 'center',
          background: isDark ? '#041024' : '#004B3A',
        }}>
          <div style={{
            width: '100%',
            maxWidth: '460px',
            background: isDark ? '#0c2246' : '#ffffff',
            border: isDark ? '1px solid #24466d' : '2px solid #D4F34A',
            borderRadius: '20px',
            padding: '32px 28px',
            boxShadow: '0 20px 48px rgba(0, 0, 0, 0.24)',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: '14px',
          }}>
            <div style={{ fontSize: '52px', lineHeight: 1 }}>⚠️</div>
            <h2 style={{
              margin: 0,
              fontFamily: "var(--font-heading, 'Plus Jakarta Sans', sans-serif)",
              fontSize: '24px',
              fontWeight: 800,
              color: isDark ? '#f4f8ff' : '#11161f',
            }}>Something went wrong</h2>
            <p style={{
              margin: 0,
              color: isDark ? '#cfe0f5' : '#475569',
              fontSize: '14.5px',
              lineHeight: 1.5,
              maxWidth: '380px',
            }}>
              A new update was just deployed or the page failed to load. Please refresh to load the latest version.
            </p>
            {errorHint && (
              <p style={{
                margin: 0,
                color: isDark ? '#a9bad3' : '#64748b',
                fontSize: '12px',
                maxWidth: '400px',
                fontFamily: 'monospace',
                wordBreak: 'break-word',
              }}>
                {errorHint}
              </p>
            )}
            <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', justifyContent: 'center', marginTop: '6px' }}>
              <button
                onClick={this.handleRefresh}
                style={{
                  background: isDark ? '#18d6a3' : '#004B3A',
                  color: isDark ? '#03221a' : '#D4F34A',
                  border: 'none',
                  padding: '11px 24px',
                  borderRadius: '999px',
                  cursor: 'pointer',
                  fontWeight: 700,
                  fontSize: '14px',
                }}
              >
                Refresh Page
              </button>
              <button
                onClick={this.handleClearCacheReload}
                style={{
                  background: isDark ? 'transparent' : '#f4f6f4',
                  color: isDark ? '#cfe0f5' : '#004B3A',
                  border: isDark ? '1px solid rgba(148, 163, 184, 0.35)' : '1.5px solid #004B3A',
                  padding: '11px 24px',
                  borderRadius: '999px',
                  cursor: 'pointer',
                  fontWeight: 700,
                  fontSize: '14px',
                }}
              >
                Clear Cache &amp; Reload
              </button>
            </div>
          </div>
        </div>
      )
    }

    return this.props.children
  }
}
