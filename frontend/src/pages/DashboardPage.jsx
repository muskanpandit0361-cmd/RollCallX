import { useState, useEffect } from 'react'
import { useSelector } from 'react-redux'
import { attendanceAPI, departmentsAPI, usersAPI } from '../services/api'
import { formatDate, formatTime, getStatusColor } from '../lib/utils'
import {
  Users, UserCheck, UserX, Clock, CalendarCheck, TrendingUp,
  ArrowUpRight, ArrowDownRight, Building2
} from 'lucide-react'
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, LineChart, Line, Legend, Area, AreaChart
} from 'recharts'

const CHART_COLORS = ['#6366f1', '#10b981', '#f59e0b', '#ef4444', '#ec4899']

export default function DashboardPage() {
  const { user } = useSelector((s) => s.auth)
  const [data, setData] = useState(null)
  const [deptStats, setDeptStats] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    loadDashboard()
  }, [])

  const loadDashboard = async () => {
    try {
      setLoading(true)
      const [dashRes, deptRes] = await Promise.all([
        attendanceAPI.dashboard(),
        departmentsAPI.stats().catch(() => ({ data: [] })),
      ])
      setData(dashRes.data)
      setDeptStats(deptRes.data || [])
    } catch (err) {
      console.error('Dashboard error:', err)
    } finally {
      setLoading(false)
    }
  }

  if (loading) return <DashboardSkeleton />

  if (!data) return (
    <div className="empty-state" style={{ minHeight: '60vh' }}>
      <CalendarCheck size={64} />
      <p className="text-lg font-medium mt-2">Unable to load dashboard</p>
      <button className="btn btn-primary mt-4" onClick={loadDashboard}>Retry</button>
    </div>
  )

  const statCards = [
    { label: 'Total Users', value: data.total_users, icon: Users, color: '#6366f1', bg: '#eef2ff' },
    { label: 'Present Today', value: data.present_today, icon: UserCheck, color: '#10b981', bg: '#d1fae5' },
    { label: 'Absent Today', value: data.absent_today, icon: UserX, color: '#ef4444', bg: '#fee2e2' },
    { label: 'On Leave', value: data.leave_today, icon: Clock, color: '#f59e0b', bg: '#fef3c7' },
  ]

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold" style={{ color: 'var(--text-primary)' }}>
          Welcome back, {user?.first_name || user?.username} 👋
        </h1>
        <p className="text-sm mt-1" style={{ color: 'var(--text-secondary)' }}>
          Here's your attendance overview for today
        </p>
      </div>

      {/* Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {statCards.map((card, i) => {
          const Icon = card.icon
          return (
            <div
              key={i}
              className="card stat-card p-5 animate-fade-in"
              style={{ animationDelay: `${i * 80}ms` }}
            >
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-sm font-medium" style={{ color: 'var(--text-secondary)' }}>
                    {card.label}
                  </p>
                  <p className="text-3xl font-bold mt-1" style={{ color: 'var(--text-primary)' }}>
                    {card.value}
                  </p>
                </div>
                <div
                  className="w-10 h-10 rounded-xl flex items-center justify-center"
                  style={{ background: card.bg }}
                >
                  <Icon size={20} style={{ color: card.color }} />
                </div>
              </div>
              <div className="mt-3 flex items-center gap-1 text-xs" style={{ color: 'var(--text-tertiary)' }}>
                <TrendingUp size={12} style={{ color: '#10b981' }} />
                <span style={{ color: '#10b981' }}>{data.attendance_rate}%</span>
                <span>attendance rate</span>
              </div>
            </div>
          )
        })}
      </div>

      {/* Charts Row 1 */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Weekly Trend — Area Chart */}
        <div className="card p-5 lg:col-span-2">
          <h3 className="text-sm font-semibold mb-4" style={{ color: 'var(--text-primary)' }}>
            Weekly Attendance Trend
          </h3>
          <div style={{ height: 280 }}>
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data.weekly_trend}>
                <defs>
                  <linearGradient id="gradPresent" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#6366f1" stopOpacity={0.3} />
                    <stop offset="100%" stopColor="#6366f1" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="gradAbsent" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#ef4444" stopOpacity={0.2} />
                    <stop offset="100%" stopColor="#ef4444" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                <XAxis dataKey="date" tick={{ fontSize: 12, fill: 'var(--text-tertiary)' }} />
                <YAxis tick={{ fontSize: 12, fill: 'var(--text-tertiary)' }} />
                <Tooltip
                  contentStyle={{
                    background: 'var(--bg-card)',
                    border: '1px solid var(--border)',
                    borderRadius: 8,
                    fontSize: 12,
                  }}
                />
                <Legend wrapperStyle={{ fontSize: 12, paddingTop: 8 }} />
                <Area type="monotone" dataKey="present" stroke="#6366f1" fill="url(#gradPresent)" strokeWidth={2} name="Present" />
                <Area type="monotone" dataKey="absent" stroke="#ef4444" fill="url(#gradAbsent)" strokeWidth={2} name="Absent" />
                <Area type="monotone" dataKey="late" stroke="#f59e0b" fill="transparent" strokeWidth={2} strokeDasharray="5 5" name="Late" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Status Distribution — Pie Chart */}
        <div className="card p-5">
          <h3 className="text-sm font-semibold mb-4" style={{ color: 'var(--text-primary)' }}>
            Today's Distribution
          </h3>
          <div style={{ height: 280 }}>
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={data.status_distribution.filter(d => d.value > 0)}
                  cx="50%"
                  cy="45%"
                  innerRadius={55}
                  outerRadius={85}
                  paddingAngle={4}
                  dataKey="value"
                  strokeWidth={0}
                >
                  {data.status_distribution.map((_, i) => (
                    <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{
                    background: 'var(--bg-card)',
                    border: '1px solid var(--border)',
                    borderRadius: 8,
                    fontSize: 12,
                  }}
                />
                <Legend
                  wrapperStyle={{ fontSize: 11, paddingTop: 4 }}
                  iconType="circle"
                  iconSize={8}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Charts Row 2 */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Monthly Trend — Bar Chart */}
        <div className="card p-5">
          <h3 className="text-sm font-semibold mb-4" style={{ color: 'var(--text-primary)' }}>
            Monthly Attendance Trend
          </h3>
          <div style={{ height: 260 }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.monthly_trend}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                <XAxis dataKey="month" tick={{ fontSize: 11, fill: 'var(--text-tertiary)' }} />
                <YAxis tick={{ fontSize: 11, fill: 'var(--text-tertiary)' }} />
                <Tooltip
                  contentStyle={{
                    background: 'var(--bg-card)',
                    border: '1px solid var(--border)',
                    borderRadius: 8,
                    fontSize: 12,
                  }}
                />
                <Legend wrapperStyle={{ fontSize: 11, paddingTop: 8 }} />
                <Bar dataKey="present" fill="#6366f1" radius={[4,4,0,0]} name="Present" />
                <Bar dataKey="leave" fill="#3b82f6" radius={[4,4,0,0]} name="Leave" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Department Performance */}
        <div className="card p-5">
          <h3 className="text-sm font-semibold mb-4" style={{ color: 'var(--text-primary)' }}>
            Department Attendance Rate
          </h3>
          {deptStats.length > 0 ? (
            <div style={{ height: 260 }}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={deptStats} layout="vertical">
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                  <XAxis type="number" domain={[0, 100]} tick={{ fontSize: 11, fill: 'var(--text-tertiary)' }} />
                  <YAxis dataKey="name" type="category" width={80} tick={{ fontSize: 11, fill: 'var(--text-tertiary)' }} />
                  <Tooltip
                    contentStyle={{
                      background: 'var(--bg-card)',
                      border: '1px solid var(--border)',
                      borderRadius: 8,
                      fontSize: 12,
                    }}
                    formatter={(val) => [`${val}%`, 'Rate']}
                  />
                  <Bar dataKey="attendance_rate" fill="#6366f1" radius={[0,4,4,0]} name="Rate %" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="empty-state" style={{ minHeight: 260 }}>
              <Building2 size={40} />
              <p className="text-sm mt-2">No department data</p>
            </div>
          )}
        </div>
      </div>

      {/* Recent Activity */}
      <div className="card p-5">
        <h3 className="text-sm font-semibold mb-4" style={{ color: 'var(--text-primary)' }}>
          Recent Attendance Activity
        </h3>
        <div className="overflow-x-auto">
          <table className="data-table">
            <thead>
              <tr>
                <th>User</th>
                <th>Department</th>
                <th>Date</th>
                <th>Check In</th>
                <th>Check Out</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {data.recent_activity?.length > 0 ? data.recent_activity.map((record, i) => (
                <tr key={i}>
                  <td className="font-medium">{record.user_name || record.username}</td>
                  <td style={{ color: 'var(--text-secondary)' }}>{record.department_name || '—'}</td>
                  <td>{formatDate(record.date)}</td>
                  <td>{formatTime(record.check_in)}</td>
                  <td>{formatTime(record.check_out)}</td>
                  <td>
                    <span className={`badge ${getStatusColor(record.status)}`}>
                      {record.status}
                    </span>
                  </td>
                </tr>
              )) : (
                <tr>
                  <td colSpan={6} className="text-center py-8" style={{ color: 'var(--text-tertiary)' }}>
                    No recent activity
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}

function DashboardSkeleton() {
  return (
    <div className="space-y-6">
      <div>
        <div className="skeleton" style={{ width: 280, height: 28 }} />
        <div className="skeleton mt-2" style={{ width: 200, height: 16 }} />
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[...Array(4)].map((_, i) => (
          <div key={i} className="card p-5">
            <div className="skeleton" style={{ width: 80, height: 14 }} />
            <div className="skeleton mt-2" style={{ width: 60, height: 36 }} />
            <div className="skeleton mt-3" style={{ width: 120, height: 12 }} />
          </div>
        ))}
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="card p-5 lg:col-span-2"><div className="skeleton" style={{ height: 280 }} /></div>
        <div className="card p-5"><div className="skeleton" style={{ height: 280 }} /></div>
      </div>
    </div>
  )
}
