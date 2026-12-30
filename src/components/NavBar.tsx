import { useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'

export function NavBar() {
  const { user, logout } = useAuth()
  const location = useLocation()
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false)

  const isActive = (path: string) => location.pathname.startsWith(path)

  const isAdminTabActive = ['/admin/users', '/admin/spend', '/admin/jobs', '/admin/sync'].some(isActive)

  return (
    <nav className="navbar">
      <div className="navbar-brand">
        <Link to="/chat" className="navbar-logo">
          1Stop
        </Link>
      </div>
      <div className="navbar-links">
        {user?.role === 'admin' && (
          <Link
            to="/admin/overview"
            className={`navbar-link${isActive('/admin/overview') ? ' active' : ''}`}
          >
            Dashboard
          </Link>
        )}
        <Link
          to="/chat"
          className={`navbar-link${isActive('/chat') ? ' active' : ''}`}
        >
          Chat
        </Link>
        {user?.role === 'admin' && (
          <>
            <Link
              to="/admin/users"
              className={`navbar-link${isAdminTabActive ? ' active' : ''}`}
            >
              Admin
            </Link>
            <Link
              to="/admin/cards"
              className={`navbar-link${isActive('/admin/cards') ? ' active' : ''}`}
            >
              Cards
            </Link>
            <Link
              to="/admin/quarantine"
              className={`navbar-link${isActive('/admin/quarantine') ? ' active' : ''}`}
            >
              Quarantine
            </Link>
            <Link
              to="/admin/audit"
              className={`navbar-link${isActive('/admin/audit') ? ' active' : ''}`}
            >
              Audit
            </Link>
          </>
        )}
        <button
          type="button"
          className="navbar-logout"
          onClick={() => setShowLogoutConfirm(true)}
        >
          Logout
        </button>
      </div>
      {showLogoutConfirm && (
        <div
          className="modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="logout-dialog-title"
        >
          <div className="modal-dialog">
            <p id="logout-dialog-title" className="modal-dialog__message">
              Are you sure you want to logout?
            </p>
            <div className="modal-dialog__actions">
              <button
                type="button"
                className="btn btn--sm btn--secondary"
                onClick={() => setShowLogoutConfirm(false)}
              >
                Cancel
              </button>
              <button
                type="button"
                className="btn btn--sm btn--primary"
                onClick={() => {
                  setShowLogoutConfirm(false)
                  void logout()
                }}
              >
                Confirm
              </button>
            </div>
          </div>
        </div>
      )}
    </nav>
  )
}
