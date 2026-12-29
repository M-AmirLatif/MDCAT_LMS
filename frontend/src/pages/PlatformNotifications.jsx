import { useEffect, useMemo, useState } from 'react'
import toast from 'react-hot-toast'
import API, { getCachedApiData, getUserFriendlyErrorMessage } from '../services/api'
import './PlatformPages.css'

const filterOptions = [
  { key: 'all', label: 'All' },
  { key: 'unread', label: 'Unread' },
  { key: 'classes', label: 'Live Classes' },
  { key: 'payments', label: 'Payments' },
  { key: 'system', label: 'System' },
]

const quickFilters = [
  { key: 'urgent', label: 'Urgent' },
  { key: 'classes', label: 'Classes' },
  { key: 'payments', label: 'Payments' },
  { key: 'progress', label: 'Progress' },
]

const toneMeta = {
  purple: { label: 'Progress', chip: 'badge-purple' },
  teal: { label: 'Live Class', chip: 'badge-teal' },
  amber: { label: 'Payments', chip: 'badge-amber' },
  coral: { label: 'System', chip: 'badge-coral' },
}

const getText = (item) => `${item?.type || ''} ${item?.title || ''} ${item?.message || item?.body || ''}`.toLowerCase()

const getNotificationCategory = (item) => {
  const type = String(item?.type || '').toLowerCase()
  const text = getText(item)

  if (text.includes('urgent') || text.includes('critical') || text.includes('important')) return 'urgent'
  if (type === 'lecture' || text.includes('class') || text.includes('lecture') || text.includes('live')) return 'classes'
  if (text.includes('payment') || text.includes('billing') || text.includes('invoice') || text.includes('subscription')) return 'payments'
  if (type === 'test' || text.includes('progress') || text.includes('score') || text.includes('attempt') || text.includes('result')) return 'progress'
  return 'system'
}

const getNotificationTone = (category) => {
  if (category === 'classes') return 'teal'
  if (category === 'payments') return 'amber'
  if (category === 'progress') return 'purple'
  return 'coral'
}

const formatNotificationTime = (value) => {
  const date = value ? new Date(value) : null
  if (!date || Number.isNaN(date.getTime())) return 'Just now'
  const seconds = Math.max(0, Math.floor((Date.now() - date.getTime()) / 1000))
  if (seconds < 60) return 'Just now'
  const minutes = Math.floor(seconds / 60)
  if (minutes < 60) return `${minutes} min ago`
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return `${hours} hr ago`
  const days = Math.floor(hours / 24)
  if (days < 7) return `${days} day${days === 1 ? '' : 's'} ago`
  return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })
}

const normalizeNotification = (item) => {
  const category = getNotificationCategory(item)
  return {
    id: item._id || item.id || item.title,
    title: item.title || 'Notification',
    body: item.message || item.body || '',
    type: item.type || 'general',
    isRead: Boolean(item.isRead),
    category,
    tone: getNotificationTone(category),
    time: formatNotificationTime(item.createdAt || item.updatedAt || item.time),
  }
}

export default function PlatformNotifications() {
  const [notifications, setNotifications] = useState(() => {
    const cached = getCachedApiData('/notifications?limit=100')
    return (cached?.notifications || []).map(normalizeNotification)
  })
  const [activeFilter, setActiveFilter] = useState('all')
  const [loading, setLoading] = useState(() => !getCachedApiData('/notifications?limit=100'))
  const [settingsOpen, setSettingsOpen] = useState(false)

  useEffect(() => {
    let alive = true
    if (!getCachedApiData('/notifications?limit=100')) setLoading(true)

    API.get('/notifications?limit=100')
      .then((res) => {
        if (!alive) return
        setNotifications((res.data.notifications || []).map(normalizeNotification))
      })
      .catch((error) => {
        if (!alive) return
        toast.error(getUserFriendlyErrorMessage(error, 'We could not load notifications right now.'))
        setNotifications([])
      })
      .finally(() => {
        if (alive) setLoading(false)
      })

    return () => {
      alive = false
    }
  }, [])

  const inboxItems = useMemo(() => {
    if (activeFilter === 'all') return notifications
    if (activeFilter === 'unread') return notifications.filter((item) => !item.isRead)
    if (activeFilter === 'system') return notifications.filter((item) => item.category === 'system' || item.category === 'urgent')
    return notifications.filter((item) => item.category === activeFilter)
  }, [activeFilter, notifications])

  const unreadCount = notifications.filter((item) => !item.isRead).length
  const liveClassCount = notifications.filter((item) => item.category === 'classes').length
  const paymentCount = notifications.filter((item) => item.category === 'payments').length
  const systemCount = notifications.filter((item) => item.category === 'system' || item.category === 'urgent').length
  const progressCount = notifications.filter((item) => item.category === 'progress').length

  const markAllRead = async () => {
    if (!notifications.some((item) => !item.isRead)) return

    const previous = notifications
    setNotifications((current) => current.map((item) => ({ ...item, isRead: true })))

    try {
      await API.post('/notifications/mark-all-read')
      toast.success('All notifications marked as read')
    } catch (error) {
      setNotifications(previous)
      toast.error(getUserFriendlyErrorMessage(error, 'We could not mark notifications as read.'))
    }
  }

  const markOneRead = async (notificationId) => {
    const item = notifications.find((notification) => notification.id === notificationId)
    if (!item || item.isRead) return

    setNotifications((current) => current.map((notification) => (
      notification.id === notificationId ? { ...notification, isRead: true } : notification
    )))

    try {
      await API.post('/notifications/mark-as-read', { notificationId })
    } catch (error) {
      setNotifications((current) => current.map((notification) => (
        notification.id === notificationId ? { ...notification, isRead: false } : notification
      )))
      toast.error(getUserFriendlyErrorMessage(error, 'We could not update the notification.'))
    }
  }

  const archiveNotification = async (notificationId) => {
    const previous = notifications
    setNotifications((current) => current.filter((item) => item.id !== notificationId))

    try {
      await API.post('/notifications/archive', { notificationId })
      toast.success('Notification archived')
    } catch (error) {
      setNotifications(previous)
      toast.error(getUserFriendlyErrorMessage(error, 'We could not archive the notification.'))
    }
  }

  const filterLabel = [...filterOptions, ...quickFilters].find((item) => item.key === activeFilter)?.label || 'All'

  return (
    <div className="ace-page">
      <section className="ace-card ace-page-hero">
        <div className="ace-page-hero-copy">
          <div className="ace-kicker">Inbox</div>
          <h1 className="ace-page-title">Notifications</h1>
          <p className="ace-page-sub">
            Track live classes, billing reminders, and study updates from one clear workspace.
          </p>
        </div>
        <div className="ace-actions">
          <button className="ace-btn ace-btn--emerald" type="button" onClick={markAllRead} disabled={unreadCount === 0}>
            Mark all as read
          </button>
          <button className="ace-btn ace-btn--glass" type="button" onClick={() => setSettingsOpen((value) => !value)}>
            {settingsOpen ? 'Hide settings' : 'Notification settings'}
          </button>
        </div>
      </section>

      <div className="ace-stat-grid">
        <div className="ace-card ace-stat-card ace-stat-card--blue">
          <span>Total inbox</span>
          <strong>{loading ? '...' : String(notifications.length).padStart(2, '0')}</strong>
          <small>All active alerts and announcements</small>
        </div>
        <div className="ace-card ace-stat-card ace-stat-card--emerald">
          <span>Unread items</span>
          <strong>{loading ? '...' : String(unreadCount).padStart(2, '0')}</strong>
          <small>New alerts since your last visit</small>
        </div>
        <div className="ace-card ace-stat-card ace-stat-card--gold">
          <span>Payments</span>
          <strong>{loading ? '...' : String(paymentCount).padStart(2, '0')}</strong>
          <small>Subscription and transaction updates</small>
        </div>
        <div className="ace-card ace-stat-card">
          <span>Live Classes</span>
          <strong>{loading ? '...' : String(liveClassCount).padStart(2, '0')}</strong>
          <small>Links and timers for live sessions</small>
        </div>
      </div>

      <div className="ace-grid-split">
        <section className="ace-card ace-panel">
          <div className="ace-panel-head">
            <div>
              <div className="ace-kicker">Active Notifications</div>
              <h2 className="ace-panel-title">Priority inbox</h2>
            </div>
            <span className="ace-badge ace-badge--neutral">{loading ? '...' : inboxItems.length} Active</span>
          </div>

          <div className="ace-tabs">
            {filterOptions.map((item) => (
              <button
                key={item.key}
                className={`ace-tab ${activeFilter === item.key ? 'is-active' : ''}`}
                type="button"
                onClick={() => setActiveFilter(item.key)}
              >
                {item.label}
              </button>
            ))}
          </div>

          <div className="ace-list">
            {inboxItems.map((item) => (
              <article key={item.id} className={`ace-notif-card ${!item.isRead ? 'is-unread' : ''}`}>
                <div className="ace-notif-top">
                  <span className={`ace-badge ${item.tone === 'teal' ? 'ace-badge--emerald' : item.tone === 'amber' ? 'ace-badge--gold' : item.tone === 'red' ? 'ace-badge--coral' : 'ace-badge--blue'}`}>
                    {toneMeta[item.tone]?.label || 'Update'} &bull; {item.isRead ? 'Read' : 'New'}
                  </span>
                  <small>{item.time}</small>
                </div>
                <div>
                  <strong style={{ color: 'var(--ace-text-primary)', fontSize: '14.5px' }}>{item.title}</strong>
                  <p style={{ margin: '4px 0 0', fontSize: '13px', color: 'var(--ace-text-muted)' }}>{item.body}</p>
                </div>
                <div className="ace-actions">
                  <button className="ace-btn ace-btn--glass ace-btn--sm" type="button" onClick={() => markOneRead(item.id)} disabled={item.isRead}>
                    {item.isRead ? 'Read' : 'Mark as read'}
                  </button>
                  <button className="ace-btn ace-btn--ghost ace-btn--sm" type="button" onClick={() => archiveNotification(item.id)}>
                    Archive
                  </button>
                </div>
              </article>
            ))}
            {!loading && inboxItems.length === 0 ? (
              <div className="ace-empty">
                <h3>No notifications here</h3>
                <p>{activeFilter === 'all' ? 'Real class alerts, payment reminders, and announcements will appear here.' : `No ${filterLabel.toLowerCase()} notifications are currently active.`}</p>
              </div>
            ) : null}
          </div>
        </section>

        <aside className="ace-card ace-panel">
          <div className="ace-panel-head">
            <div>
              <div className="ace-kicker">Summary</div>
              <h2 className="ace-panel-title">Inbox breakdown</h2>
            </div>
          </div>

          <div className="ace-list">
            <div className="ace-list-item"><div><strong>Unread</strong></div><span className="ace-badge ace-badge--coral">{String(unreadCount).padStart(2, '0')}</span></div>
            <div className="ace-list-item"><div><strong>Live class alerts</strong></div><span className="ace-badge ace-badge--emerald">{loading ? '...' : String(liveClassCount).padStart(2, '0')}</span></div>
            <div className="ace-list-item"><div><strong>Payment reminders</strong></div><span className="ace-badge ace-badge--gold">{loading ? '...' : String(paymentCount).padStart(2, '0')}</span></div>
            <div className="ace-list-item"><div><strong>System notices</strong></div><span className="ace-badge ace-badge--blue">{loading ? '...' : String(systemCount).padStart(2, '0')}</span></div>
            <div className="ace-list-item"><div><strong>Progress alerts</strong></div><span className="ace-badge ace-badge--neutral">{loading ? '...' : String(progressCount).padStart(2, '0')}</span></div>
          </div>

          <div className="ace-field">
            <label>Quick Filters</label>
            <div className="ace-tabs">
              {quickFilters.map((item) => (
                <button
                  key={item.key}
                  className={`ace-tab ${activeFilter === item.key ? 'is-active' : ''}`}
                  type="button"
                  onClick={() => setActiveFilter(item.key)}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>

          <p style={{ margin: 0, fontSize: '12.5px', color: 'var(--ace-text-muted)' }}>
            {settingsOpen ? 'Archived notifications are hidden from this inbox.' : 'Archive resolved alerts and keep critical broadcasts visible.'}
          </p>

          <button className="ace-btn ace-btn--glass" type="button" onClick={markAllRead} disabled={unreadCount === 0}>
            Mark All Read
          </button>
        </aside>
      </div>
    </div>
  )
}