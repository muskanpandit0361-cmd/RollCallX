import { useState, useEffect } from 'react'
import { reportsAPI, departmentsAPI } from '../services/api'
import { formatDate } from '../lib/utils'
import { toast } from 'sonner'
import { Plus, FileText, Download, Trash2, FileSpreadsheet, File } from 'lucide-react'

export default function ReportsPage() {
  const [reports, setReports] = useState([])
  const [loading, setLoading] = useState(true)
  const [departments, setDepartments] = useState([])
  const [showForm, setShowForm] = useState(false)
  const [formData, setFormData] = useState({
    title: '', description: '', report_type: 'monthly', department: '',
    date_from: '', date_to: new Date().toISOString().split('T')[0],
  })

  useEffect(() => { loadReports(); loadDepts() }, [])

  const loadReports = async () => {
    try { setLoading(true); const { data } = await reportsAPI.list(); setReports(data.results || data) }
    catch { toast.error('Failed to load reports') }
    finally { setLoading(false) }
  }

  const loadDepts = async () => {
    try { const { data } = await departmentsAPI.list({ page_size: 50 }); setDepartments(data.results || data) } catch {}
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    try {
      const payload = { ...formData, department: formData.department || null }
      await reportsAPI.create(payload)
      toast.success('Report generated')
      setShowForm(false); loadReports()
    } catch (e) { toast.error(e.response?.data?.detail || 'Failed to generate') }
  }

  const handleExport = async (id, type) => {
    try {
      const res = type === 'excel' ? await reportsAPI.exportExcel(id) : await reportsAPI.exportPdf(id)
      const blob = new Blob([res.data])
      const url = window.URL.createObjectURL(blob)
      const a = document.createElement('a'); a.href = url
      a.download = `report_${id}.${type === 'excel' ? 'xlsx' : 'pdf'}`
      a.click(); window.URL.revokeObjectURL(url)
      toast.success(`Exported as ${type.toUpperCase()}`)
    } catch { toast.error('Export failed') }
  }

  const handleDelete = async (id) => {
    if (!confirm('Delete this report?')) return
    try { await reportsAPI.delete(id); toast.success('Deleted'); loadReports() }
    catch { toast.error('Failed to delete') }
  }

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold" style={{ color: 'var(--text-primary)' }}>Reports</h1>
          <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>Generate and export attendance reports</p>
        </div>
        <button className="btn btn-primary btn-sm" onClick={() => setShowForm(true)}><Plus size={15} /> Generate Report</button>
      </div>

      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4" style={{ background: 'rgba(0,0,0,0.5)' }}>
          <div className="card p-6 w-full max-w-md animate-fade-in" style={{ background: 'var(--bg-card)' }}>
            <h3 className="text-lg font-semibold mb-4">Generate Report</h3>
            <form onSubmit={handleSubmit} className="space-y-3">
              <div><label className="block text-sm font-medium mb-1" style={{ color: 'var(--text-secondary)' }}>Title</label>
                <input type="text" value={formData.title} onChange={(e) => setFormData({...formData, title: e.target.value})} className="form-input" required /></div>
              <div className="grid grid-cols-2 gap-3">
                <div><label className="block text-sm font-medium mb-1" style={{ color: 'var(--text-secondary)' }}>Type</label>
                  <select value={formData.report_type} onChange={(e) => setFormData({...formData, report_type: e.target.value})} className="form-input">
                    <option value="daily">Daily</option><option value="weekly">Weekly</option><option value="monthly">Monthly</option><option value="custom">Custom</option>
                  </select></div>
                <div><label className="block text-sm font-medium mb-1" style={{ color: 'var(--text-secondary)' }}>Department</label>
                  <select value={formData.department} onChange={(e) => setFormData({...formData, department: e.target.value})} className="form-input">
                    <option value="">All</option>
                    {departments.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
                  </select></div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div><label className="block text-sm font-medium mb-1" style={{ color: 'var(--text-secondary)' }}>From</label>
                  <input type="date" value={formData.date_from} onChange={(e) => setFormData({...formData, date_from: e.target.value})} className="form-input" required /></div>
                <div><label className="block text-sm font-medium mb-1" style={{ color: 'var(--text-secondary)' }}>To</label>
                  <input type="date" value={formData.date_to} onChange={(e) => setFormData({...formData, date_to: e.target.value})} className="form-input" required /></div>
              </div>
              <div><label className="block text-sm font-medium mb-1" style={{ color: 'var(--text-secondary)' }}>Description</label>
                <textarea value={formData.description} onChange={(e) => setFormData({...formData, description: e.target.value})} className="form-input" rows={2} /></div>
              <div className="flex gap-2 pt-2">
                <button type="submit" className="btn btn-primary flex-1">Generate</button>
                <button type="button" className="btn btn-secondary" onClick={() => setShowForm(false)}>Cancel</button>
              </div>
            </form>
          </div>
        </div>
      )}

      <div className="grid gap-4">
        {loading ? [...Array(3)].map((_, i) => <div key={i} className="card p-5"><div className="skeleton" style={{ height: 60 }} /></div>) :
        reports.length > 0 ? reports.map((r) => (
          <div key={r.id} className="card p-5">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0" style={{ background: 'var(--primary-light)' }}>
                  <FileText size={20} style={{ color: 'var(--primary)' }} />
                </div>
                <div>
                  <h3 className="font-semibold" style={{ color: 'var(--text-primary)' }}>{r.title}</h3>
                  <p className="text-xs mt-0.5" style={{ color: 'var(--text-tertiary)' }}>
                    {r.report_type} • {formatDate(r.date_from)} — {formatDate(r.date_to)} {r.department_name && `• ${r.department_name}`}
                  </p>
                  {r.data?.summary && (
                    <div className="flex gap-4 mt-2 text-xs" style={{ color: 'var(--text-secondary)' }}>
                      <span>Present: {r.data.summary.present}</span>
                      <span>Absent: {r.data.summary.absent}</span>
                      <span>Rate: {r.data.summary.attendance_rate}%</span>
                    </div>
                  )}
                </div>
              </div>
              <div className="flex gap-1 flex-shrink-0">
                <button className="btn btn-secondary btn-sm" onClick={() => handleExport(r.id, 'excel')}><FileSpreadsheet size={14} /> Excel</button>
                <button className="btn btn-secondary btn-sm" onClick={() => handleExport(r.id, 'pdf')}><File size={14} /> PDF</button>
                <button className="btn btn-ghost btn-icon btn-sm" style={{ color: 'var(--danger)' }} onClick={() => handleDelete(r.id)}><Trash2 size={14} /></button>
              </div>
            </div>
          </div>
        )) : <div className="empty-state card py-16"><FileText size={48} /><p className="mt-2">No reports generated yet</p></div>}
      </div>
    </div>
  )
}
