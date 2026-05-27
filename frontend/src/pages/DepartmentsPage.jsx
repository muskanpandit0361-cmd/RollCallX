import { useState, useEffect } from 'react'
import { departmentsAPI, usersAPI } from '../services/api'
import { toast } from 'sonner'
import { Plus, Search, Trash2, Edit, Building2, Users } from 'lucide-react'

export default function DepartmentsPage() {
  const [depts, setDepts] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [showForm, setShowForm] = useState(false)
  const [editId, setEditId] = useState(null)
  const [teachers, setTeachers] = useState([])
  const [formData, setFormData] = useState({ name: '', code: '', description: '', head: '' })

  useEffect(() => { loadDepts() }, [search])
  useEffect(() => { loadTeachers() }, [])

  const loadDepts = async () => {
    try {
      setLoading(true)
      const { data } = await departmentsAPI.list({ search })
      setDepts(data.results || data)
    } catch { toast.error('Failed to load departments') }
    finally { setLoading(false) }
  }

  const loadTeachers = async () => {
    try {
      const { data } = await usersAPI.list({ role: 'teacher', page_size: 50 })
      setTeachers(data.results || data)
    } catch {}
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    try {
      const payload = { ...formData, head: formData.head || null }
      if (editId) { await departmentsAPI.update(editId, payload); toast.success('Updated') }
      else { await departmentsAPI.create(payload); toast.success('Created') }
      setShowForm(false); setEditId(null); setFormData({ name: '', code: '', description: '', head: '' }); loadDepts()
    } catch (e) {
      const errors = e.response?.data
      if (errors && typeof errors === 'object') Object.values(errors).flat().forEach(m => toast.error(String(m)))
      else toast.error('Failed to save')
    }
  }

  const handleDelete = async (id) => {
    if (!confirm('Delete this department?')) return
    try { await departmentsAPI.delete(id); toast.success('Deleted'); loadDepts() }
    catch { toast.error('Failed to delete') }
  }

  const handleEdit = (d) => {
    setFormData({ name: d.name, code: d.code, description: d.description || '', head: d.head || '' })
    setEditId(d.id); setShowForm(true)
  }

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold" style={{ color: 'var(--text-primary)' }}>Departments</h1>
          <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>Manage organizational departments</p>
        </div>
        <button className="btn btn-primary btn-sm" onClick={() => { setEditId(null); setFormData({ name: '', code: '', description: '', head: '' }); setShowForm(true) }}>
          <Plus size={15} /> Add Department
        </button>
      </div>

      <div className="card p-4">
        <div className="relative">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2" style={{ color: 'var(--text-tertiary)' }} />
          <input type="text" placeholder="Search departments..." value={search} onChange={(e) => setSearch(e.target.value)} className="form-input pl-9" />
        </div>
      </div>

      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4" style={{ background: 'rgba(0,0,0,0.5)' }}>
          <div className="card p-6 w-full max-w-md animate-fade-in" style={{ background: 'var(--bg-card)' }}>
            <h3 className="text-lg font-semibold mb-4">{editId ? 'Edit' : 'Create'} Department</h3>
            <form onSubmit={handleSubmit} className="space-y-3">
              <div><label className="block text-sm font-medium mb-1" style={{ color: 'var(--text-secondary)' }}>Name</label>
                <input type="text" value={formData.name} onChange={(e) => setFormData({...formData, name: e.target.value})} className="form-input" required /></div>
              <div><label className="block text-sm font-medium mb-1" style={{ color: 'var(--text-secondary)' }}>Code</label>
                <input type="text" value={formData.code} onChange={(e) => setFormData({...formData, code: e.target.value})} className="form-input" required maxLength={10} placeholder="e.g. CS" /></div>
              <div><label className="block text-sm font-medium mb-1" style={{ color: 'var(--text-secondary)' }}>Description</label>
                <textarea value={formData.description} onChange={(e) => setFormData({...formData, description: e.target.value})} className="form-input" rows={2} /></div>
              <div><label className="block text-sm font-medium mb-1" style={{ color: 'var(--text-secondary)' }}>Head</label>
                <select value={formData.head} onChange={(e) => setFormData({...formData, head: e.target.value})} className="form-input">
                  <option value="">None</option>
                  {teachers.map(t => <option key={t.id} value={t.id}>{t.full_name || t.username}</option>)}
                </select></div>
              <div className="flex gap-2 pt-2">
                <button type="submit" className="btn btn-primary flex-1">{editId ? 'Update' : 'Create'}</button>
                <button type="button" className="btn btn-secondary" onClick={() => { setShowForm(false); setEditId(null) }}>Cancel</button>
              </div>
            </form>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {loading ? [...Array(6)].map((_, i) => (
          <div key={i} className="card p-5"><div className="skeleton" style={{ height: 20, width: '60%' }} /><div className="skeleton mt-2" style={{ height: 14, width: '40%' }} /><div className="skeleton mt-4" style={{ height: 14, width: '80%' }} /></div>
        )) : depts.length > 0 ? depts.map((d) => (
          <div key={d.id} className="card p-5 hover:shadow-md transition-shadow">
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ background: 'var(--primary-light)' }}>
                  <Building2 size={20} style={{ color: 'var(--primary)' }} />
                </div>
                <div>
                  <h3 className="font-semibold" style={{ color: 'var(--text-primary)' }}>{d.name}</h3>
                  <p className="text-xs" style={{ color: 'var(--text-tertiary)' }}>{d.code}</p>
                </div>
              </div>
              <div className="flex gap-1">
                <button className="btn btn-ghost btn-icon btn-sm" onClick={() => handleEdit(d)}><Edit size={14} /></button>
                <button className="btn btn-ghost btn-icon btn-sm" style={{ color: 'var(--danger)' }} onClick={() => handleDelete(d.id)}><Trash2 size={14} /></button>
              </div>
            </div>
            {d.description && <p className="text-sm mt-3" style={{ color: 'var(--text-secondary)' }}>{d.description}</p>}
            <div className="flex items-center gap-4 mt-4 pt-3" style={{ borderTop: '1px solid var(--border)' }}>
              <div className="flex items-center gap-1.5 text-xs" style={{ color: 'var(--text-tertiary)' }}>
                <Users size={13} /> {d.member_count || 0} members
              </div>
              {d.head_name && <div className="text-xs" style={{ color: 'var(--text-tertiary)' }}>Head: {d.head_name}</div>}
            </div>
          </div>
        )) : (
          <div className="col-span-full empty-state"><Building2 size={48} /><p className="mt-2">No departments found</p></div>
        )}
      </div>
    </div>
  )
}
