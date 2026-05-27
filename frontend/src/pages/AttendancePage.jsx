import { useState, useEffect } from 'react'
import { useSelector } from 'react-redux'
import { attendanceAPI, usersAPI } from '../services/api'
import { formatDate, formatTime, getStatusColor } from '../lib/utils'
import { toast } from 'sonner'
import { Plus, Search, LogIn, LogOut, Trash2, Edit, ChevronLeft, ChevronRight } from 'lucide-react'

export default function AttendancePage() {
  const { user } = useSelector((s) => s.auth)
  const [records, setRecords] = useState([])
  const [loading, setLoading] = useState(true)
  const [page, setPage] = useState(1)
  const [total, setTotal] = useState(0)
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [dateFilter, setDateFilter] = useState('')
  const [showForm, setShowForm] = useState(false)
  const [users, setUsers] = useState([])
  const [editId, setEditId] = useState(null)
  const [formData, setFormData] = useState({
    user: '', date: new Date().toISOString().split('T')[0],
    status: 'present', check_in: '09:00', check_out: '17:00', notes: '',
  })

  const canManage = user?.role === 'admin' || user?.role === 'teacher'

  useEffect(() => { loadRecords() }, [page, search, statusFilter, dateFilter])
  useEffect(() => { if (canManage) loadUsers() }, [])

  const loadRecords = async () => {
    try {
      setLoading(true)
      const params = { page, search }
      if (statusFilter) params.status = statusFilter
      if (dateFilter) params.date = dateFilter
      const { data } = await attendanceAPI.list(params)
      setRecords(data.results || data)
      setTotal(data.count || 0)
    } catch { toast.error('Failed to load attendance') }
    finally { setLoading(false) }
  }

  const loadUsers = async () => {
    try { const { data } = await usersAPI.list({ page_size: 100 }); setUsers(data.results || data) } catch {}
  }

  const handleCheckIn = async () => {
    try { await attendanceAPI.checkIn(); toast.success('Checked in!'); loadRecords() }
    catch (e) { toast.error(e.response?.data?.detail || 'Check-in failed') }
  }

  const handleCheckOut = async () => {
    try { await attendanceAPI.checkOut(); toast.success('Checked out!'); loadRecords() }
    catch (e) { toast.error(e.response?.data?.detail || 'Check-out failed') }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    try {
      if (editId) { await attendanceAPI.update(editId, formData); toast.success('Updated') }
      else { await attendanceAPI.create(formData); toast.success('Marked') }
      setShowForm(false); setEditId(null); loadRecords()
    } catch (e) { toast.error(e.response?.data?.detail || 'Failed to save') }
  }

  const handleDelete = async (id) => {
    if (!confirm('Delete this record?')) return
    try { await attendanceAPI.delete(id); toast.success('Deleted'); loadRecords() }
    catch { toast.error('Failed to delete') }
  }

  const handleEdit = (r) => {
    setFormData({ user: r.user, date: r.date, status: r.status, check_in: r.check_in || '', check_out: r.check_out || '', notes: r.notes || '' })
    setEditId(r.id); setShowForm(true)
  }

  const totalPages = Math.ceil(total / 20)

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold" style={{ color: 'var(--text-primary)' }}>Attendance</h1>
          <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>{canManage ? 'Manage attendance records' : 'View your attendance'}</p>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <button className="btn btn-secondary btn-sm" onClick={handleCheckIn}><LogIn size={15} /> Check In</button>
          <button className="btn btn-secondary btn-sm" onClick={handleCheckOut}><LogOut size={15} /> Check Out</button>
          {canManage && <button className="btn btn-primary btn-sm" onClick={() => { setEditId(null); setShowForm(true) }}><Plus size={15} /> Mark</button>}
        </div>
      </div>

      {/* Filters */}
      <div className="card p-4">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2" style={{ color: 'var(--text-tertiary)' }} />
            <input type="text" placeholder="Search..." value={search} onChange={(e) => { setSearch(e.target.value); setPage(1) }} className="form-input pl-9" />
          </div>
          <select value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value); setPage(1) }} className="form-input" style={{ maxWidth: 160 }}>
            <option value="">All Status</option>
            <option value="present">Present</option><option value="absent">Absent</option>
            <option value="late">Late</option><option value="leave">Leave</option><option value="half_day">Half Day</option>
          </select>
          <input type="date" value={dateFilter} onChange={(e) => { setDateFilter(e.target.value); setPage(1) }} className="form-input" style={{ maxWidth: 180 }} />
        </div>
      </div>

      {/* Modal */}
      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4" style={{ background: 'rgba(0,0,0,0.5)' }}>
          <div className="card p-6 w-full max-w-md animate-fade-in" style={{ background: 'var(--bg-card)' }}>
            <h3 className="text-lg font-semibold mb-4">{editId ? 'Edit' : 'Mark'} Attendance</h3>
            <form onSubmit={handleSubmit} className="space-y-3">
              <div>
                <label className="block text-sm font-medium mb-1" style={{ color: 'var(--text-secondary)' }}>User</label>
                <select value={formData.user} onChange={(e) => setFormData({...formData, user: e.target.value})} className="form-input" required>
                  <option value="">Select User</option>
                  {users.map(u => <option key={u.id} value={u.id}>{u.full_name || u.username}</option>)}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium mb-1" style={{ color: 'var(--text-secondary)' }}>Date</label>
                  <input type="date" value={formData.date} onChange={(e) => setFormData({...formData, date: e.target.value})} className="form-input" required />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1" style={{ color: 'var(--text-secondary)' }}>Status</label>
                  <select value={formData.status} onChange={(e) => setFormData({...formData, status: e.target.value})} className="form-input">
                    <option value="present">Present</option><option value="absent">Absent</option>
                    <option value="late">Late</option><option value="leave">Leave</option><option value="half_day">Half Day</option>
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div><label className="block text-sm font-medium mb-1" style={{ color: 'var(--text-secondary)' }}>Check In</label>
                  <input type="time" value={formData.check_in} onChange={(e) => setFormData({...formData, check_in: e.target.value})} className="form-input" /></div>
                <div><label className="block text-sm font-medium mb-1" style={{ color: 'var(--text-secondary)' }}>Check Out</label>
                  <input type="time" value={formData.check_out} onChange={(e) => setFormData({...formData, check_out: e.target.value})} className="form-input" /></div>
              </div>
              <div><label className="block text-sm font-medium mb-1" style={{ color: 'var(--text-secondary)' }}>Notes</label>
                <textarea value={formData.notes} onChange={(e) => setFormData({...formData, notes: e.target.value})} className="form-input" rows={2} /></div>
              <div className="flex gap-2 pt-2">
                <button type="submit" className="btn btn-primary flex-1">{editId ? 'Update' : 'Save'}</button>
                <button type="button" className="btn btn-secondary" onClick={() => { setShowForm(false); setEditId(null) }}>Cancel</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Table */}
      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="data-table">
            <thead><tr><th>User</th><th>Department</th><th>Date</th><th>Check In</th><th>Check Out</th><th>Status</th>{canManage && <th>Actions</th>}</tr></thead>
            <tbody>
              {loading ? [...Array(5)].map((_, i) => (
                <tr key={i}>{[...Array(canManage ? 7 : 6)].map((_, j) => <td key={j}><div className="skeleton" style={{ height: 16, width: '80%' }} /></td>)}</tr>
              )) : records.length > 0 ? records.map((r) => (
                <tr key={r.id}>
                  <td className="font-medium">{r.user_name || r.username}</td>
                  <td style={{ color: 'var(--text-secondary)' }}>{r.department_name || '—'}</td>
                  <td>{formatDate(r.date)}</td>
                  <td>{formatTime(r.check_in)}</td>
                  <td>{formatTime(r.check_out)}</td>
                  <td><span className={`badge ${getStatusColor(r.status)}`}>{r.status}</span></td>
                  {canManage && <td><div className="flex gap-1">
                    <button className="btn btn-ghost btn-icon btn-sm" onClick={() => handleEdit(r)}><Edit size={14} /></button>
                    <button className="btn btn-ghost btn-icon btn-sm" style={{ color: 'var(--danger)' }} onClick={() => handleDelete(r.id)}><Trash2 size={14} /></button>
                  </div></td>}
                </tr>
              )) : <tr><td colSpan={canManage ? 7 : 6} className="text-center py-12" style={{ color: 'var(--text-tertiary)' }}>No records found</td></tr>}
            </tbody>
          </table>
        </div>
        {totalPages > 1 && (
          <div className="pagination">
            <button onClick={() => setPage(p => Math.max(1, p-1))} disabled={page === 1}><ChevronLeft size={14} /></button>
            {[...Array(Math.min(5, totalPages))].map((_, i) => <button key={i+1} onClick={() => setPage(i+1)} className={page === i+1 ? 'active' : ''}>{i+1}</button>)}
            <button onClick={() => setPage(p => Math.min(totalPages, p+1))} disabled={page === totalPages}><ChevronRight size={14} /></button>
          </div>
        )}
      </div>
    </div>
  )
}
