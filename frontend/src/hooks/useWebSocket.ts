import { useState, useEffect, useRef, useCallback } from 'react'
import { io, Socket } from 'socket.io-client'
import { useAuth } from './useAuth'

export interface WebSocketMessage {
  type: string
  data: any
  timestamp: string
  priority?: 'low' | 'normal' | 'high' | 'critical'
}

export interface WebSocketState {
  isConnected: boolean
  connectionStatus: 'connecting' | 'connected' | 'disconnected' | 'error'
  lastMessage: WebSocketMessage | null
  latency: number
}

export const useWebSocket = (url?: string) => {
  const [state, setState] = useState<WebSocketState>({
    isConnected: false,
    connectionStatus: 'disconnected',
    lastMessage: null,
    latency: 0
  })
  
  const socketRef = useRef<Socket | null>(null)
  const reconnectTimeoutRef = useRef<NodeJS.Timeout>()
  const pingIntervalRef = useRef<NodeJS.Timeout>()
  const lastPingRef = useRef<number>(0)
  
  const { user, token, isAuthenticated } = useAuth()
  
  const wsUrl = url || (import.meta.env.VITE_WS_URL || 'ws://localhost:8000')
  
  // Message handlers
  const messageHandlers = useRef<Map<string, (data: any) => void>>(new Map())
  
  // Connect to WebSocket
  const connect = useCallback(() => {
    if (socketRef.current?.connected || !isAuthenticated) {
      return
    }
    
    setState(prev => ({ ...prev, connectionStatus: 'connecting' }))
    
    try {
      const socket = io(wsUrl, {
        auth: {
          token,
          userId: user?.id,
          clientId: `web_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
        },
        transports: ['websocket', 'polling'],
        timeout: 10000,
        reconnection: true,
        reconnectionDelay: 1000,
        reconnectionDelayMax: 5000,
        maxReconnectionAttempts: 5
      })
      
      socket.on('connect', () => {
        console.log('🔌 WebSocket connected')
        setState(prev => ({
          ...prev,
          isConnected: true,
          connectionStatus: 'connected'
        }))
        
        // Subscribe to relevant channels
        socket.emit('subscribe', {
          channels: ['dashboard', 'notifications', 'mqtt_events']
        })
        
        // Start ping/pong for latency measurement
        startPingMeasurement(socket)
      })
      
      socket.on('disconnect', (reason) => {
        console.log('🔌 WebSocket disconnected:', reason)
        setState(prev => ({
          ...prev,
          isConnected: false,
          connectionStatus: 'disconnected',
          latency: 0
        }))
        
        stopPingMeasurement()
      })
      
      socket.on('connect_error', (error) => {
        console.error('❌ WebSocket connection error:', error)
        setState(prev => ({
          ...prev,
          isConnected: false,
          connectionStatus: 'error',
          latency: 0
        }))
      })
      
      socket.on('reconnect', (attemptNumber) => {
        console.log(`🔄 WebSocket reconnected after ${attemptNumber} attempts`)
      })
      
      socket.on('reconnect_failed', () => {
        console.error('❌ WebSocket reconnection failed')
        setState(prev => ({
          ...prev,
          connectionStatus: 'error'
        }))
      })
      
      // Handle incoming messages
      socket.onAny((eventName, data) => {
        const message: WebSocketMessage = {
          type: eventName,
          data,
          timestamp: new Date().toISOString(),
          priority: data?.priority || 'normal'
        }
        
        setState(prev => ({ ...prev, lastMessage: message }))
        
        // Call specific handler if exists
        const handler = messageHandlers.current.get(eventName)
        if (handler) {
          handler(data)
        }
        
        // Log high priority messages
        if (message.priority === 'high' || message.priority === 'critical') {
          console.log(`🔥 High priority message: ${eventName}`, data)
        }
      })
      
      // Handle pong for latency measurement
      socket.on('pong', () => {
        const latency = Date.now() - lastPingRef.current
        setState(prev => ({ ...prev, latency }))
      })
      
      socketRef.current = socket
      
    } catch (error) {
      console.error('❌ WebSocket connection failed:', error)
      setState(prev => ({
        ...prev,
        connectionStatus: 'error'
      }))
    }
  }, [wsUrl, token, user?.id, isAuthenticated])
  
  // Disconnect from WebSocket
  const disconnect = useCallback(() => {
    stopPingMeasurement()
    
    if (reconnectTimeoutRef.current) {
      clearTimeout(reconnectTimeoutRef.current)
    }
    
    if (socketRef.current) {
      socketRef.current.disconnect()
      socketRef.current = null
    }
    
    setState({
      isConnected: false,
      connectionStatus: 'disconnected',
      lastMessage: null,
      latency: 0
    })
  }, [])
  
  // Send message
  const send = useCallback((event: string, data: any) => {
    if (socketRef.current?.connected) {
      socketRef.current.emit(event, data)
      return true
    } else {
      console.warn('⚠️ WebSocket not connected, cannot send message')
      return false
    }
  }, [])
  
  // Subscribe to specific message types
  const subscribe = useCallback((eventType: string, handler: (data: any) => void) => {
    messageHandlers.current.set(eventType, handler)
    
    return () => {
      messageHandlers.current.delete(eventType)
    }
  }, [])
  
  // Join a room/channel
  const joinRoom = useCallback((room: string) => {
    return send('join_room', { room })
  }, [send])
  
  // Leave a room/channel
  const leaveRoom = useCallback((room: string) => {
    return send('leave_room', { room })
  }, [send])
  
  // Start ping measurement for latency
  const startPingMeasurement = (socket: Socket) => {
    pingIntervalRef.current = setInterval(() => {
      lastPingRef.current = Date.now()
      socket.emit('ping')
    }, 30000) // Ping every 30 seconds
  }
  
  // Stop ping measurement
  const stopPingMeasurement = () => {
    if (pingIntervalRef.current) {
      clearInterval(pingIntervalRef.current)
      pingIntervalRef.current = undefined
    }
  }
  
  // Connection effect
  useEffect(() => {
    if (isAuthenticated && !socketRef.current) {
      connect()
    } else if (!isAuthenticated && socketRef.current) {
      disconnect()
    }
    
    return () => {
      disconnect()
    }
  }, [isAuthenticated, connect, disconnect])
  
  // Cleanup on unmount
  useEffect(() => {
    return () => {
      disconnect()
    }
  }, [disconnect])
  
  // Auto-reconnect on network changes
  useEffect(() => {
    const handleOnline = () => {
      console.log('🌐 Network back online, reconnecting WebSocket...')
      if (!socketRef.current?.connected) {
        setTimeout(connect, 1000)
      }
    }
    
    const handleOffline = () => {
      console.log('🌐 Network offline')
    }
    
    window.addEventListener('online', handleOnline)
    window.addEventListener('offline', handleOffline)
    
    return () => {
      window.removeEventListener('online', handleOnline)
      window.removeEventListener('offline', handleOffline)
    }
  }, [connect])
  
  // Connection quality indicator
  const getConnectionQuality = (): 'excellent' | 'good' | 'fair' | 'poor' | 'disconnected' => {
    if (!state.isConnected) return 'disconnected'
    
    if (state.latency < 50) return 'excellent'
    if (state.latency < 150) return 'good'
    if (state.latency < 300) return 'fair'
    return 'poor'
  }
  
  return {
    ...state,
    connect,
    disconnect,
    send,
    subscribe,
    joinRoom,
    leaveRoom,
    connectionQuality: getConnectionQuality()
  }
}

// Hook for specific WebSocket channels
export const useWebSocketChannel = (channel: string) => {
  const { subscribe, joinRoom, leaveRoom, isConnected } = useWebSocket()
  const [messages, setMessages] = useState<WebSocketMessage[]>([])
  
  useEffect(() => {
    if (isConnected) {
      joinRoom(channel)
      
      const unsubscribe = subscribe(channel, (data) => {
        const message: WebSocketMessage = {
          type: channel,
          data,
          timestamp: new Date().toISOString()
        }
        
        setMessages(prev => [message, ...prev.slice(0, 99)]) // Keep last 100 messages
      })
      
      return () => {
        unsubscribe()
        leaveRoom(channel)
      }
    }
  }, [channel, isConnected, subscribe, joinRoom, leaveRoom])
  
  return { messages, isConnected }
}

// Hook for real-time notifications
export const useRealtimeNotifications = () => {
  const { subscribe, isConnected } = useWebSocket()
  const [notifications, setNotifications] = useState<WebSocketMessage[]>([])
  
  useEffect(() => {
    if (isConnected) {
      const unsubscribe = subscribe('notification', (data) => {
        const notification: WebSocketMessage = {
          type: 'notification',
          data,
          timestamp: new Date().toISOString(),
          priority: data.priority || 'normal'
        }
        
        setNotifications(prev => [notification, ...prev.slice(0, 49)]) // Keep last 50 notifications
        
        // Show browser notification for high priority
        if (notification.priority === 'high' || notification.priority === 'critical') {
          if ('Notification' in window && Notification.permission === 'granted') {
            new Notification(data.title || 'MEEP 3.0 SUPREMO', {
              body: data.message,
              icon: '/favicon.ico',
              tag: data.id
            })
          }
        }
      })
      
      return unsubscribe
    }
  }, [isConnected, subscribe])
  
  const clearNotifications = () => setNotifications([])
  const markAsRead = (id: string) => {
    setNotifications(prev => 
      prev.map(n => 
        n.data.id === id 
          ? { ...n, data: { ...n.data, read: true } }
          : n
      )
    )
  }
  
  return { 
    notifications, 
    unreadCount: notifications.filter(n => !n.data.read).length,
    clearNotifications,
    markAsRead
  }
}

export default useWebSocket