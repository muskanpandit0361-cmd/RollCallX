import { useState, useEffect } from 'react'
import { auditAPI } from '../services/api'
import { toast } from 'sonner'
import { Shield, Search, ChevronLeft, ChevronRight } from 'lucide-react'

export default function AuditLogsPage() {
  const [logs, setLogs] = useState([])
  const [loading, setLoading] = useState(true)
  const [page, setPage] = useState(1)
  const [total, setTotal] = useState(0)
  const [search, setSearch] = useState('')
  const [actionFilter, setActionFilter] = useState('')

  useEffect(() => { loadLogs() }, [page, search, actionFilter])

  const loadLogs = async () => {
    try {
      setLoading(true)
      const params = { page, search }
      if (actionFilter) params.action = actionFilter
      const { data } = await auditAPI.list(params)
      setLogs(data.results || data)
      setTotal(data.count || 0)
    } catch { toast.error('Failed to load audit logs') }
    finally { setLoading(false) }
  }

  const totalPages = Math.ceil(total / 20)

  const formatTimestamp = (ts) => {
    if (!ts) return '—'
    return new Date(ts).toLocaleString('en-IN', {
      year: 'numeric', month: 'short', day: 'numeric',
      hour: '2-digit', minute: '2-digit',
    })
  }

  const actionColors = {
    create: 'badge-present', update: 'badge-late', delete: 'badge-absent',
    login: 'badge-leave', logout: 'badge-half_day', export: 'badge-teacher',
    bulk_mark: 'badge-admin',
  }

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="text-2xl font-bold" style={{ color: 'var(--text-primary)' }}>Audit Logs</h1>
        <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>System activity and change history</p>
      </div>

      <div className="card p-4">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2" style={{ color: 'var(--text-tertiary)' }} />
            <input type="text" placeholder="Search logs..." value={search} onChange={(e) => { setSearch(e.target.value); setPage(1) }} className="form-input pl-9" />
          </div>
          <select value={actionFilter} onChange={(e) => { setActionFilter(e.target.value); setPage(1) }} className="form-input" style={{ maxWidth: 160 }}>
            <option value="">All Actions</option>
            <option value="create">Create</option><option value="update">Update</option><option value="delete">Delete</option>
            <option value="login">Login</option><option value="logout">Logout</option><option value="export">Export</option>
          </select>
        </div>
      </div>

      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="data-table">
            <thead><tr><th>User</th><th>Action</th><th>Model</th><th>Object</th><th>IP Address</th><th>Timestamp</th></tr></thead>
            <tbody>
              {loading ? [...Array(5)].map((_, i) => (
                <tr key={i}>{[...Array(6)].map((_, j) => <td key={j}><div className="skeleton" style={{ height: 16, width: '80%' }} /></td>)}</tr>
              )) : logs.length > 0 ? logs.map((l) => (
                <tr key={l.id}>
                  <td className="font-medium">{l.user_name || l.username || 'System'}</td>
                  <td><span className={`badge ${actionColors[l.action] || 'badge-present'}`}>{l.action}</span></td>
                  <td style={{ color: 'var(--text-secondary)' }}>{l.model_name}</td>
                  <td style={{ color: 'var(--text-tertiary)' }}>{l.object_id || '—'}</td>
                  <td style={{ color: 'var(--text-tertiary)' }}>{l.ip_address || '—'}</td>
                  <td style={{ color: 'var(--text-secondary)' }}>{formatTimestamp(l.timestamp)}</td>
                </tr>
              )) : <tr><td colSpan={6} className="text-center py-12" style={{ color: 'var(--text-tertiary)' }}>No audit logs</td></tr>}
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
