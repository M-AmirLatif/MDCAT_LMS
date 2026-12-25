import { useEffect, useMemo, useRef, useState } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import Sidebar from './Sidebar'
import Topbar from './Topbar'
import '../../styles/platform-pages.css'
import '../../styles/charts.css'
import './AppLayout.css'

export default function AppLayout() {
  const { user } = useAuth()
  const role = user?.role || 'student'
  const location = useLocation()
  const [openSidebarPath, setOpenSidebarPath] = useState(null)
  const sidebarOpen = openSidebarPath === location.pathname
  const [sidebarCollapsed, setSidebarCollapsed] = useState(() => {
    try {
      return localStorage.getItem('mdcat_sidebar_collapsed') === '1'
    } catch {
      return false
    }
  })
  const contentRef = useRef(null)

  const toggleSidebar = () =>
    setOpenSidebarPath((prev) => (prev === location.pathname ? null : location.pathname))
  const closeSidebar = () => setOpenSidebarPath(null)
  const toggleCollapse = () => setSidebarCollapsed((prev) => !prev)

  useEffect(() => {
    try {
      localStorage.setItem('mdcat_sidebar_collapsed', sidebarCollapsed ? '1' : '0')
    } catch {
      // ignore
    }
  }, [sidebarCollapsed])

  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'auto' })
    contentRef.current?.scrollTo({ top: 0, left: 0, behavior: 'auto' })
  }, [location.pathname])

  useEffect(() => {
    if (!sidebarOpen) return undefined
    const prevOverflow = document.body.style.overflow
    const prevTouchAction = document.body.style.touchAction
    document.body.style.overflow = 'hidden'
    document.body.style.touchAction = 'none'
    return () => {
      document.body.style.overflow = prevOverflow
      document.body.style.touchAction = prevTouchAction
    }
  }, [sidebarOpen])

  const layoutClass = useMemo(() => {
    const classes = ['ace-shell']
    if (sidebarCollapsed) classes.push('ace-shell--collapsed')
    return classes.join(' ')
  }, [sidebarCollapsed])

  return (
    <div className={layoutClass} data-role={role}>
      <a href="#app-content" className="skip-to-main">
        Skip to main content
      </a>

      <Sidebar
        isOpen={sidebarOpen}
        onClose={closeSidebar}
        currentPath={location.pathname}
        collapsed={sidebarCollapsed}
        onToggleCollapse={toggleCollapse}
      />

      {sidebarOpen ? (
        <div
          className="ace-shell-overlay"
          onClick={closeSidebar}
          aria-hidden="true"
        />
      ) : null}

      <div className="ace-main">
        <Topbar onMenuClick={toggleSidebar} />
        <main className="ace-content" id="app-content" ref={contentRef}>
          <Outlet />
        </main>
      </div>
    </div>
  )
}
