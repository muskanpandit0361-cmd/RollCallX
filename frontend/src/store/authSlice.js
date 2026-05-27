import { createSlice, createAsyncThunk } from '@reduxjs/toolkit'
import { authAPI } from '../services/api'

// Load from localStorage
const storedTokens = JSON.parse(localStorage.getItem('rcx_tokens') || 'null')
const storedUser = JSON.parse(localStorage.getItem('rcx_user') || 'null')

export const loginUser = createAsyncThunk(
  'auth/login',
  async (credentials, { rejectWithValue }) => {
    try {
      const { data } = await authAPI.login(credentials)
      return data
    } catch (err) {
      return rejectWithValue(err.response?.data || { detail: 'Login failed.' })
    }
  }
)

export const fetchProfile = createAsyncThunk(
  'auth/fetchProfile',
  async (_, { rejectWithValue }) => {
    try {
      const { data } = await authAPI.profile()
      return data
    } catch (err) {
      return rejectWithValue(err.response?.data)
    }
  }
)

const authSlice = createSlice({
  name: 'auth',
  initialState: {
    user: storedUser,
    accessToken: storedTokens?.access || null,
    refreshToken: storedTokens?.refresh || null,
    isAuthenticated: !!storedTokens?.access,
    loading: false,
    error: null,
  },
  reducers: {
    logout: (state) => {
      state.user = null
      state.accessToken = null
      state.refreshToken = null
      state.isAuthenticated = false
      state.error = null
      localStorage.removeItem('rcx_tokens')
      localStorage.removeItem('rcx_user')
    },
    setTokens: (state, action) => {
      state.accessToken = action.payload.access
      state.refreshToken = action.payload.refresh
      localStorage.setItem('rcx_tokens', JSON.stringify(action.payload))
    },
    clearError: (state) => {
      state.error = null
    },
  },
  extraReducers: (builder) => {
    builder
      // Login
      .addCase(loginUser.pending, (state) => {
        state.loading = true
        state.error = null
      })
      .addCase(loginUser.fulfilled, (state, action) => {
        state.loading = false
        state.isAuthenticated = true
        state.accessToken = action.payload.access
        state.refreshToken = action.payload.refresh
        state.user = action.payload.user
        localStorage.setItem('rcx_tokens', JSON.stringify({
          access: action.payload.access,
          refresh: action.payload.refresh,
        }))
        localStorage.setItem('rcx_user', JSON.stringify(action.payload.user))
      })
      .addCase(loginUser.rejected, (state, action) => {
        state.loading = false
        state.error = action.payload?.detail || 'Invalid credentials.'
      })
      // Profile
      .addCase(fetchProfile.fulfilled, (state, action) => {
        state.user = action.payload
        localStorage.setItem('rcx_user', JSON.stringify(action.payload))
      })
  },
})

export const { logout, setTokens, clearError } = authSlice.actions
export default authSlice.reducer
