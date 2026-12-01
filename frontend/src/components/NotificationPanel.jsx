import { useState, useRef, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useApp } from '../context/AppContext'
import { Bell, BellOff, Check, Trash2, FolderOpen, MessageSquare, ChevronRight } from 'lucide-react'
import { motion, AnimatePresence } from 'framer-motion'
import './NotificationPanel.css'

/* ─── Relative time helper ──────────────────────────────────── */
function relativeTime(isoString) {
  if (!isoString) return ''
  const diff = Date.now() - new Date(isoString).getTime()
  const mins  = Math.floor(diff / 60000)
  const hours = Math.floor(diff / 3600000)
  const days  = Math.floor(diff / 86400000)

  if (mins  < 1)   return 'Just now'
  if (mins  < 60)  return `${mins}m ago`
  if (hours < 24)  return `${hours}h ago`
  if (days  < 7)   return `${days}d ago`
  return new Date(isoString).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })
}

/* ─── Notification type detection ──────────────────────────── */
function getNotifType(message = '') {
  const m = message.toLowerCase()
  if (m.includes('collection')) return 'collection'
  if (m.includes('chat'))       return 'chat'
  return 'default'
}

/* ─── NotificationIcon by type ───────────────────────────── */
function NotifTypeIcon({ type }) {
  if (type === 'collection') return <div className="notif-icon collection"><FolderOpen size={16} /></div>
  if (type === 'chat')       return <div className="notif-icon chat"><MessageSquare size={16} /></div>
  return <div className="notif-icon default"><Bell size={16} /></div>
}

/* ─── Main component ─────────────────────────────────────── */
export default function NotificationPanel() {
  const navigate = useNavigate()
  const { notifications, refreshNotifications, markNotifRead, markAllNotifsRead, deleteNotif, deleteAllNotifs } = useApp()

  const [open, setOpen] = useState(false)
  const wrapperRef = useRef(null)

  const unreadCount = notifications.filter(n => !n.read).length
  const hasUnread   = unreadCount > 0

  // Click outside to close
  useEffect(() => {
    if (!open) return
    function handleClick(e) {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target)) {
        setOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClick)
    return () => document.removeEventListener('mousedown', handleClick)
  }, [open])

  /* ── Handlers ── */
  const handleOpen = () => setOpen(prev => !prev)

  const handleItemClick = async (notif) => {
    // Mark as read optimistically
    if (!notif.read) {
      try { await markNotifRead(notif.id) } catch (_) {}
    }
    // Navigate based on link field
    if (notif.link) {
      navigate(notif.link)
    }
    setOpen(false)
  }

  const handleMarkRead = async (e, notif) => {
    e.stopPropagation()
    if (!notif.read) {
      try { await markNotifRead(notif.id) } catch (_) {}
    }
  }

  const handleDelete = async (e, notif) => {
    e.stopPropagation()
    try { await deleteNotif(notif.id) } catch (_) {}
  }

  const handleMarkAllRead = async () => {
    try { await markAllNotifsRead() } catch (_) {}
  }

  const handleClearAll = async () => {
    try { await deleteAllNotifs() } catch (_) {}
  }

  /* ── Render ── */
  return (
    <div ref={wrapperRef} className="notif-wrapper">
      {/* Bell Button */}
      <button
        className="notif-bell-btn"
        onClick={handleOpen}
        title="Notifications"
        aria-label={`Notifications${hasUnread ? ` (${unreadCount} unread)` : ''}`}
      >
        <Bell size={20} className={hasUnread ? 'animate-ringing' : ''} />
        <AnimatePresence>
          {hasUnread && (
            <motion.span
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              exit={{ scale: 0 }}
              className="notif-badge"
              aria-live="polite"
            >
              {unreadCount > 99 ? '99+' : unreadCount}
            </motion.span>
          )}
        </AnimatePresence>
      </button>

      {/* Panel */}
      <AnimatePresence>
        {open && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.15 }}
              className="notif-overlay"
              onClick={() => setOpen(false)}
            />
            <motion.div
              initial={{ opacity: 0, y: -10, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -10, scale: 0.95 }}
              transition={{ duration: 0.2, ease: "easeOut" }}
              className="notif-panel"
              role="dialog"
              aria-label="Notifications panel"
            >
              {/* Header */}
              <div className="notif-header">
                <div className="notif-header-left">
                  <span className="notif-header-title">Notifications</span>
                  {notifications.length > 0 && (
                    <span className="notif-header-count">{notifications.length}</span>
                  )}
                </div>
                <div className="notif-header-actions">
                  {hasUnread && (
                    <button className="notif-action-btn read-all" onClick={handleMarkAllRead} title="Mark all as read">
                      <Check size={14} /> All read
                    </button>
                  )}
                  {notifications.length > 0 && (
                    <>
                      {hasUnread && <div className="notif-action-divider" />}
                      <button className="notif-action-btn clear-all" onClick={handleClearAll} title="Clear all notifications">
                        <Trash2 size={14} /> Clear all
                      </button>
                    </>
                  )}
                </div>
              </div>

              {/* List */}
              <div className="notif-list">
                {notifications.length === 0 ? (
                  <div className="notif-empty">
                    <div className="notif-empty-icon">
                      <BellOff size={28} />
                    </div>
                    <p className="notif-empty-title">All caught up!</p>
                    <p className="notif-empty-sub">No notifications yet. When someone shares a collection or chat with you, it'll appear here.</p>
                  </div>
                ) : (
                  <AnimatePresence>
                    {notifications.map(notif => {
                      const type = getNotifType(notif.message)
                      return (
                        <motion.div
                          layout
                          initial={{ opacity: 0, x: -10 }}
                          animate={{ opacity: 1, x: 0 }}
                          exit={{ opacity: 0, scale: 0.95 }}
                          key={notif.id}
                          className={`notif-item ${notif.read ? '' : 'unread'}`}
                          onClick={() => handleItemClick(notif)}
                          role="button"
                          tabIndex={0}
                          onKeyDown={e => e.key === 'Enter' && handleItemClick(notif)}
                        >
                          {/* Unread dot */}
                          <div className="notif-unread-indicator">
                            {!notif.read && <span className="notif-unread-dot" aria-hidden />}
                          </div>

                          {/* Type icon */}
                          <NotifTypeIcon type={type} />

                          {/* Content */}
                          <div className="notif-content">
                            <div className="notif-message">{notif.message}</div>
                            <div className="notif-time">
                              {relativeTime(notif.created_at)}
                              {notif.link && (
                                <>
                                  <span className="notif-time-dot" />
                                  <span className="notif-link-hint">
                                    {type === 'collection' ? 'View collection' : type === 'chat' ? 'Open chat' : 'View'}
                                    <ChevronRight size={12} />
                                  </span>
                                </>
                              )}
                            </div>
                          </div>

                          {/* Per-item actions */}
                          <div className="notif-item-actions">
                            {!notif.read && (
                              <button
                                className="notif-item-btn mark-read"
                                onClick={e => handleMarkRead(e, notif)}
                                title="Mark as read"
                              >
                                <Check size={14} />
                              </button>
                            )}
                            <button
                              className="notif-item-btn delete"
                              onClick={e => handleDelete(e, notif)}
                              title="Delete notification"
                            >
                              <Trash2 size={14} />
                            </button>
                          </div>
                        </motion.div>
                      )
                    })}
                  </AnimatePresence>
                )}
              </div>

              {/* Footer */}
              {notifications.length > 0 && (
                <div className="notif-footer">
                  <span className="notif-footer-text">
                    {unreadCount > 0
                      ? `${unreadCount} unread · ${notifications.length} total`
                      : `${notifications.length} notification${notifications.length !== 1 ? 's' : ''} · All read`}
                  </span>
                </div>
              )}
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  )
}
