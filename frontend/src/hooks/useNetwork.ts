import { useState, useEffect } from 'react'

export interface NetworkState {
  isOnline: boolean
  connectionType: 'wifi' | '4g' | '3g' | '2g' | 'slow-2g' | 'unknown'
  effectiveType: string
  downlink: number
  rtt: number
  saveData: boolean
  isSlowConnection: boolean
}

export const useNetwork = () => {
  const [networkState, setNetworkState] = useState<NetworkState>({
    isOnline: navigator.onLine,
    connectionType: 'unknown',
    effectiveType: 'unknown',
    downlink: 0,
    rtt: 0,
    saveData: false,
    isSlowConnection: false
  })

  useEffect(() => {
    const updateNetworkState = () => {
      const connection = (navigator as any).connection || 
                        (navigator as any).mozConnection || 
                        (navigator as any).webkitConnection

      const newState: NetworkState = {
        isOnline: navigator.onLine,
        connectionType: connection?.type || 'unknown',
        effectiveType: connection?.effectiveType || 'unknown',
        downlink: connection?.downlink || 0,
        rtt: connection?.rtt || 0,
        saveData: connection?.saveData || false,
        isSlowConnection: connection ? 
          (connection.effectiveType === 'slow-2g' || 
           connection.effectiveType === '2g' ||
           connection.downlink < 1.5) : false
      }

      setNetworkState(newState)
    }

    // Initial state
    updateNetworkState()

    // Event listeners
    const handleOnline = () => {
      updateNetworkState()
      console.log('🟢 Conexão restaurada')
    }

    const handleOffline = () => {
      updateNetworkState()
      console.log('🔴 Conexão perdida')
    }

    const handleConnectionChange = () => {
      updateNetworkState()
      console.log('🔄 Conexão alterada')
    }

    // Add event listeners
    window.addEventListener('online', handleOnline)
    window.addEventListener('offline', handleOffline)

    const connection = (navigator as any).connection || 
                      (navigator as any).mozConnection || 
                      (navigator as any).webkitConnection

    if (connection) {
      connection.addEventListener('change', handleConnectionChange)
    }

    // Cleanup
    return () => {
      window.removeEventListener('online', handleOnline)
      window.removeEventListener('offline', handleOffline)
      
      if (connection) {
        connection.removeEventListener('change', handleConnectionChange)
      }
    }
  }, [])

  // Ping test to verify actual connectivity
  const testConnection = async (): Promise<boolean> => {
    try {
      const controller = new AbortController()
      const timeout = setTimeout(() => controller.abort(), 5000) // 5s timeout
      
      const response = await fetch('/api/health', {
        method: 'GET',
        signal: controller.signal,
        cache: 'no-cache'
      })
      
      clearTimeout(timeout)
      return response.ok
    } catch (error) {
      console.warn('Connection test failed:', error)
      return false
    }
  }

  // Get connection quality description
  const getConnectionQuality = (): 'excellent' | 'good' | 'fair' | 'poor' | 'offline' => {
    if (!networkState.isOnline) return 'offline'
    
    const { effectiveType, downlink } = networkState
    
    if (effectiveType === '4g' && downlink >= 10) return 'excellent'
    if (effectiveType === '4g' && downlink >= 5) return 'good'
    if (effectiveType === '3g' || (effectiveType === '4g' && downlink >= 1.5)) return 'fair'
    return 'poor'
  }

  // Get recommended settings based on connection
  const getRecommendedSettings = () => {
    const quality = getConnectionQuality()
    
    switch (quality) {
      case 'excellent':
        return {
          enableRealTime: true,
          enableAutoRefresh: true,
          refreshInterval: 5000,
          enableAnimations: true,
          imageQuality: 'high',
          enablePreload: true
        }
      case 'good':
        return {
          enableRealTime: true,
          enableAutoRefresh: true,
          refreshInterval: 10000,
          enableAnimations: true,
          imageQuality: 'medium',
          enablePreload: true
        }
      case 'fair':
        return {
          enableRealTime: false,
          enableAutoRefresh: true,
          refreshInterval: 30000,
          enableAnimations: false,
          imageQuality: 'low',
          enablePreload: false
        }
      case 'poor':
        return {
          enableRealTime: false,
          enableAutoRefresh: false,
          refreshInterval: 60000,
          enableAnimations: false,
          imageQuality: 'low',
          enablePreload: false
        }
      case 'offline':
        return {
          enableRealTime: false,
          enableAutoRefresh: false,
          refreshInterval: 0,
          enableAnimations: false,
          imageQuality: 'low',
          enablePreload: false
        }
    }
  }

  return {
    ...networkState,
    testConnection,
    getConnectionQuality,
    getRecommendedSettings,
    quality: getConnectionQuality()
  }
}