import axios from 'axios'

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5000/api',
  timeout: 30000,
  headers: {
    'Content-Type': 'application/json'
  }
})

// Request interceptor - add token from localStorage or sessionStorage to every request
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token') || sessionStorage.getItem('token')
    if (token && !config.headers.Authorization) {
      config.headers.Authorization = `Bearer ${token}`
    }
    return config
  },
  (error) => {
    return Promise.reject(error)
  }
)

// Auth endpoints where a 401 should be handled by the caller instead of forcing a page reload
const AUTH_SKIP_REDIRECT_PATHS = [
  '/auth/login',
  '/auth/logout',
  '/auth/me',
  '/auth/2fa/',
  '/auth/change-password',
  '/auth/refresh-token',
  '/auth/google'
]

// Response interceptor - handle token expiration
api.interceptors.response.use(
  (response) => response,
  (error) => {
    const requestUrl = error.config?.url || ''
    const isAuthEndpoint = AUTH_SKIP_REDIRECT_PATHS.some((path) => requestUrl.includes(path))

    if (error.response?.status === 401 && !isAuthEndpoint) {
      localStorage.removeItem('token')
      localStorage.removeItem('rememberMe')
      sessionStorage.removeItem('token')
      sessionStorage.removeItem('tempToken')
      delete api.defaults.headers.common['Authorization']

      if (window.location.pathname !== '/login') {
        window.location.href = '/login'
      }
    }
    return Promise.reject(error)
  }
)

export default api