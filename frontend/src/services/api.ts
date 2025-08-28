import axios, { AxiosInstance, AxiosResponse, AxiosError, AxiosRequestConfig } from 'axios'
import toast from 'react-hot-toast'

// Types
export interface ApiResponse<T = any> {
  data: T
  message: string
  success: boolean
  timestamp: string
  meta?: {
    pagination?: {
      page: number
      limit: number
      total: number
      totalPages: number
    }
    version: string
  }
}

export interface ApiError {
  message: string
  code: string
  details?: any
  timestamp: string
}

// API Configuration
const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000/api/v1'
const API_TIMEOUT = 30000 // 30 seconds

// Create axios instance
export const api: AxiosInstance = axios.create({
  baseURL: API_BASE_URL,
  timeout: API_TIMEOUT,
  headers: {
    'Content-Type': 'application/json',
    'X-Client-Version': '3.0.0',
    'X-Client-Platform': 'web'
  }
})

// Request interceptor
api.interceptors.request.use(
  (config) => {
    // Add timestamp to prevent caching issues
    if (config.method === 'get') {
      config.params = {
        ...config.params,
        _t: Date.now()
      }
    }

    // Add request ID for tracking
    config.headers['X-Request-ID'] = crypto.randomUUID()

    // Log request in development
    if (import.meta.env.DEV) {
      console.log(`🚀 API Request: ${config.method?.toUpperCase()} ${config.url}`, {
        params: config.params,
        data: config.data
      })
    }

    return config
  },
  (error) => {
    console.error('❌ Request interceptor error:', error)
    return Promise.reject(error)
  }
)

// Response interceptor
api.interceptors.response.use(
  (response: AxiosResponse<ApiResponse>) => {
    // Log response in development
    if (import.meta.env.DEV) {
      console.log(`✅ API Response: ${response.config.method?.toUpperCase()} ${response.config.url}`, {
        status: response.status,
        data: response.data
      })
    }

    return response
  },
  async (error: AxiosError<ApiError>) => {
    const originalRequest = error.config as AxiosRequestConfig & { _retry?: boolean }

    // Log error
    console.error('❌ API Error:', {
      url: error.config?.url,
      method: error.config?.method,
      status: error.response?.status,
      message: error.response?.data?.message || error.message
    })

    // Handle different error types
    if (error.response?.status === 401 && !originalRequest._retry) {
      // Token expired, try to refresh
      originalRequest._retry = true

      try {
        const { useAuth } = await import('@hooks/useAuth')
        await useAuth.getState().refreshToken()
        return api(originalRequest)
      } catch (refreshError) {
        // Refresh failed, redirect to login
        const { useAuth } = await import('@hooks/useAuth')
        useAuth.getState().logout()
        window.location.href = '/login'
        return Promise.reject(refreshError)
      }
    }

    // Handle network errors
    if (!error.response) {
      toast.error('Erro de conexão. Verifique sua internet.')
      return Promise.reject(new Error('Network Error'))
    }

    // Handle server errors
    const errorMessage = error.response.data?.message || 'Erro interno do servidor'

    // Don't show toast for certain status codes
    if (![404, 422].includes(error.response.status)) {
      toast.error(errorMessage)
    }

    return Promise.reject(error)
  }
)

// API Methods
class ApiService {
  // Generic CRUD operations
  async get<T = any>(url: string, config?: AxiosRequestConfig): Promise<T> {
    const response = await api.get<ApiResponse<T>>(url, config)
    return response.data.data
  }

  async post<T = any>(url: string, data?: any, config?: AxiosRequestConfig): Promise<T> {
    const response = await api.post<ApiResponse<T>>(url, data, config)
    return response.data.data
  }

  async put<T = any>(url: string, data?: any, config?: AxiosRequestConfig): Promise<T> {
    const response = await api.put<ApiResponse<T>>(url, data, config)
    return response.data.data
  }

  async patch<T = any>(url: string, data?: any, config?: AxiosRequestConfig): Promise<T> {
    const response = await api.patch<ApiResponse<T>>(url, data, config)
    return response.data.data
  }

  async delete<T = any>(url: string, config?: AxiosRequestConfig): Promise<T> {
    const response = await api.delete<ApiResponse<T>>(url, config)
    return response.data.data
  }

  // File upload
  async upload<T = any>(url: string, file: File, onProgress?: (progress: number) => void): Promise<T> {
    const formData = new FormData()
    formData.append('file', file)

    const config: AxiosRequestConfig = {
      headers: {
        'Content-Type': 'multipart/form-data'
      },
      onUploadProgress: (progressEvent) => {
        if (onProgress && progressEvent.total) {
          const progress = Math.round((progressEvent.loaded * 100) / progressEvent.total)
          onProgress(progress)
        }
      }
    }

    return this.post<T>(url, formData, config)
  }

  // Batch operations
  async batch<T = any>(requests: { method: string; url: string; data?: any }[]): Promise<T[]> {
    const promises = requests.map(req => {
      switch (req.method.toLowerCase()) {
        case 'get':
          return this.get(req.url)
        case 'post':
          return this.post(req.url, req.data)
        case 'put':
          return this.put(req.url, req.data)
        case 'patch':
          return this.patch(req.url, req.data)
        case 'delete':
          return this.delete(req.url)
        default:
          throw new Error(`Unsupported method: ${req.method}`)
      }
    })

    return Promise.all(promises)
  }
}

export const apiService = new ApiService()

// Specific API endpoints
export const authAPI = {
  login: (email: string, password: string) => 
    apiService.post('/auth/login', { email, password }),
  
  logout: () => 
    apiService.post('/auth/logout'),
  
  refresh: (refreshToken: string) => 
    apiService.post('/auth/refresh', { refreshToken }),
  
  profile: () => 
    apiService.get('/auth/profile'),
  
  updateProfile: (data: any) => 
    apiService.patch('/auth/profile', data),
  
  resetPassword: (email: string) => 
    apiService.post('/auth/reset-password', { email })
}

export const eventAPI = {
  list: (params?: any) => 
    apiService.get('/events', { params }),
  
  get: (id: string) => 
    apiService.get(`/events/${id}`),
  
  create: (data: any) => 
    apiService.post('/events', data),
  
  update: (id: string, data: any) => 
    apiService.put(`/events/${id}`, data),
  
  delete: (id: string) => 
    apiService.delete(`/events/${id}`),
  
  analytics: (id: string, params?: any) => 
    apiService.get(`/events/${id}/analytics`, { params })
}

export const salesAPI = {
  list: (params?: any) => 
    apiService.get('/sales', { params }),
  
  create: (data: any) => 
    apiService.post('/sales', data),
  
  get: (id: string) => 
    apiService.get(`/sales/${id}`),
  
  refund: (id: string, data: any) => 
    apiService.post(`/sales/${id}/refund`, data),
  
  analytics: (params?: any) => 
    apiService.get('/sales/analytics', { params })
}

export const cashlessAPI = {
  balance: (cardId: string) => 
    apiService.get(`/cashless/balance/${cardId}`),
  
  topup: (cardId: string, amount: number) => 
    apiService.post(`/cashless/topup`, { cardId, amount }),
  
  transactions: (cardId: string, params?: any) => 
    apiService.get(`/cashless/transactions/${cardId}`, { params }),
  
  analytics: (params?: any) => 
    apiService.get('/cashless/analytics', { params })
}

export const printingAPI = {
  jobs: (params?: any) => 
    apiService.get('/printing/jobs', { params }),
  
  print: (data: any) => 
    apiService.post('/printing/print', data),
  
  printers: () => 
    apiService.get('/printing/printers'),
  
  status: (printerId: string) => 
    apiService.get(`/printing/printers/${printerId}/status`)
}

export const comandasAPI = {
  list: (params?: any) => 
    apiService.get('/comandas', { params }),
  
  create: (data: any) => 
    apiService.post('/comandas', data),
  
  get: (id: string) => 
    apiService.get(`/comandas/${id}`),
  
  update: (id: string, data: any) => 
    apiService.put(`/comandas/${id}`, data),
  
  close: (id: string) => 
    apiService.post(`/comandas/${id}/close`)
}

export const analyticsAPI = {
  dashboard: (params?: any) => 
    apiService.get('/analytics/dashboard', { params }),
  
  sales: (params?: any) => 
    apiService.get('/analytics/sales', { params }),
  
  events: (params?: any) => 
    apiService.get('/analytics/events', { params }),
  
  export: (type: string, params?: any) => 
    apiService.get(`/analytics/export/${type}`, { params, responseType: 'blob' })
}

export default apiService