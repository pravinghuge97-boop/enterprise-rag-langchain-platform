import { useState, useCallback } from 'react'
import Sidebar from './Sidebar'
import NotificationPanel from './NotificationPanel'
import { Menu } from 'lucide-react'
import './AppLayout.css'

export default function AppLayout({ children, title, actions }) {
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false)

  const openSidebar  = useCallback(() => setMobileSidebarOpen(true),  [])
  const closeSidebar = useCallback(() => setMobileSidebarOpen(false), [])

  return (
    <div className="app-layout">
      <div className="bg-mesh" />

      {/* Mobile sidebar overlay */}
      {mobileSidebarOpen && (
        <div
          className="app-sidebar-overlay"
          onClick={closeSidebar}
          aria-hidden="true"
        />
      )}

      <Sidebar mobileOpen={mobileSidebarOpen} onMobileClose={closeSidebar} />

      <main className="app-main">
        <header className="app-header">
          <div className="app-header-left">
            {/* Hamburger — visible only on mobile */}
            <button
              className="app-hamburger"
              onClick={openSidebar}
              aria-label="Open navigation"
            >
              <Menu size={20} />
            </button>

            {title && (
              <h1 className="app-header-title">{title}</h1>
            )}
          </div>

          <div className="app-header-actions">
            {actions}
            <NotificationPanel />
          </div>
        </header>

        <div className="app-content">{children}</div>
      </main>
    </div>
  )
}
