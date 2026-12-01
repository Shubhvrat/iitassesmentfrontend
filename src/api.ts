const pageHost = window.location.hostname
const defaultApiHost = ['localhost', '127.0.0.1', '::1', '[::1]'].includes(pageHost)
  ? '127.0.0.1'
  : pageHost
const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || `http://${defaultApiHost}:8000`).replace(/\/+$/, '')

const apiUrl = (path: string) => `${API_BASE_URL}${path.startsWith('/') ? path : `/${path}`}`

export { apiUrl }
