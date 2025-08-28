import React from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '@hooks/useAuth'
import LoadingSpinner from '@components/LoadingSpinner'

interface ProtectedRouteProps {
  children: React.ReactNode
  requiredRole?: string
  requiredPermissions?: string[]
  fallback?: React.ReactNode
}

const ProtectedRoute: React.FC<ProtectedRouteProps> = ({
  children,
  requiredRole,
  requiredPermissions = [],
  fallback
}) => {
  const { isAuthenticated, isLoading, user, hasPermission } = useAuth()
  const location = useLocation()

  // Show loading spinner while checking authentication
  if (isLoading) {
    return (
      <div className="min-h-screen bg-supreme-950 flex items-center justify-center">
        <LoadingSpinner size="lg" text="Verificando autenticação..." />
      </div>
    )
  }

  // Redirect to login if not authenticated
  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />
  }

  // Check role requirement
  if (requiredRole && user?.role !== requiredRole) {
    return fallback || (
      <div className="min-h-screen bg-supreme-950 flex items-center justify-center p-4">
        <div className="bg-supreme-900 rounded-2xl p-8 max-w-lg w-full text-center border border-supreme-800">
          <div className="text-danger-500 mb-4">
            <svg className="w-16 h-16 mx-auto" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 0h12a2 2 0 002-2v-9a2 2 0 00-2-2H6a2 2 0 00-2 2v9a2 2 0 002 2z" />
            </svg>
          </div>
          <h1 className="text-2xl font-bold text-white mb-4">
            Acesso Restrito
          </h1>
          <p className="text-supreme-300 mb-6">
            Você não tem permissão para acessar esta área. 
            Entre em contato com o administrador se precisar de acesso.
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
    )
  }

  // Check permissions
  const hasRequiredPermissions = requiredPermissions.length === 0 || 
    requiredPermissions.every(permission => hasPermission(permission))

  if (!hasRequiredPermissions) {
    return fallback || (
      <div className="min-h-screen bg-supreme-950 flex items-center justify-center p-4">
        <div className="bg-supreme-900 rounded-2xl p-8 max-w-lg w-full text-center border border-supreme-800">
          <div className="text-warning-500 mb-4">
            <svg className="w-16 h-16 mx-auto" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          </div>
          <h1 className="text-2xl font-bold text-white mb-4">
            Permissões Insuficientes
          </h1>
          <p className="text-supreme-300 mb-2">
            Você não possui as seguintes permissões necessárias:
          </p>
          <ul className="text-sm text-supreme-400 mb-6 space-y-1">
            {requiredPermissions.map(permission => (
              <li key={permission} className="bg-supreme-800 px-3 py-1 rounded-md inline-block mx-1">
                {permission}
              </li>
            ))}
          </ul>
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
    )
  }

  // All checks passed, render children
  return <>{children}</>
}

export default ProtectedRoute