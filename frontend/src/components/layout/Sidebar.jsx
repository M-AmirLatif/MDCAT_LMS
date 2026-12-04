import { useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { getNavigationForRole, getRoleLabel } from '../../lib/platform'
import { getUserProfilePicture } from '../../utils/assetUrl'
import './Sidebar.css'

const ICONS = {
  dashboard: (
    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" aria-hidden="true">
      <rect x="3.5" y="3.5" width="7" height="8.5" rx="2" stroke="currentColor" strokeWidth="1.9" />
      <rect x="13.5" y="3.5" width="7" height="5.5" rx="2" stroke="currentColor" strokeWidth="1.9" />
      <rect x="13.5" y="12" width="7" height="8.5" rx="2" stroke="currentColor" strokeWidth="1.9" />
      <rect x="3.5" y="15" width="7" height="5.5" rx="2" stroke="currentColor" strokeWidth="1.9" />
    </svg>
  ),
  courses: (
    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" aria-hidden="true">
      <path d="M4 6.5 12 3l8 3.5-8 3.5L4 6.5Z" stroke="currentColor" strokeWidth="1.9" strokeLinejoin="round" />
      <path d="M4 11.5 12 15l8-3.5" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M4 16.5 12 20l8-3.5" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  ),
  performance: (
    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" aria-hidden="true">
      <path d="M4 19V5" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" />
      <path d="M8.5 19v-7" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" />
      <path d="M13 19V8" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" />
      <path d="M17.5 19v-5" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" />
      <path d="M21 19V10" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" />
    </svg>
  ),
  flashcards: (
    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" aria-hidden="true">
      <rect x="5" y="6" width="14" height="14" rx="2.5" stroke="currentColor" strokeWidth="1.9" />
      <path d="M8 3.5h8" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" />
      <path d="M9.5 11.5h5M9.5 15h3.5" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" />
    </svg>
  ),
  live: (
    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" aria-hidden="true">
      <rect x="3.5" y="6.5" width="17" height="11" rx="2.5" stroke="currentColor" strokeWidth="1.9" />
      <path d="m10 10 4.5 2-4.5 2v-4Z" fill="currentColor" />
    </svg>
  ),
  payments: (
    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" aria-hidden="true">
      <rect x="3.5" y="5.5" width="17" height="13" rx="2.5" stroke="currentColor" strokeWidth="1.9" />
      <path d="M3.5 10h17M7.5 14.5h5" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" />
    </svg>
  ),
  notifications: (
    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" aria-hidden="true">
      <path d="M15 17H9a4 4 0 0 1-4-4v-3a7 7 0 1 1 14 0v3a4 4 0 0 1-4 4Z" stroke="currentColor" strokeWidth="1.9" />
      <path d="M10 19.5a2 2 0 0 0 4 0" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" />
    </svg>
  ),
  students: (
    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" aria-hidden="true">
      <circle cx="9" cy="8" r="3" stroke="currentColor" strokeWidth="1.9" />
      <circle cx="16" cy="9.5" r="2.3" stroke="currentColor" strokeWidth="1.9" />
      <path d="M3.5 19.5a5.5 5.5 0 0 1 11 0M14.5 19.5a4 4 0 0 1 6 0" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" />
    </svg>
  ),
  assignments: (
    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" aria-hidden="true">
      <rect x="5" y="3.5" width="14" height="17" rx="2.5" stroke="currentColor" strokeWidth="1.9" />
      <path d="M9 8h6M9 12h6M9 16h4" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" />
    </svg>
  ),
  analytics: (
    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" aria-hidden="true">
      <path d="M4.5 5v14h15" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" />
      <path d="m7.5 14.5 3.5-3.5 2.8 2.8 5.2-5.3" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  ),
  teachers: (
    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" aria-hidden="true">
      <path d="M12 4.5 3 8.5l9 4 9-4-9-4Z" stroke="currentColor" strokeWidth="1.9" strokeLinejoin="round" />
      <path d="M7 11v3.5c0 1.8 2.2 3.5 5 3.5s5-1.7 5-3.5V11" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  ),
  profile: (
    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" aria-hidden="true">
      <circle cx="12" cy="8.5" r="3.5" stroke="currentColor" strokeWidth="1.9" />
      <path d="M4.5 19.5a7.5 7.5 0 0 1 15 0" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" />
    </svg>
  ),
  logout: (
    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" aria-hidden="true">
      <path d="M10 6.5V5a2 2 0 0 1 2-2h6a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-6a2 2 0 0 1-2-2v-1.5" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" />
      <path d="M15 12H3.5m3-3-3 3 3 3" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  ),
}

const ROLE_META = {
  student: { subtitle: 'MDCAT Prep Arena', badgeClass: 'ace-badge--emerald' },
  teacher: { subtitle: 'Faculty Studio', badgeClass: 'ace-badge--blue' },
  admin: { subtitle: 'Operations Console', badgeClass: 'ace-badge--gold' },
}

function getIcon(name) {
  return ICONS[name] || ICONS.dashboard
}

export default function Sidebar({
  isOpen,
  onClose,
  currentPath,
  collapsed = false,
  onToggleCollapse,
}) {
  const navigate = useNavigate()
  const { user, logout } = useAuth()
  const role = user?.role || 'student'
  const sections = getNavigationForRole(role)
  const roleMeta = ROLE_META[role] || ROLE_META.student
  const roleLabel = getRoleLabel(role)
  const initials = `${user?.firstName?.[0] || 'A'}${user?.lastName?.[0] || ''}`.toUpperCase()
  const profilePicture = getUserProfilePicture(user)
  const realStreak = role === 'student' ? Number(user?.currentStreak) || 0 : null

  const sidebarClass = useMemo(() => {
    const classes = ['ace-sidebar']
    if (isOpen) classes.push('ace-sidebar--open')
    if (collapsed) classes.push('ace-sidebar--collapsed')
    return classes.join(' ')
  }, [collapsed, isOpen])

  const go = (path) => {
    navigate(path)
    onClose()
  }

  const handleLogout = () => {
    logout()
    navigate('/login')
  }

  return (
    <aside className={sidebarClass} aria-label="Primary navigation">
      <div className="ace-sidebar-brand">
        <button
          className="ace-sidebar-brand-btn"
          type="button"
          onClick={() => go(user ? '/dashboard' : '/')}
        >
          <div className="ace-sidebar-logo" aria-hidden="true">
            <svg viewBox="0 0 28 28" width="26" height="26" fill="none">
              <path
                d="M14 4 3.5 9.2 14 14.4l10.5-5.2L14 4Z"
                fill="url(#aceCapGrad)"
              />
              <path
                d="M7.5 12.2v5.1c0 2.1 2.9 3.9 6.5 3.9s6.5-1.8 6.5-3.9v-5.1L14 15.4l-6.5-3.2Z"
                fill="rgba(24, 214, 163, 0.35)"
                stroke="#18D6A3"
                strokeWidth="1.6"
                strokeLinejoin="round"
              />
              <path
                d="M23 10.5v6"
                stroke="#FFC857"
                strokeWidth="1.8"
                strokeLinecap="round"
              />
              <defs>
                <linearGradient id="aceCapGrad" x1="3.5" y1="4" x2="24.5" y2="14.4" gradientUnits="userSpaceOnUse">
                  <stop stopColor="#22D3EE" />
                  <stop offset="1" stopColor="#18D6A3" />
                </linearGradient>
              </defs>
            </svg>
          </div>
          <div className="ace-sidebar-brand-copy">
            <div className="ace-sidebar-brand-title">AceMDCAT</div>
            <div className="ace-sidebar-brand-subtitle">{roleMeta.subtitle}</div>
          </div>
        </button>

        <button
          className="ace-sidebar-mobile-close"
          type="button"
          onClick={onClose}
          aria-label="Close navigation"
        >
          <svg viewBox="0 0 24 24" width="20" height="20" fill="none" aria-hidden="true">
            <path d="M6 6l12 12M18 6 6 18" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
          </svg>
        </button>

        <button
          className="ace-sidebar-collapse"
          type="button"
          onClick={onToggleCollapse}
          aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        >
          <svg viewBox="0 0 24 24" width="16" height="16" fill="none" aria-hidden="true">
            <path
              d={collapsed ? 'm10 7 5 5-5 5' : 'm14 7-5 5 5 5'}
              stroke="currentColor"
              strokeWidth="2.1"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </button>
      </div>

      <div className="ace-sidebar-role-strip">
        <span className={`ace-badge ${roleMeta.badgeClass}`}>{roleLabel}</span>
      </div>

      <nav className="ace-sidebar-nav">
        {sections.map((section) => (
          <div key={section.label} className="ace-sidebar-section">
            <div className="ace-sidebar-section-label">{section.label}</div>
            <div className="ace-sidebar-section-items">
              {section.items.map((item) => {
                const isPastPapersPath =
                  currentPath === '/mcqs/past-papers' ||
                  currentPath.startsWith('/mcqs/past-papers/') ||
                  currentPath === '/past-papers' ||
                  currentPath.startsWith('/past-papers/')
                const isFlpsPath =
                  currentPath === '/mcqs/flps' ||
                  currentPath.startsWith('/mcqs/flps/') ||
                  currentPath === '/flps' ||
                  currentPath.startsWith('/flps/')

                let active = false
                if (item.key === 'past-papers' || item.path === '/mcqs/past-papers') {
                  active = isPastPapersPath
                } else if (item.key === 'flps' || item.path === '/mcqs/flps') {
                  active = isFlpsPath
                } else if (
                  (isPastPapersPath || isFlpsPath) &&
                  (item.path === '/teacher/mcqs' || item.path === '/mcqs')
                ) {
                  active = false
                } else {
                  active =
                    currentPath === item.path ||
                    (item.path !== '/dashboard' &&
                      currentPath.startsWith(item.path) &&
                      !(item.path === '/mcqs' && (isPastPapersPath || isFlpsPath))) ||
                    (item.path === '/teacher/mcqs' &&
                      currentPath.startsWith('/mcqs') &&
                      !isPastPapersPath &&
                      !isFlpsPath) ||
                    (item.path === '/teacher/students' && currentPath.startsWith('/test-review')) ||
                    (item.path === '/performance' && currentPath.startsWith('/test-review'))
                }

                return (
                  <button
                    key={item.key}
                    className={`ace-sidebar-item ${active ? 'ace-sidebar-item--active' : ''}`}
                    type="button"
                    onClick={() => go(item.path)}
                    title={collapsed ? item.label : undefined}
                    aria-current={active ? 'page' : undefined}
                  >
                    <span className="ace-sidebar-item-icon">{getIcon(item.icon)}</span>
                    <span className="ace-sidebar-item-label">{item.label}</span>
                    {item.badge ? <span className="ace-sidebar-item-badge">{item.badge}</span> : null}
                  </button>
                )
              })}
            </div>
          </div>
        ))}
      </nav>

      <div className="ace-sidebar-footer">
        {user && realStreak !== null ? (
          <div className="ace-sidebar-streak-card" title="Your practice streak">
            <span className="ace-sidebar-streak-trophy" aria-hidden="true">
              <svg viewBox="0 0 24 24" width="20" height="20" fill="none">
                <path d="M8 4h8v5a4 4 0 0 1-8 0V4Z" fill="rgba(255, 200, 87, 0.25)" stroke="#FFC857" strokeWidth="1.8" />
                <path d="M8 6H5.5a1.5 1.5 0 0 0 0 3H8M16 6h2.5a1.5 1.5 0 0 1 0 3H16M12 13v4M8.5 20h7" stroke="#FFC857" strokeWidth="1.8" strokeLinecap="round" />
              </svg>
            </span>
            <div className="ace-sidebar-streak-copy">
              <span>Your Streak</span>
              <strong>{realStreak} {realStreak === 1 ? 'Day' : 'Days'}</strong>
            </div>
          </div>
        ) : null}

        {user ? (
          <>
            <button
              className="ace-sidebar-usercard"
              type="button"
              onClick={() => go('/profile/edit')}
              title={collapsed ? 'Profile Settings' : undefined}
            >
              {profilePicture ? (
                <img
                  className="ace-sidebar-usercard-avatar ace-sidebar-usercard-avatar--image"
                  src={profilePicture}
                  alt={user?.firstName || 'Profile'}
                />
              ) : (
                <div className="ace-sidebar-usercard-avatar">{initials}</div>
              )}
              <div className="ace-sidebar-usercard-meta">
                <div className="ace-sidebar-usercard-name">
                  {user?.firstName ? `${user.firstName} ${user?.lastName || ''}`.trim() : 'AceMDCAT User'}
                </div>
                <div className="ace-sidebar-usercard-role">{roleLabel}</div>
              </div>
            </button>

            <button
              className="ace-sidebar-item ace-sidebar-item--logout"
              type="button"
              onClick={handleLogout}
              title={collapsed ? 'Logout' : undefined}
            >
              <span className="ace-sidebar-item-icon">{getIcon('logout')}</span>
              <span className="ace-sidebar-item-label">Logout</span>
            </button>
          </>
        ) : (
          <button
            className="ace-sidebar-item ace-sidebar-item--login"
            type="button"
            onClick={() => go('/login')}
            title={collapsed ? 'Sign In' : undefined}
          >
            <span className="ace-sidebar-item-icon">{getIcon('profile')}</span>
            <span className="ace-sidebar-item-label">Sign In</span>
          </button>
        )}
      </div>
    </aside>
  )
}
