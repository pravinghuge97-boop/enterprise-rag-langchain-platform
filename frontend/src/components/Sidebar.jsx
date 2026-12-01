import { useState } from 'react'
import { NavLink, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { useApp } from '../context/AppContext'
import { LayoutDashboard, FolderOpen, GitBranch, Users, MessageSquare, Trash2, LogOut, Layers, Share2, X } from 'lucide-react'
import ConfirmModal from './ConfirmModal'
import './Sidebar.css'

const NAV_ITEMS = [
  { to: '/dashboard',   icon: LayoutDashboard, label: 'Dashboard' },
  { to: '/collections', icon: FolderOpen,      label: 'Collections' },
  { to: '/pipeline',    icon: GitBranch,        label: 'Pipeline' },
]

export default function Sidebar({ mobileOpen = false, onMobileClose }) {
  const { user, logout } = useAuth()
  const { pipelines, sessions, activeSessionIds, updateSessionMessages, cleanAllData, sharedChats } = useApp()
  const [deleteModal, setDeleteModal] = useState({ open: false, pipeline: null })
  const [cleanAllModal, setCleanAllModal] = useState(false)
  const [alertModal, setAlertModal] = useState({ open: false, title: '', message: '', variant: 'warning' })

  const navigate = useNavigate()
  const donePipelines = pipelines.filter(p => p.status === 'done')
  const handleLogout = () => { logout(); navigate('/login') }

  const handleNavClick = () => {
    // Close mobile sidebar on nav click
    if (onMobileClose) onMobileClose()
  }

  return (
    <aside className={`sidebar${mobileOpen ? ' sidebar-mobile-open' : ''}`}>
      {/* Mobile close button */}
      <button
        className="sidebar-mobile-close"
        onClick={onMobileClose}
        aria-label="Close navigation"
      >
        <X size={18} />
      </button>

      {/* Logo */}
      <div className="sidebar-logo">
        <div className="sidebar-logo-icon">
          <Layers size={18} color="#ffffff" />
        </div>
        <div>
          <div className="sidebar-logo-name">RAG Platform</div>
        </div>
      </div>

      {/* Navigation */}
      <nav className="sidebar-nav">
        {NAV_ITEMS.map(item => {
          const Icon = item.icon
          return (
            <NavLink
              key={item.to}
              to={item.to}
              onClick={handleNavClick}
              className={({ isActive }) => `sidebar-link${isActive ? ' active' : ''}`}
            >
              <span className="sidebar-link-icon"><Icon size={18} /></span>
              <span>{item.label}</span>
              {item.to === '/pipeline' && donePipelines.length > 0 && (
                <span className="sidebar-badge">{donePipelines.length}</span>
              )}
            </NavLink>
          )
        })}

        {user?.role === 'admin' && (
          <NavLink
            to="/admin/users"
            onClick={handleNavClick}
            className={({ isActive }) => `sidebar-link${isActive ? ' active' : ''}`}
          >
            <span className="sidebar-link-icon"><Users size={18} /></span>
            <span>Users</span>
          </NavLink>
        )}

        {/* Active Chats */}
        <div className="sidebar-section-label">
          <span>Active Chats</span>
        </div>

        {donePipelines.length > 0 ? (
          donePipelines.map(p => (
            <NavLink
              key={p.id}
              to={`/chat/${p.id}`}
              onClick={handleNavClick}
              className={({ isActive }) =>
                `sidebar-link sidebar-link-chat${isActive ? ' active' : ''}`
              }
            >
              <span className="sidebar-link-icon"><MessageSquare size={16} /></span>
              <span className="sidebar-link-chat-name">{p.name}</span>
            </NavLink>
          ))
        ) : (
          <div className="sidebar-empty-chats">
            <span>No active pipelines</span>
          </div>
        )}

        {/* Shared Chats */}
        {sharedChats && sharedChats.length > 0 && (
          <>
            <div className="sidebar-section-label">
              <span>Shared Chats</span>
            </div>
            {sharedChats.map(s => (
              <NavLink
                key={s.id}
                to={`/chat/shared/${s.id}`}
                onClick={handleNavClick}
                className={({ isActive }) =>
                  `sidebar-link sidebar-link-chat${isActive ? ' active' : ''}`
                }
              >
                <span className="sidebar-link-icon sidebar-link-icon-shared"><Share2 size={16} /></span>
                <span className="sidebar-link-chat-name">
                  {s.name || `Chat ${s.id.substring(0, 4)}`}
                </span>
                <span className="sidebar-permission-badge">{s.permission}</span>
              </NavLink>
            ))}
          </>
        )}
      </nav>

      {/* Confirm: clear chat messages */}
      <ConfirmModal
        open={deleteModal.open}
        title="Delete Chat Messages?"
        message={`Are you sure you want to clear/delete all chat messages for "${deleteModal.pipeline?.name}"? The pipeline config itself will NOT be deleted.`}
        confirmLabel="Clear"
        cancelLabel="Cancel"
        variant="danger"
        onConfirm={async () => {
          if (deleteModal.pipeline) {
            try {
              const pipeSessions = sessions[deleteModal.pipeline.id] || []
              if (pipeSessions.length > 0) {
                const activeSessId = activeSessionIds[deleteModal.pipeline.id] || pipeSessions[0].id
                updateSessionMessages(deleteModal.pipeline.id, activeSessId, prev => [prev[0]])
              }
            } catch (err) {
              console.error(err)
            }
          }
          setDeleteModal({ open: false, pipeline: null })
        }}
        onCancel={() => setDeleteModal({ open: false, pipeline: null })}
      />

      {/* Admin: Clean All Data */}
      {user?.role === 'admin' && (
        <div className="sidebar-admin-action">
          <button className="sidebar-clean-btn" onClick={() => setCleanAllModal(true)}>
            <Trash2 size={15} />
            Clean All Data
          </button>
        </div>
      )}

      <ConfirmModal
        open={cleanAllModal}
        title="Clean All Data"
        message="Are you sure you want to clean all data? This will permanently delete all pipelines, collections, uploaded files, and vector DB data. Only users will be kept."
        confirmLabel="Clean All"
        cancelLabel="Cancel"
        variant="danger"
        onConfirm={async () => {
          try {
            await cleanAllData()
            setCleanAllModal(false)
          } catch (err) {
            console.error(err)
            setCleanAllModal(false)
            setAlertModal({ open: true, title: 'Error', message: 'Failed to clean all data. Please try again.', variant: 'warning' })
          }
        }}
        onCancel={() => setCleanAllModal(false)}
      />

      <ConfirmModal
        open={alertModal.open}
        title={alertModal.title}
        message={alertModal.message}
        confirmLabel="OK"
        variant={alertModal.variant}
        showCancel={false}
        onConfirm={() => setAlertModal({ ...alertModal, open: false })}
        onCancel={() => setAlertModal({ ...alertModal, open: false })}
      />

      {/* User footer */}
      <div className="sidebar-footer">
        <div className="sidebar-user">
          <div className="sidebar-avatar">
            {user?.username?.[0]?.toUpperCase() || 'A'}
          </div>
          <div className="sidebar-user-info">
            <div className="sidebar-user-name">{user?.username || 'admin'}</div>
            <div className="sidebar-user-role">{user?.role || 'Admin'}</div>
          </div>
          <button className="sidebar-logout" onClick={handleLogout} title="Logout">
            <LogOut size={16} />
          </button>
        </div>
      </div>
    </aside>
  )
}