import { useSelector, useDispatch } from 'react-redux'
import { useNavigate } from 'react-router-dom'
import { toggleTheme, toggleMobileSidebar } from '../../store/uiSlice'
import { logout } from '../../store/authSlice'
import { authAPI } from '../../services/api'
import { Sun, Moon, Menu, LogOut, User, Bell } from 'lucide-react'
import { getInitials } from '../../lib/utils'
import { toast } from 'sonner'
import { useState, useRef, useEffect } from 'react'

export default function Navbar() {
  const dispatch = useDispatch()
  const navigate = useNavigate()
  const { theme } = useSelector((s) => s.ui)
  const { user, refreshToken } = useSelector((s) => s.auth)
  const [dropdownOpen, setDropdownOpen] = useState(false)
  const dropdownRef = useRef(null)

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setDropdownOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  const handleLogout = async () => {
    try {
      await authAPI.logout(refreshToken)
    } catch {
      // Ignore — logout anyway
    }
    dispatch(logout())
    navigate('/login')
    toast.success('Logged out successfully')
  }

  return (
    <header
      className="sticky top-0 z-30 flex items-center justify-between px-4 md:px-6"
      style={{
        height: 64,
        background: 'var(--bg-secondary)',
        borderBottom: '1px solid var(--border)',
        backdropFilter: 'blur(12px)',
      }}
    >
      {/* Left — mobile menu + title */}
      <div className="flex items-center gap-3">
        <button
          className="md:hidden btn-icon btn-ghost"
          onClick={() => dispatch(toggleMobileSidebar())}
        >
          <Menu size={20} />
        </button>
      </div>

      {/* Right — actions */}
      <div className="flex items-center gap-2">
        {/* Notification bell */}
        <button className="btn btn-ghost btn-icon relative" title="Notifications">
          <Bell size={18} />
          <span
            className="absolute top-1 right-1 w-2 h-2 rounded-full"
            style={{ background: 'var(--danger)' }}
          />
        </button>

        {/* Theme toggle */}
        <button
          className="btn btn-ghost btn-icon"
          onClick={() => dispatch(toggleTheme())}
          title={`Switch to ${theme === 'light' ? 'dark' : 'light'} mode`}
        >
          {theme === 'light' ? <Moon size={18} /> : <Sun size={18} />}
        </button>

        {/* User dropdown */}
        <div className="relative" ref={dropdownRef}>
          <button
            className="flex items-center gap-2.5 py-1.5 px-2 rounded-lg transition-colors"
            onClick={() => setDropdownOpen(!dropdownOpen)}
            style={{ background: dropdownOpen ? 'var(--bg-tertiary)' : 'transparent' }}
          >
            <div
              className="w-8 h-8 rounded-full flex items-center justify-center text-xs font-semibold text-white"
              style={{ background: 'linear-gradient(135deg, var(--primary), var(--accent))' }}
            >
              {getInitials(user?.full_name || user?.username)}
            </div>
            <div className="hidden md:block text-left">
              <p className="text-sm font-medium" style={{ color: 'var(--text-primary)', lineHeight: 1.2 }}>
                {user?.full_name || user?.username}
              </p>
              <p className="text-xs capitalize" style={{ color: 'var(--text-tertiary)' }}>
                {user?.role}
              </p>
            </div>
          </button>

          {/* Dropdown menu */}
          {dropdownOpen && (
            <div
              className="absolute right-0 mt-1 w-56 py-1 rounded-lg animate-fade-in"
              style={{
                background: 'var(--bg-card)',
                border: '1px solid var(--border)',
                boxShadow: 'var(--shadow-lg)',
              }}
            >
              <div className="px-3 py-2 md:hidden" style={{ borderBottom: '1px solid var(--border)' }}>
                <p className="text-sm font-medium">{user?.full_name || user?.username}</p>
                <p className="text-xs capitalize" style={{ color: 'var(--text-tertiary)' }}>
                  {user?.role}
                </p>
              </div>

              <button
                className="w-full flex items-center gap-2.5 px-3 py-2 text-sm transition-colors text-left"
                style={{ color: 'var(--text-secondary)' }}
                onClick={() => { navigate('/profile'); setDropdownOpen(false) }}
                onMouseEnter={(e) => e.currentTarget.style.background = 'var(--bg-tertiary)'}
                onMouseLeave={(e) => e.currentTarget.style.background = 'transparent'}
              >
                <User size={16} /> Profile
              </button>

              <div style={{ borderTop: '1px solid var(--border)', margin: '0.25rem 0' }} />

              <button
                className="w-full flex items-center gap-2.5 px-3 py-2 text-sm transition-colors text-left"
                style={{ color: 'var(--danger)' }}
                onClick={handleLogout}
                onMouseEnter={(e) => e.currentTarget.style.background = 'var(--bg-tertiary)'}
                onMouseLeave={(e) => e.currentTarget.style.background = 'transparent'}
              >
                <LogOut size={16} /> Logout
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  )
}
