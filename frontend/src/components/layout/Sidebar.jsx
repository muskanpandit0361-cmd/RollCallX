import { NavLink, useLocation } from 'react-router-dom'
import { useSelector, useDispatch } from 'react-redux'
import { toggleSidebar, closeMobileSidebar } from '../../store/uiSlice'
import {
  LayoutDashboard, Users, CalendarCheck, Building2, FileText,
  Shield, ChevronLeft, ChevronRight, X, LogOut, ClipboardList
} from 'lucide-react'

const navItems = [
  { path: '/dashboard', label: 'Dashboard', icon: LayoutDashboard, roles: ['admin', 'teacher', 'student'] },
  { path: '/attendance', label: 'Attendance', icon: CalendarCheck, roles: ['admin', 'teacher', 'student'] },
  { path: '/users', label: 'Users', icon: Users, roles: ['admin', 'teacher'] },
  { path: '/departments', label: 'Departments', icon: Building2, roles: ['admin', 'teacher'] },
  { path: '/leaves', label: 'Leave Requests', icon: ClipboardList, roles: ['admin', 'teacher', 'student'] },
  { path: '/reports', label: 'Reports', icon: FileText, roles: ['admin', 'teacher'] },
  { path: '/audit-logs', label: 'Audit Logs', icon: Shield, roles: ['admin'] },
]

export default function Sidebar() {
  const dispatch = useDispatch()
  const { sidebarOpen, sidebarMobileOpen } = useSelector((s) => s.ui)
  const { user } = useSelector((s) => s.auth)
  const location = useLocation()

  const userRole = user?.role || 'student'
  const filteredItems = navItems.filter((item) => item.roles.includes(userRole))

  return (
    <>
      {/* Mobile overlay */}
      {sidebarMobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/50 md:hidden"
          onClick={() => dispatch(closeMobileSidebar())}
        />
      )}

      <aside
        className={`fixed top-0 left-0 z-50 h-screen flex flex-col transition-all duration-300 ease-in-out ${
          sidebarMobileOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'
        }`}
        style={{
          width: sidebarOpen ? 260 : 72,
          background: 'var(--bg-sidebar)',
          borderRight: '1px solid rgba(255,255,255,0.06)',
        }}
      >
        {/* Logo */}
        <div
          className="flex items-center justify-between px-4 flex-shrink-0"
          style={{ height: 64, borderBottom: '1px solid rgba(255,255,255,0.06)' }}
        >
          {sidebarOpen && (
            <div className="flex items-center gap-2.5 animate-fade-in">
              <div
                className="w-8 h-8 rounded-lg flex items-center justify-center font-bold text-white text-sm"
                style={{ background: 'linear-gradient(135deg, var(--primary), var(--accent))' }}
              >
                R
              </div>
              <span className="font-bold text-base" style={{ color: 'var(--text-sidebar-active)' }}>
                RollCallX
              </span>
            </div>
          )}

          {!sidebarOpen && (
            <div
              className="w-8 h-8 rounded-lg flex items-center justify-center font-bold text-white text-sm mx-auto"
              style={{ background: 'linear-gradient(135deg, var(--primary), var(--accent))' }}
            >
              R
            </div>
          )}

          {/* Mobile close */}
          <button
            className="md:hidden btn-icon"
            onClick={() => dispatch(closeMobileSidebar())}
            style={{ color: 'var(--text-sidebar)' }}
          >
            <X size={18} />
          </button>
        </div>

        {/* Navigation */}
        <nav className="flex-1 py-3 px-2 overflow-y-auto">
          <div className="space-y-0.5">
            {filteredItems.map((item) => {
              const Icon = item.icon
              const isActive = location.pathname.startsWith(item.path)

              return (
                <NavLink
                  key={item.path}
                  to={item.path}
                  onClick={() => dispatch(closeMobileSidebar())}
                  className="flex items-center gap-3 px-3 py-2.5 rounded-lg transition-all duration-200 group"
                  style={{
                    background: isActive ? 'rgba(99,102,241,0.15)' : 'transparent',
                    color: isActive ? '#a5b4fc' : 'var(--text-sidebar)',
                  }}
                  onMouseEnter={(e) => {
                    if (!isActive) e.currentTarget.style.background = 'var(--bg-sidebar-hover)'
                  }}
                  onMouseLeave={(e) => {
                    if (!isActive) e.currentTarget.style.background = 'transparent'
                  }}
                >
                  <Icon
                    size={20}
                    style={{
                      color: isActive ? 'var(--primary)' : 'var(--text-sidebar)',
                      flexShrink: 0,
                    }}
                  />
                  {sidebarOpen && (
                    <span className="text-sm font-medium truncate">{item.label}</span>
                  )}
                  {isActive && (
                    <div
                      className="absolute left-0 w-[3px] h-6 rounded-r-full"
                      style={{ background: 'var(--primary)' }}
                    />
                  )}
                </NavLink>
              )
            })}
          </div>
        </nav>

        {/* Collapse toggle — desktop only */}
        <div
          className="hidden md:flex items-center justify-center py-3 flex-shrink-0"
          style={{ borderTop: '1px solid rgba(255,255,255,0.06)' }}
        >
          <button
            onClick={() => dispatch(toggleSidebar())}
            className="flex items-center justify-center w-8 h-8 rounded-lg transition-colors"
            style={{ color: 'var(--text-sidebar)', background: 'var(--bg-sidebar-hover)' }}
          >
            {sidebarOpen ? <ChevronLeft size={16} /> : <ChevronRight size={16} />}
          </button>
        </div>
      </aside>
    </>
  )
}
