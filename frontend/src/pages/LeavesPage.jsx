import { useState, useEffect } from 'react'
import { useSelector } from 'react-redux'
import { leavesAPI } from '../services/api'
import { formatDate, getStatusColor } from '../lib/utils'
import { toast } from 'sonner'
import { Plus, Search, ClipboardList, Check, X } from 'lucide-react'

export default function LeavesPage() {
  const { user } = useSelector((s) => s.auth)
  const [leaves, setLeaves] = useState([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [statusFilter, setStatusFilter] = useState('')
  const [formData, setFormData] = useState({ leave_type: 'casual', start_date: '', end_date: '', reason: '' })

  const canReview = user?.role === 'admin' || user?.role === 'teacher'

  useEffect(() => { loadLeaves() }, [statusFilter])

  const loadLeaves = async () => {
    try {
      setLoading(true)
      const params = {}
      if (statusFilter) params.status = statusFilter
      const { data } = await leavesAPI.list(params)
      setLeaves(data.results || data)
    } catch { toast.error('Failed to load leaves') }
    finally { setLoading(false) }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    try {
      await leavesAPI.create(formData)
      toast.success('Leave request submitted')
      setShowForm(false); setFormData({ leave_type: 'casual', start_date: '', end_date: '', reason: '' }); loadLeaves()
    } catch (e) { toast.error(e.response?.data?.detail || 'Failed to submit') }
  }

  const handleReview = async (id, status) => {
    try {
      await leavesAPI.review(id, { status })
      toast.success(`Leave ${status}`)
      loadLeaves()
    } catch { toast.error('Failed to review') }
  }

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold" style={{ color: 'var(--text-primary)' }}>Leave Requests</h1>
          <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>{canReview ? 'Manage leave requests' : 'Your leave requests'}</p>
        </div>
        <div className="flex gap-2">
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="form-input" style={{ maxWidth: 150 }}>
            <option value="">All Status</option>
            <option value="pending">Pending</option><option value="approved">Approved</option><option value="rejected">Rejected</option>
          </select>
          <button className="btn btn-primary btn-sm" onClick={() => setShowForm(true)}><Plus size={15} /> Request Leave</button>
        </div>
      </div>

      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4" style={{ background: 'rgba(0,0,0,0.5)' }}>
          <div className="card p-6 w-full max-w-md animate-fade-in" style={{ background: 'var(--bg-card)' }}>
            <h3 className="text-lg font-semibold mb-4">Request Leave</h3>
            <form onSubmit={handleSubmit} className="space-y-3">
              <div><label className="block text-sm font-medium mb-1" style={{ color: 'var(--text-secondary)' }}>Leave Type</label>
                <select value={formData.leave_type} onChange={(e) => setFormData({...formData, leave_type: e.target.value})} className="form-input">
                  <option value="casual">Casual</option><option value="sick">Sick</option><option value="earned">Earned</option><option value="other">Other</option>
                </select></div>
              <div className="grid grid-cols-2 gap-3">
                <div><label className="block text-sm font-medium mb-1" style={{ color: 'var(--text-secondary)' }}>From</label>
                  <input type="date" value={formData.start_date} onChange={(e) => setFormData({...formData, start_date: e.target.value})} className="form-input" required /></div>
                <div><label className="block text-sm font-medium mb-1" style={{ color: 'var(--text-secondary)' }}>To</label>
                  <input type="date" value={formData.end_date} onChange={(e) => setFormData({...formData, end_date: e.target.value})} className="form-input" required /></div>
              </div>
              <div><label className="block text-sm font-medium mb-1" style={{ color: 'var(--text-secondary)' }}>Reason</label>
                <textarea value={formData.reason} onChange={(e) => setFormData({...formData, reason: e.target.value})} className="form-input" rows={3} required /></div>
              <div className="flex gap-2 pt-2">
                <button type="submit" className="btn btn-primary flex-1">Submit</button>
                <button type="button" className="btn btn-secondary" onClick={() => setShowForm(false)}>Cancel</button>
              </div>
            </form>
          </div>
        </div>
      )}

      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="data-table">
            <thead><tr><th>User</th><th>Type</th><th>From</th><th>To</th><th>Days</th><th>Reason</th><th>Status</th>{canReview && <th>Actions</th>}</tr></thead>
            <tbody>
              {loading ? [...Array(4)].map((_, i) => (
                <tr key={i}>{[...Array(canReview ? 8 : 7)].map((_, j) => <td key={j}><div className="skeleton" style={{ height: 16, width: '80%' }} /></td>)}</tr>
              )) : leaves.length > 0 ? leaves.map((l) => (
                <tr key={l.id}>
                  <td className="font-medium">{l.user_name}</td>
                  <td className="capitalize" style={{ color: 'var(--text-secondary)' }}>{l.leave_type}</td>
                  <td>{formatDate(l.start_date)}</td>
                  <td>{formatDate(l.end_date)}</td>
                  <td>{l.days}</td>
                  <td style={{ color: 'var(--text-secondary)', maxWidth: 200, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{l.reason}</td>
                  <td><span className={`badge ${getStatusColor(l.status)}`}>{l.status}</span></td>
                  {canReview && <td>
                    {l.status === 'pending' && <div className="flex gap-1">
                      <button className="btn btn-ghost btn-icon btn-sm" style={{ color: 'var(--success)' }} onClick={() => handleReview(l.id, 'approved')}><Check size={14} /></button>
                      <button className="btn btn-ghost btn-icon btn-sm" style={{ color: 'var(--danger)' }} onClick={() => handleReview(l.id, 'rejected')}><X size={14} /></button>
                    </div>}
                  </td>}
                </tr>
              )) : <tr><td colSpan={canReview ? 8 : 7} className="text-center py-12" style={{ color: 'var(--text-tertiary)' }}>No leave requests</td></tr>}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
