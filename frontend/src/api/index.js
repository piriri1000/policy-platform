import axios from 'axios'

const api = axios.create({
  baseURL: '/api',
  headers: { 'Content-Type': 'application/json' }
})

// Request interceptor: JWT 토큰 자동 주입
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('access_token')
    if (token) config.headers.Authorization = `Bearer ${token}`
    return config
  },
  (error) => Promise.reject(error)
)

// Response interceptor: 401 처리
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('access_token')
      localStorage.removeItem('user')
      window.location.href = '/login'
    }
    return Promise.reject(error)
  }
)

// Auth
export const authAPI = {
  register: (data) => api.post('/auth/register', data),
  login: (data) => api.post('/auth/login', data),
  me: () => api.get('/auth/me'),
  profile: () => api.get('/auth/profile'),
}

// Policies
export const policiesAPI = {
  getAll: (params) => api.get('/policies', { params }),
  getOne: (id) => api.get(`/policies/${id}`),
  getCategories: () => api.get('/policies/categories'),
}

// Votes
export const votesAPI = {
  cast: (data) => api.post('/votes', data),
  myVotes: () => api.get('/votes/my'),
  policyVotes: (id) => api.get(`/votes/policy/${id}`),
}

// AI
export const aiAPI = {
  analyze: (id, type) => api.get(`/ai/analyze/${id}`, { params: { type } }),
  recommend: () => api.get('/ai/recommend'),
}

// Chat
export const chatAPI = {
  send: (message, policy_id = null) => api.post('/chat', { message, policy_id }),
}

export default api
