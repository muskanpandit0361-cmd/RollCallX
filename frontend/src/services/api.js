import axios from 'axios'

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000'

const api = axios.create({
  baseURL: `${API_BASE_URL}/api`,
  headers: { 'Content-Type': 'application/json' },
  timeout: 15000,
})

// ─── Store injection to break circular dependency ───────────────────────────
// api.js ↔ store/authSlice.js circular: solved by injecting store at runtime
let _store = null

export function injectStore(store) {
  _store = store
}

// Request interceptor — attach access token
api.interceptors.request.use(
  (config) => {
    if (_store) {
      const token = _store.getState().auth.accessToken
      if (token) {
        config.headers.Authorization = `Bearer ${token}`
      }
    }
    return config
  },
  (error) => Promise.reject(error)
)

// Response interceptor — handle 401 with token refresh
let isRefreshing = false
let failedQueue = []

const processQueue = (error, token = null) => {
  failedQueue.forEach((prom) => {
    if (error) prom.reject(error)
    else prom.resolve(token)
  })
  failedQueue = []
}

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config

    if (error.response?.status === 401 && !originalRequest._retry && _store) {
      if (isRefreshing) {
        return new Promise((resolve, reject) => {
          failedQueue.push({ resolve, reject })
        })
          .then((token) => {
            originalRequest.headers.Authorization = `Bearer ${token}`
            return api(originalRequest)
          })
          .catch((err) => Promise.reject(err))
      }

      originalRequest._retry = true
      isRefreshing = true

      const state = _store.getState()
      const refreshToken = state.auth.refreshToken

      if (!refreshToken) {
        _store.dispatch({ type: 'auth/logout' })
        return Promise.reject(error)
      }

      try {
        const { data } = await axios.post(`${API_BASE_URL}/api/token/refresh/`, {
          refresh: refreshToken,
        })
        _store.dispatch({
          type: 'auth/setTokens',
          payload: { access: data.access, refresh: data.refresh || refreshToken },
        })
        processQueue(null, data.access)
        originalRequest.headers.Authorization = `Bearer ${data.access}`
        return api(originalRequest)
      } catch (refreshError) {
        processQueue(refreshError, null)
        _store.dispatch({ type: 'auth/logout' })
        return Promise.reject(refreshError)
      } finally {
        isRefreshing = false
      }
    }

    return Promise.reject(error)
  }
)

export default api

// ─── API Service Functions ──────────────────────────────────────────────────

export const authAPI = {
  login: (credentials) => api.post('/auth/login/', credentials),
  logout: (refresh) => api.post('/auth/logout/', { refresh }),
  profile: () => api.get('/auth/profile/'),
  updateProfile: (data) => api.patch('/auth/profile/', data),
  changePassword: (data) => api.post('/auth/change-password/', data),
}

export const usersAPI = {
  list: (params) => api.get('/auth/users/', { params }),
  get: (id) => api.get(`/auth/users/${id}/`),
  create: (data) => api.post('/auth/users/', data),
  update: (id, data) => api.patch(`/auth/users/${id}/`, data),
  delete: (id) => api.delete(`/auth/users/${id}/`),
  toggleActive: (id) => api.post(`/auth/users/${id}/toggle_active/`),
  stats: () => api.get('/auth/users/stats/'),
}

export const departmentsAPI = {
  list: (params) => api.get('/departments/', { params }),
  get: (id) => api.get(`/departments/${id}/`),
  create: (data) => api.post('/departments/', data),
  update: (id, data) => api.patch(`/departments/${id}/`, data),
  delete: (id) => api.delete(`/departments/${id}/`),
  stats: () => api.get('/departments/stats/'),
}

export const attendanceAPI = {
  list: (params) => api.get('/attendance/records/', { params }),
  get: (id) => api.get(`/attendance/records/${id}/`),
  create: (data) => api.post('/attendance/records/', data),
  update: (id, data) => api.patch(`/attendance/records/${id}/`, data),
  delete: (id) => api.delete(`/attendance/records/${id}/`),
  bulkMark: (data) => api.post('/attendance/records/bulk_mark/', data),
  checkIn: () => api.post('/attendance/records/check_in/'),
  checkOut: () => api.post('/attendance/records/check_out/'),
  today: () => api.get('/attendance/records/today/'),
  dashboard: () => api.get('/attendance/records/dashboard/'),
  userSummary: (params) => api.get('/attendance/records/user_summary/', { params }),
}

export const leavesAPI = {
  list: (params) => api.get('/attendance/leaves/', { params }),
  get: (id) => api.get(`/attendance/leaves/${id}/`),
  create: (data) => api.post('/attendance/leaves/', data),
  review: (id, data) => api.post(`/attendance/leaves/${id}/review/`, data),
  delete: (id) => api.delete(`/attendance/leaves/${id}/`),
}

export const reportsAPI = {
  list: (params) => api.get('/reports/', { params }),
  get: (id) => api.get(`/reports/${id}/`),
  create: (data) => api.post('/reports/', data),
  delete: (id) => api.delete(`/reports/${id}/`),
  exportExcel: (id) => api.get(`/reports/${id}/export_excel/`, { responseType: 'blob' }),
  exportPdf: (id) => api.get(`/reports/${id}/export_pdf/`, { responseType: 'blob' }),
}

export const auditAPI = {
  list: (params) => api.get('/audit/', { params }),
}
