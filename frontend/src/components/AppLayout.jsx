import { useSelector } from 'react-redux'
import { Outlet } from 'react-router-dom'
import Sidebar from './layout/Sidebar'
import Navbar from './layout/Navbar'

export default function AppLayout() {
  const { sidebarOpen } = useSelector((s) => s.ui)

  return (
    <div className="app-layout">
      <Sidebar />
      <div className={`main-content ${!sidebarOpen ? 'collapsed' : ''}`}>
        <Navbar />
        <main className="p-4 md:p-6">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
