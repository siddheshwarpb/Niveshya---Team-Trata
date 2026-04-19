import axios from 'axios'

/**
 * Spring Boot API Client
 */
export const springApi = axios.create({
  baseURL: import.meta.env.VITE_SPRING_API_URL || 'http://localhost:8080',
  headers: { 'Content-Type': 'application/json' },
})

// Automatically attach Spring Boot JWT to every request
springApi.interceptors.request.use((config) => {
  const token = localStorage.getItem('token')
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

// Centralised error handling
springApi.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401 || error.response?.status === 403) {
       // Optional: could trigger a logout dipatch here
    }
    const message = error.response?.data?.message || (typeof error.response?.data === 'string' ? error.response?.data : null) || error.message || 'An unexpected error occurred'
    return Promise.reject(new Error(message))
  }
)

export default springApi
