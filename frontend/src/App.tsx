import React, { Suspense, lazy } from 'react'
import { Routes, Route, Navigate } from 'react-router-dom'
import { AnimatePresence } from 'framer-motion'

import Layout from '@components/Layout'
import LoadingSpinner from '@components/LoadingSpinner'
import ProtectedRoute from '@components/ProtectedRoute'
import { useAuth } from '@hooks/useAuth'

// Lazy Load Pages for Performance
const Dashboard = lazy(() => import('@dashboard/Dashboard'))
const Login = lazy(() => import('./pages/Login'))
const Eventos = lazy(() => import('@modules/eventos/EventosPage'))
const Vendas = lazy(() => import('@modules/vendas/VendasPage'))
const Impressao = lazy(() => import('@modules/impressao/ImpressaoPage'))
const Cashless = lazy(() => import('@modules/cashless/CashlessPage'))
const Comandas = lazy(() => import('@modules/comandas/ComandasPage'))
const Analytics = lazy(() => import('@dashboard/AnalyticsPage'))
const Settings = lazy(() => import('./pages/Settings'))
const Profile = lazy(() => import('./pages/Profile'))

// Performance monitoring hook
const usePerformanceMonitoring = () => {
  React.useEffect(() => {
    const observer = new PerformanceObserver((list) => {
      const entries = list.getEntries()
      entries.forEach((entry) => {
        if (entry.entryType === 'measure') {
          console.log(`📊 Performance: ${entry.name} took ${entry.duration}ms`)
        }
      })
    })
    
    observer.observe({ entryTypes: ['measure', 'navigation', 'paint'] })
    
    return () => observer.disconnect()
  }, [])
}

function App() {
  const { isAuthenticated, isLoading } = useAuth()
  
  // Performance monitoring in development
  if (import.meta.env.DEV) {
    usePerformanceMonitoring()
  }
  
  // Show loading spinner during authentication check
  if (isLoading) {
    return (
      <div className="min-h-screen bg-supreme-950 flex items-center justify-center">
        <LoadingSpinner size="lg" />
      </div>
    )
  }
  
  return (
    <div className="App min-h-screen bg-supreme-950">
      <AnimatePresence mode="wait">
        <Suspense
          fallback={
            <div className="min-h-screen bg-supreme-950 flex items-center justify-center">
              <LoadingSpinner size="lg" />
            </div>
          }
        >
          <Routes>
            {/* Public Routes */}
            <Route
              path="/login"
              element={
                isAuthenticated ? <Navigate to="/dashboard" replace /> : <Login />
              }
            />
            
            {/* Protected Routes with Layout */}
            <Route
              path="/"
              element={
                <ProtectedRoute>
                  <Layout />
                </ProtectedRoute>
              }
            >
              {/* Dashboard */}
              <Route index element={<Navigate to="/dashboard" replace />} />
              <Route path="dashboard" element={<Dashboard />} />
              
              {/* Core Modules */}
              <Route path="eventos/*" element={<Eventos />} />
              <Route path="vendas/*" element={<Vendas />} />
              <Route path="impressao/*" element={<Impressao />} />
              <Route path="cashless/*" element={<Cashless />} />
              <Route path="comandas/*" element={<Comandas />} />
              
              {/* Analytics */}
              <Route path="analytics" element={<Analytics />} />
              
              {/* User Management */}
              <Route path="profile" element={<Profile />} />
              <Route path="settings" element={<Settings />} />
            </Route>
            
            {/* Catch all route */}
            <Route
              path="*"
              element={
                <div className="min-h-screen bg-supreme-950 flex items-center justify-center">
                  <div className="text-center">
                    <div className="text-6xl font-bold text-primary-500 mb-4">404</div>
                    <h1 className="text-2xl font-bold text-white mb-4">
                      Página não encontrada
                    </h1>
                    <p className="text-supreme-400 mb-8 max-w-md">
                      A página que você está procurando não existe ou foi movida.
                    </p>
                    <button
                      onClick={() => window.history.back()}
                      className="btn-primary mr-4"
                    >
                      Voltar
                    </button>
                    <a href="/dashboard" className="btn-outline">
                      Ir para Dashboard
                    </a>
                  </div>
                </div>
              }
            />
          </Routes>
        </Suspense>
      </AnimatePresence>
    </div>
  )
}

export default App