const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || 'https://iitassessmentbackend.onrender.com').replace(/\/+$/, '')

const apiUrl = (path: string) => `${API_BASE_URL}${path.startsWith('/') ? path : `/${path}`}`

export { apiUrl }
