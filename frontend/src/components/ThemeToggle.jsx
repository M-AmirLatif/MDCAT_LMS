import { useEffect, useState } from 'react'

const DARK_MODE_ENABLED = false

const getInitialTheme = () => {
  if (!DARK_MODE_ENABLED) return 'light'
  if (typeof document === 'undefined') return 'light'
  return document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light'
}

function MoonIcon() {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" fill="none" aria-hidden="true">
      <path d="M20.2 15.2A8 8 0 0 1 8.8 3.8 8.7 8.7 0 1 0 20.2 15.2Z" fill="currentColor" />
    </svg>
  )
}

function SunIcon() {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" fill="none" aria-hidden="true">
      <circle cx="12" cy="12" r="4" stroke="currentColor" strokeWidth="2" />
      <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </svg>
  )
}

export default function ThemeToggle({ className = '', variant = 'legacy' }) {
  const [theme, setTheme] = useState(getInitialTheme)

  useEffect(() => {
    if (!DARK_MODE_ENABLED) {
      document.documentElement.setAttribute('data-theme', 'light')
      return undefined
    }
    const syncTheme = () => setTheme(getInitialTheme())
    window.addEventListener('mdcat-theme-change', syncTheme)
    return () => window.removeEventListener('mdcat-theme-change', syncTheme)
  }, [])

  const toggleTheme = () => {
    const html = document.documentElement
    const current = html.getAttribute('data-theme') === 'dark' ? 'dark' : 'light'
    const next = current === 'dark' ? 'light' : 'dark'

    html.classList.add('theme-switching')

    html.setAttribute('data-theme', next)
    localStorage.setItem('mdcat-theme', next)
    setTheme(next)
    window.dispatchEvent(new CustomEvent('mdcat-theme-change', { detail: { theme: next } }))

    setTimeout(() => {
      html.classList.remove('theme-switching')
    }, 50)
  }

  if (!DARK_MODE_ENABLED) {
    return null
  }

  const isDark = theme === 'dark'

  if (variant === 'ace') {
    return (
      <button
        className={`ace-theme-pill ${className}`.trim()}
        type="button"
        onClick={toggleTheme}
        aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
        title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
      >
        <span className={`ace-theme-pill-opt ${!isDark ? 'ace-theme-pill-opt--active' : ''}`} aria-hidden="true">
          <SunIcon />
        </span>
        <span className={`ace-theme-pill-opt ${isDark ? 'ace-theme-pill-opt--active' : ''}`} aria-hidden="true">
          <MoonIcon />
        </span>
      </button>
    )
  }

  if (variant === 'auth-label') {
    return (
      <button
        className={`ace-auth-theme-pill ${className}`.trim()}
        type="button"
        onClick={toggleTheme}
        aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
        title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
      >
        {isDark ? <MoonIcon /> : <SunIcon />}
        <span>{isDark ? 'Light Mode' : 'Dark Mode'}</span>
      </button>
    )
  }

  return (
    <button
      className={`theme-toggle ${className}`.trim()}
      type="button"
      onClick={toggleTheme}
      aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
      title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
    >
      {isDark ? <SunIcon /> : <MoonIcon />}
    </button>
  )
}
