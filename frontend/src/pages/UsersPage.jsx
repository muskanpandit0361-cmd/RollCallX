import { useState, useEffect } from 'react'
import { usersAPI, departmentsAPI } from '../services/api'
import { getStatusColor, formatDate } from '../lib/utils'
import { toast } from 'sonner'
import { Plus, Search, Trash2, Edit, ChevronLeft, ChevronRight, UserPlus, ToggleLeft, ToggleRight } from 'lucide-react'

export default function UsersPage() {
  const [users, setUsers] = useState([])
  const [loading, setLoading] = useState(true)
  const [page, setPage] = useState(1)
  const [total, setTotal] = useState(0)
  const [search, setSearch] = useState('')
  const [roleFilter, setRoleFilter] = useState('')
  const [departments, setDepartments] = useState([])
  const [showForm, setShowForm] = useState(false)
  const [editId, setEditId] = useState(null)
  const [formData, setFormData] = useState({
    username: '', email: '', password: '', confirm_password: '',
    first_name: '', last_name: '', role: 'student', department: '', phone: '', employee_id: '',
  })

  useEffect(() => { loadUsers() }, [page, search, roleFilter])
  useEffect(() => { loadDepts() }, [])

  const loadUsers = async () => {
    try {
      setLoading(true)
      const params = { page, search }
      if (roleFilter) params.role = roleFilter
      const { data } = await usersAPI.list(params)
      setUsers(data.results || data)
      setTotal(data.count || 0)
    } catch { toast.error('Failed to load users') }
    finally { setLoading(false) }
  }

  const loadDepts = async () => {
    try { const { data } = await departmentsAPI.list({ page_size: 50 }); setDepartments(data.results || data) } catch {}
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    try {
      if (editId) {
        const { password, confirm_password, username, ...updateData } = formData
        await usersAPI.update(editId, updateData)
        toast.success('User updated')
      } else {
        await usersAPI.create(formData)
        toast.success('User created')
      }
      setShowForm(false); setEditId(null); resetForm(); loadUsers()
    } catch (e) {
      const errors = e.response?.data
      if (errors && typeof errors === 'object') {
        Object.values(errors).flat().forEach(msg => toast.error(String(msg)))
      } else { toast.error('Failed to save') }
    }
  }

  const handleDelete = async (id) => {
    if (!confirm('Delete this user?')) return
    try { await usersAPI.delete(id); toast.success('Deleted'); loadUsers() }
    catch { toast.error('Failed to delete') }
  }

  const handleToggleActive = async (id) => {
    try { await usersAPI.toggleActive(id); toast.success('Status updated'); loadUsers() }
    catch { toast.error('Failed to update') }
  }

  const handleEdit = (u) => {
    setFormData({
      username: u.username, email: u.email, password: '', confirm_password: '',
      first_name: u.first_name, last_name: u.last_name, role: u.role,
      department: u.department || '', phone: u.phone || '', employee_id: u.employee_id || '',
    })
    setEditId(u.id); setShowForm(true)
  }

  const resetForm = () => setFormData({
    username: '', email: '', password: '', confirm_password: '',
    first_name: '', last_name: '', role: 'student', department: '', phone: '', employee_id: '',
  })

  const totalPages = Math.ceil(total / 20)

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold" style={{ color: 'var(--text-primary)' }}>Users</h1>
          <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>Manage system users and roles</p>
        </div>
        <button className="btn btn-primary btn-sm" onClick={() => { setEditId(null); resetForm(); setShowForm(true) }}>
          <UserPlus size={15} /> Add User
        </button>
      </div>

      <div className="card p-4">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2" style={{ color: 'var(--text-tertiary)' }} />
            <input type="text" placeholder="Search users..." value={search} onChange={(e) => { setSearch(e.target.value); setPage(1) }} className="form-input pl-9" />
          </div>
          <select value={roleFilter} onChange={(e) => { setRoleFilter(e.target.value); setPage(1) }} className="form-input" style={{ maxWidth: 160 }}>
            <option value="">All Roles</option>
            <option value="admin">Admin</option><option value="teacher">Teacher</option><option value="student">Student</option>
          </select>
        </div>
      </div>

      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4" style={{ background: 'rgba(0,0,0,0.5)' }}>
          <div className="card p-6 w-full max-w-lg animate-fade-in overflow-y-auto" style={{ background: 'var(--bg-card)', maxHeight: '90vh' }}>
            <h3 className="text-lg font-semibold mb-4">{editId ? 'Edit' : 'Create'} User</h3>
            <form onSubmit={handleSubmit} className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div><label className="block text-sm font-medium mb-1" style={{ color: 'var(--text-secondary)' }}>First Name</label>
                  <input type="text" value={formData.first_name} onChange={(e) => setFormData({...formData, first_name: e.target.value})} className="form-input" required /></div>
                <div><label className="block text-sm font-medium mb-1" style={{ color: 'var(--text-secondary)' }}>Last Name</label>
                  <input type="text" value={formData.last_name} onChange={(e) => setFormData({...formData, last_name: e.target.value})} className="form-input" required /></div>
              </div>
              {!editId && <div><label className="block text-sm font-medium mb-1" style={{ color: 'var(--text-secondary)' }}>Username</label>
                <input type="text" value={formData.username} onChange={(e) => setFormData({...formData, username: e.target.value})} className="form-input" required /></div>}
              <div><label className="block text-sm font-medium mb-1" style={{ color: 'var(--text-secondary)' }}>Email</label>
                <input type="email" value={formData.email} onChange={(e) => setFormData({...formData, email: e.target.value})} className="form-input" required /></div>
              {!editId && <div className="grid grid-cols-2 gap-3">
                <div><label className="block text-sm font-medium mb-1" style={{ color: 'var(--text-secondary)' }}>Password</label>
                  <input type="password" value={formData.password} onChange={(e) => setFormData({...formData, password: e.target.value})} className="form-input" required minLength={8} /></div>
                <div><label className="block text-sm font-medium mb-1" style={{ color: 'var(--text-secondary)' }}>Confirm Password</label>
                  <input type="password" value={formData.confirm_password} onChange={(e) => setFormData({...formData, confirm_password: e.target.value})} className="form-input" required /></div>
              </div>}
              <div className="grid grid-cols-2 gap-3">
                <div><label className="block text-sm font-medium mb-1" style={{ color: 'var(--text-secondary)' }}>Role</label>
                  <select value={formData.role} onChange={(e) => setFormData({...formData, role: e.target.value})} className="form-input">
                    <option value="student">Student</option><option value="teacher">Teacher</option><option value="admin">Admin</option>
                  </select></div>
                <div><label className="block text-sm font-medium mb-1" style={{ color: 'var(--text-secondary)' }}>Department</label>
                  <select value={formData.department} onChange={(e) => setFormData({...formData, department: e.target.value})} className="form-input">
                    <option value="">None</option>
                    {departments.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
                  </select></div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div><label className="block text-sm font-medium mb-1" style={{ color: 'var(--text-secondary)' }}>Phone</label>
                  <input type="text" value={formData.phone} onChange={(e) => setFormData({...formData, phone: e.target.value})} className="form-input" /></div>
                <div><label className="block text-sm font-medium mb-1" style={{ color: 'var(--text-secondary)' }}>Employee ID</label>
                  <input type="text" value={formData.employee_id} onChange={(e) => setFormData({...formData, employee_id: e.target.value})} className="form-input" /></div>
              </div>
              <div className="flex gap-2 pt-2">
                <button type="submit" className="btn btn-primary flex-1">{editId ? 'Update' : 'Create'}</button>
                <button type="button" className="btn btn-secondary" onClick={() => { setShowForm(false); setEditId(null) }}>Cancel</button>
              </div>
            </form>
          </div>
        </div>
      )}

      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="data-table">
            <thead><tr><th>Name</th><th>Username</th><th>Email</th><th>Role</th><th>Department</th><th>Status</th><th>Actions</th></tr></thead>
            <tbody>
              {loading ? [...Array(5)].map((_, i) => (
                <tr key={i}>{[...Array(7)].map((_, j) => <td key={j}><div className="skeleton" style={{ height: 16, width: '80%' }} /></td>)}</tr>
              )) : users.length > 0 ? users.map((u) => (
                <tr key={u.id}>
                  <td className="font-medium">{u.full_name || `${u.first_name} ${u.last_name}`}</td>
                  <td style={{ color: 'var(--text-secondary)' }}>{u.username}</td>
                  <td style={{ color: 'var(--text-secondary)' }}>{u.email}</td>
                  <td><span className={`badge ${getStatusColor(u.role)}`}>{u.role}</span></td>
                  <td style={{ color: 'var(--text-secondary)' }}>{u.department_name || '—'}</td>
                  <td><span className={`badge ${u.is_active ? 'badge-present' : 'badge-absent'}`}>{u.is_active ? 'Active' : 'Inactive'}</span></td>
                  <td><div className="flex gap-1">
                    <button className="btn btn-ghost btn-icon btn-sm" onClick={() => handleEdit(u)}><Edit size={14} /></button>
                    <button className="btn btn-ghost btn-icon btn-sm" onClick={() => handleToggleActive(u.id)}>
                      {u.is_active ? <ToggleRight size={14} style={{ color: 'var(--success)' }} /> : <ToggleLeft size={14} />}
                    </button>
                    <button className="btn btn-ghost btn-icon btn-sm" style={{ color: 'var(--danger)' }} onClick={() => handleDelete(u.id)}><Trash2 size={14} /></button>
                  </div></td>
                </tr>
              )) : <tr><td colSpan={7} className="text-center py-12" style={{ color: 'var(--text-tertiary)' }}>No users found</td></tr>}
            </tbody>
          </table>
        </div>
        {totalPages > 1 && (
          <div className="pagination">
            <button onClick={() => setPage(p => Math.max(1,p-1))} disabled={page===1}><ChevronLeft size={14} /></button>
            {[...Array(Math.min(5, totalPages))].map((_, i) => <button key={i+1} onClick={() => setPage(i+1)} className={page===i+1?'active':''}>{i+1}</button>)}
            <button onClick={() => setPage(p => Math.min(totalPages,p+1))} disabled={page===totalPages}><ChevronRight size={14} /></button>
          </div>
        )}
      </div>
    </div>
  )
}
