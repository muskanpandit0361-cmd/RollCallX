import { createSlice } from '@reduxjs/toolkit'

const storedTheme = localStorage.getItem('rcx_theme') || 'light'
const storedSidebar = localStorage.getItem('rcx_sidebar') !== 'collapsed'

// Apply theme immediately
document.documentElement.setAttribute('data-theme', storedTheme)

const uiSlice = createSlice({
  name: 'ui',
  initialState: {
    theme: storedTheme,
    sidebarOpen: storedSidebar,
    sidebarMobileOpen: false,
  },
  reducers: {
    toggleTheme: (state) => {
      state.theme = state.theme === 'light' ? 'dark' : 'light'
      document.documentElement.setAttribute('data-theme', state.theme)
      localStorage.setItem('rcx_theme', state.theme)
    },
    toggleSidebar: (state) => {
      state.sidebarOpen = !state.sidebarOpen
      localStorage.setItem('rcx_sidebar', state.sidebarOpen ? 'open' : 'collapsed')
    },
    toggleMobileSidebar: (state) => {
      state.sidebarMobileOpen = !state.sidebarMobileOpen
    },
    closeMobileSidebar: (state) => {
      state.sidebarMobileOpen = false
    },
  },
})

export const { toggleTheme, toggleSidebar, toggleMobileSidebar, closeMobileSidebar } = uiSlice.actions
export default uiSlice.reducer
