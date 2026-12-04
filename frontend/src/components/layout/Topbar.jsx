import { useEffect, useMemo, useRef } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { useSearch } from '../../context/SearchContext'
import { getPageTitle, getRoleLabel } from '../../lib/platform'
import ThemeToggle from '../ThemeToggle'
import { openSocialCommunityModal } from '../SocialCommunityModal'
import { getUserProfilePicture } from '../../utils/assetUrl'
import './Topbar.css'

function SearchIcon() {
  return (
    <svg viewBox="0 0 24 24" width="17" height="17" fill="none" aria-hidden="true">
      <circle cx="11" cy="11" r="6.5" stroke="currentColor" strokeWidth="2" />
      <path d="m16 16 4 4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </svg>
  )
}

function BellIcon() {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" aria-hidden="true">
      <path d="M6 10a6 6 0 1 1 12 0v4.2l1.6 2.1a1 1 0 0 1-.8 1.6H5.2a1 1 0 0 1-.8-1.6L6 14.2V10Z" stroke="currentColor" strokeWidth="1.9" strokeLinejoin="round" />
      <path d="M10 20a2 2 0 0 0 4 0" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" />
    </svg>
  )
}

function MenuIcon() {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" fill="none" aria-hidden="true">
      <path d="M4 7h16M4 12h16M4 17h16" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </svg>
  )
}

function WhatsAppIcon({ size = 17 }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} fill="currentColor" aria-hidden="true">
      <path d="M12.04 2c-5.46 0-9.91 4.45-9.91 9.91 0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38c1.45.79 3.08 1.21 4.74 1.21 5.46 0 9.91-4.45 9.91-9.91 0-2.65-1.03-5.14-2.9-7.01A9.816 9.816 0 0 0 12.04 2zm0 18.15c-1.48 0-2.93-.4-4.2-1.15l-.3-.18-3.12.82.83-3.04-.2-.31a8.18 8.18 0 0 1-1.26-4.38c0-4.54 3.7-8.24 8.24-8.24 2.2 0 4.27.86 5.82 2.42a8.182 8.182 0 0 1 2.41 5.83c.01 4.54-3.68 8.23-8.22 8.23zm4.52-6.17c-.25-.12-1.47-.72-1.69-.81-.23-.08-.39-.12-.56.12-.17.25-.64.81-.79.97-.14.17-.29.19-.54.06-.25-.12-1.05-.39-1.99-1.23-.74-.66-1.23-1.47-1.38-1.72-.14-.25-.02-.38.11-.51.11-.11.25-.29.37-.43.12-.14.17-.25.25-.41.08-.17.04-.31-.02-.43-.06-.12-.56-1.34-.76-1.84-.2-.48-.4-.42-.56-.43h-.48c-.17 0-.43.06-.66.31-.22.25-.87.85-.87 2.07 0 1.22.89 2.4 1.01 2.56.12.17 1.75 2.67 4.23 3.74.59.26 1.05.41 1.41.52.59.19 1.13.16 1.56.1.48-.07 1.47-.6 1.67-1.18.21-.58.21-1.07.14-1.18-.06-.1-.23-.17-.48-.3z" />
    </svg>
  )
}

const ROLE_PILL_CLASSES = {
  student: 'ace-topbar-role-badge--student',
  teacher: 'ace-topbar-role-badge--teacher',
  admin: 'ace-topbar-role-badge--admin',
}

export default function Topbar({ onMenuClick }) {
  const location = useLocation()
  const navigate = useNavigate()
  const { user } = useAuth()
  const { searchQuery, setSearchQuery, searchPlaceholder } = useSearch()
  const searchInputRef = useRef(null)

  const role = typeof user?.role === 'string' ? user.role : user?.role?.name || 'student'
  const title = useMemo(
    () => getPageTitle(location.pathname, role),
    [location.pathname, role],
  )

  useEffect(() => {
    const onKeyDown = (event) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        searchInputRef.current?.focus()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])

  const initials = `${user?.firstName?.[0] || 'A'}${user?.lastName?.[0] || ''}`.toUpperCase()
  const profilePicture = getUserProfilePicture(user)
  const isStudentOrGuest = !user || role === 'student'

  return (
    <header className="ace-topbar">
      <div className="ace-topbar-left">
        <button
          className="ace-topbar-toggle"
          onClick={onMenuClick}
          type="button"
          aria-label="Open navigation"
        >
          <MenuIcon />
        </button>

        <div className="ace-topbar-heading">
          <h2 className="ace-topbar-page-title">{title}</h2>
        </div>
      </div>

      <div className="ace-topbar-center">
        <div className="ace-topbar-search">
          <span className="ace-topbar-search-icon">
            <SearchIcon />
          </span>
          <input
            ref={searchInputRef}
            type="text"
            placeholder={searchPlaceholder || 'Search anything... (e.g. Biology, MCQs)'}
            aria-label="Search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
          {searchQuery ? (
            <button
              type="button"
              className="ace-topbar-search-clear"
              onClick={() => setSearchQuery('')}
              aria-label="Clear search"
              title="Clear search"
            >
              ✕
            </button>
          ) : (
            <kbd className="ace-topbar-kbd" aria-hidden="true">Ctrl + K</kbd>
          )}
        </div>
      </div>

      <div className="ace-topbar-right">
        {isStudentOrGuest ? (
          <button
            type="button"
            className="ace-topbar-community-btn"
            onClick={openSocialCommunityModal}
            title="Join Official WhatsApp Channel & Groups"
            aria-label="Join Official WhatsApp Channel and Groups"
          >
            <WhatsAppIcon size={16} />
            <span className="ace-topbar-community-text">WhatsApp</span>
            <span className="ace-topbar-community-dot" />
          </button>
        ) : null}

        {user ? (
          <span className={`ace-topbar-role-badge ${ROLE_PILL_CLASSES[role] || 'ace-topbar-role-badge--student'}`}>
            {getRoleLabel(role)}
          </span>
        ) : null}

        <button
          className="ace-topbar-action"
          onClick={() => navigate('/notifications')}
          type="button"
          aria-label="Notifications"
          title="Notifications"
        >
          <BellIcon />
          <span className="ace-topbar-action-dot" />
        </button>

        <ThemeToggle variant="ace" />

        {user ? (
          <button
            className="ace-topbar-user"
            onClick={() => navigate('/profile/edit')}
            type="button"
            title={user?.firstName ? `${user.firstName} ${user?.lastName || ''} — Profile Settings`.trim() : 'Profile Settings'}
            aria-label="Profile Settings"
          >
            {profilePicture ? (
              <img
                className="ace-topbar-avatar ace-topbar-avatar--image"
                src={profilePicture}
                alt={user?.firstName || 'Profile'}
              />
            ) : (
              <div className="ace-topbar-avatar">{initials}</div>
            )}
            <svg className="ace-topbar-user-chevron" viewBox="0 0 24 24" width="14" height="14" fill="none" aria-hidden="true">
              <path d="m6 9 6 6 6-6" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>
        ) : (
          <div className="ace-topbar-auth-actions">
            <button
              className="ace-btn ace-btn--ghost ace-btn--sm"
              onClick={() => navigate('/login')}
              type="button"
            >
              Log In
            </button>
            <button
              className="ace-btn ace-btn--emerald ace-btn--sm"
              onClick={() => navigate('/register')}
              type="button"
            >
              Sign Up
            </button>
          </div>
        )}
      </div>
    </header>
  )
}
