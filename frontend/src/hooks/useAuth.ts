import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { api } from '@services/api'

export interface User {
  id: string
  name: string
  email: string
  role: 'admin' | 'manager' | 'operator' | 'viewer'
  permissions: string[]
  avatar?: string
  createdAt: string
  lastLogin?: string
  preferences: {
    theme: 'dark' | 'light'
    language: 'pt-BR' | 'en-US'
    notifications: boolean
    compactMode: boolean
  }
  company: {
    id: string
    name: string
    plan: 'basic' | 'premium' | 'enterprise'
  }
}

export interface AuthState {
  user: User | null
  token: string | null
  isAuthenticated: boolean
  isLoading: boolean
  error: string | null
}

export interface AuthActions {
  login: (email: string, password: string) => Promise<void>
  logout: () => void
  refreshToken: () => Promise<void>
  updateProfile: (updates: Partial<User>) => Promise<void>
  resetPassword: (email: string) => Promise<void>
  hasPermission: (permission: string) => boolean
  hasRole: (role: string) => boolean
  setLoading: (loading: boolean) => void
  setError: (error: string | null) => void
}

type AuthStore = AuthState & AuthActions

export const useAuth = create<AuthStore>()(
  persist(
    (set, get) => ({
      // Initial state
      user: null,
      token: null,
      isAuthenticated: false,
      isLoading: false,
      error: null,

      // Actions
      login: async (email: string, password: string) => {
        try {
          set({ isLoading: true, error: null })
          
          const response = await api.post('/auth/login', {
            email,
            password
          })
          
          const { user, token, refreshToken } = response.data
          
          // Store tokens
          localStorage.setItem('refreshToken', refreshToken)
          
          set({
            user,
            token,
            isAuthenticated: true,
            isLoading: false,
            error: null
          })
          
          // Set default authorization header
          api.defaults.headers.common['Authorization'] = `Bearer ${token}`
          
          console.log('✅ Login realizado com sucesso')
          
        } catch (error: any) {
          const errorMessage = error.response?.data?.message || 'Erro ao fazer login'
          console.error('❌ Erro no login:', errorMessage)
          
          set({
            user: null,
            token: null,
            isAuthenticated: false,
            isLoading: false,
            error: errorMessage
          })
          
          throw error
        }
      },

      logout: () => {
        // Clear tokens
        localStorage.removeItem('refreshToken')
        delete api.defaults.headers.common['Authorization']
        
        set({
          user: null,
          token: null,
          isAuthenticated: false,
          isLoading: false,
          error: null
        })
        
        console.log('👋 Logout realizado com sucesso')
      },

      refreshToken: async () => {
        try {
          const refreshToken = localStorage.getItem('refreshToken')
          
          if (!refreshToken) {
            throw new Error('No refresh token available')
          }
          
          const response = await api.post('/auth/refresh', {
            refreshToken
          })
          
          const { token: newToken, user } = response.data
          
          set({
            token: newToken,
            user,
            isAuthenticated: true,
            error: null
          })
          
          // Update authorization header
          api.defaults.headers.common['Authorization'] = `Bearer ${newToken}`
          
          console.log('🔄 Token refreshed successfully')
          
        } catch (error) {
          console.error('❌ Error refreshing token:', error)
          get().logout()
          throw error
        }
      },

      updateProfile: async (updates: Partial<User>) => {
        try {
          set({ isLoading: true, error: null })
          
          const response = await api.patch('/auth/profile', updates)
          const updatedUser = response.data
          
          set(state => ({
            user: state.user ? { ...state.user, ...updatedUser } : null,
            isLoading: false,
            error: null
          }))
          
          console.log('✅ Perfil atualizado com sucesso')
          
        } catch (error: any) {
          const errorMessage = error.response?.data?.message || 'Erro ao atualizar perfil'
          console.error('❌ Erro ao atualizar perfil:', errorMessage)
          
          set({
            isLoading: false,
            error: errorMessage
          })
          
          throw error
        }
      },

      resetPassword: async (email: string) => {
        try {
          set({ isLoading: true, error: null })
          
          await api.post('/auth/reset-password', { email })
          
          set({
            isLoading: false,
            error: null
          })
          
          console.log('✅ Email de recuperação enviado')
          
        } catch (error: any) {
          const errorMessage = error.response?.data?.message || 'Erro ao enviar email de recuperação'
          console.error('❌ Erro na recuperação:', errorMessage)
          
          set({
            isLoading: false,
            error: errorMessage
          })
          
          throw error
        }
      },

      hasPermission: (permission: string) => {
        const { user } = get()
        return user?.permissions.includes(permission) || false
      },

      hasRole: (role: string) => {
        const { user } = get()
        return user?.role === role
      },

      setLoading: (loading: boolean) => {
        set({ isLoading: loading })
      },

      setError: (error: string | null) => {
        set({ error })
      }
    }),
    {
      name: 'meep-auth-storage',
      partialize: (state) => ({
        user: state.user,
        token: state.token,
        isAuthenticated: state.isAuthenticated
      })
    }
  )
)

// Auto-refresh token setup
let refreshTimeout: NodeJS.Timeout

export const setupTokenRefresh = () => {
  const { token, refreshToken, logout } = useAuth.getState()
  
  if (!token) return
  
  try {
    // Decode JWT to get expiration time
    const payload = JSON.parse(atob(token.split('.')[1]))
    const expirationTime = payload.exp * 1000 // Convert to milliseconds
    const currentTime = Date.now()
    const timeUntilExpiry = expirationTime - currentTime
    const refreshTime = Math.max(timeUntilExpiry - 5 * 60 * 1000, 0) // Refresh 5 minutes before expiry
    
    if (refreshTimeout) {
      clearTimeout(refreshTimeout)
    }
    
    refreshTimeout = setTimeout(async () => {
      try {
        await refreshToken()
        setupTokenRefresh() // Setup next refresh
      } catch (error) {
        console.error('Auto token refresh failed:', error)
        logout()
      }
    }, refreshTime)
    
    console.log(`🔄 Token auto-refresh scheduled in ${Math.round(refreshTime / 1000 / 60)} minutes`)
    
  } catch (error) {
    console.error('Error setting up token refresh:', error)
    logout()
  }
}

// Initialize token refresh on app start
if (useAuth.getState().isAuthenticated) {
  setupTokenRefresh()
}

// Mock user for development
export const mockUser: User = {
  id: '1',
  name: 'Admin MEEP',
  email: 'admin@meep30supremo.com',
  role: 'admin',
  permissions: ['*'], // All permissions
  avatar: undefined,
  createdAt: '2024-01-01T00:00:00.000Z',
  lastLogin: new Date().toISOString(),
  preferences: {
    theme: 'dark',
    language: 'pt-BR',
    notifications: true,
    compactMode: false
  },
  company: {
    id: '1',
    name: 'MEEP 3.0 SUPREMO Demo',
    plan: 'enterprise'
  }
}