import { useState, useEffect } from 'react'
import { create } from 'zustand'

export interface Notification {
  id: string
  type: 'info' | 'success' | 'warning' | 'error'
  title: string
  message: string
  timestamp: Date
  read: boolean
  category: 'system' | 'sales' | 'event' | 'cashless' | 'printing' | 'security'
  priority: 'low' | 'medium' | 'high' | 'critical'
  actions?: {
    label: string
    action: () => void
    type?: 'primary' | 'secondary'
  }[]
  metadata?: Record<string, any>
}

interface NotificationState {
  notifications: Notification[]
  unreadCount: number
  settings: {
    enabled: boolean
    categories: Record<string, boolean>
    sound: boolean
    desktop: boolean
    email: boolean
  }
}

interface NotificationActions {
  addNotification: (notification: Omit<Notification, 'id' | 'timestamp' | 'read'>) => void
  markAsRead: (id: string) => void
  markAllAsRead: () => void
  removeNotification: (id: string) => void
  clearAll: () => void
  updateSettings: (settings: Partial<NotificationState['settings']>) => void
}

type NotificationStore = NotificationState & NotificationActions

export const useNotificationStore = create<NotificationStore>((set, get) => ({
  notifications: [],
  unreadCount: 0,
  settings: {
    enabled: true,
    categories: {
      system: true,
      sales: true,
      event: true,
      cashless: true,
      printing: true,
      security: true
    },
    sound: true,
    desktop: true,
    email: false
  },

  addNotification: (notification) => {
    const newNotification: Notification = {
      ...notification,
      id: crypto.randomUUID(),
      timestamp: new Date(),
      read: false
    }

    set(state => ({
      notifications: [newNotification, ...state.notifications].slice(0, 100), // Keep only last 100
      unreadCount: state.unreadCount + 1
    }))

    // Play sound if enabled
    const { settings } = get()
    if (settings.enabled && settings.sound && settings.categories[notification.category]) {
      playNotificationSound(notification.priority)
    }

    // Show desktop notification if enabled
    if (settings.enabled && settings.desktop && settings.categories[notification.category]) {
      showDesktopNotification(newNotification)
    }

    console.log(`🔔 Nova notificação: ${notification.title}`)
  },

  markAsRead: (id) => {
    set(state => ({
      notifications: state.notifications.map(n => 
        n.id === id ? { ...n, read: true } : n
      ),
      unreadCount: Math.max(0, state.unreadCount - 1)
    }))
  },

  markAllAsRead: () => {
    set(state => ({
      notifications: state.notifications.map(n => ({ ...n, read: true })),
      unreadCount: 0
    }))
  },

  removeNotification: (id) => {
    set(state => {
      const notification = state.notifications.find(n => n.id === id)
      const wasUnread = notification && !notification.read
      
      return {
        notifications: state.notifications.filter(n => n.id !== id),
        unreadCount: wasUnread ? Math.max(0, state.unreadCount - 1) : state.unreadCount
      }
    })
  },

  clearAll: () => {
    set({
      notifications: [],
      unreadCount: 0
    })
  },

  updateSettings: (newSettings) => {
    set(state => ({
      settings: { ...state.settings, ...newSettings }
    }))
  }
}))

// Hook for using notifications
export const useNotifications = () => {
  const store = useNotificationStore()
  
  // Real-time notification listener (mock for now)
  useEffect(() => {
    // In production, this would connect to WebSocket or SSE
    const interval = setInterval(() => {
      // Mock real-time notifications for demo
      if (Math.random() > 0.98) { // 2% chance every second
        const mockNotifications = [
          {
            type: 'info' as const,
            title: 'Nova venda registrada',
            message: 'Venda de R$ 45,00 no caixa principal',
            category: 'sales' as const,
            priority: 'medium' as const
          },
          {
            type: 'warning' as const,
            title: 'Impressora offline',
            message: 'Impressora do bar está desconectada',
            category: 'printing' as const,
            priority: 'high' as const
          },
          {
            type: 'success' as const,
            title: 'Check-in realizado',
            message: '25 pessoas fizeram check-in nos últimos 5 minutos',
            category: 'event' as const,
            priority: 'low' as const
          }
        ]
        
        const randomNotification = mockNotifications[Math.floor(Math.random() * mockNotifications.length)]
        store.addNotification(randomNotification)
      }
    }, 1000)

    return () => clearInterval(interval)
  }, [store])

  return store
}

// Utility functions
const playNotificationSound = (priority: string) => {
  if (!window.AudioContext && !window.webkitAudioContext) return
  
  try {
    const audioContext = new (window.AudioContext || window.webkitAudioContext)()
    const oscillator = audioContext.createOscillator()
    const gainNode = audioContext.createGain()
    
    oscillator.connect(gainNode)
    gainNode.connect(audioContext.destination)
    
    // Different tones for different priorities
    switch (priority) {
      case 'critical':
        oscillator.frequency.setValueAtTime(800, audioContext.currentTime)
        gainNode.gain.setValueAtTime(0.3, audioContext.currentTime)
        break
      case 'high':
        oscillator.frequency.setValueAtTime(600, audioContext.currentTime)
        gainNode.gain.setValueAtTime(0.2, audioContext.currentTime)
        break
      case 'medium':
        oscillator.frequency.setValueAtTime(400, audioContext.currentTime)
        gainNode.gain.setValueAtTime(0.15, audioContext.currentTime)
        break
      default:
        oscillator.frequency.setValueAtTime(300, audioContext.currentTime)
        gainNode.gain.setValueAtTime(0.1, audioContext.currentTime)
    }
    
    oscillator.type = 'sine'
    oscillator.start()
    oscillator.stop(audioContext.currentTime + 0.2)
    
  } catch (error) {
    console.warn('Could not play notification sound:', error)
  }
}

const showDesktopNotification = (notification: Notification) => {
  if (!('Notification' in window)) return
  
  if (Notification.permission === 'granted') {
    const desktopNotification = new Notification(notification.title, {
      body: notification.message,
      icon: '/favicon.ico',
      tag: notification.id,
      badge: '/badge-icon.png',
      requireInteraction: notification.priority === 'critical'
    })
    
    desktopNotification.onclick = () => {
      window.focus()
      desktopNotification.close()
    }
    
    // Auto-close after delay (except critical notifications)
    if (notification.priority !== 'critical') {
      setTimeout(() => {
        desktopNotification.close()
      }, 5000)
    }
    
  } else if (Notification.permission !== 'denied') {
    Notification.requestPermission().then(permission => {
      if (permission === 'granted') {
        showDesktopNotification(notification)
      }
    })
  }
}

// Hook for requesting notification permission
export const useNotificationPermission = () => {
  const [permission, setPermission] = useState<NotificationPermission>(
    'Notification' in window ? Notification.permission : 'denied'
  )

  const requestPermission = async () => {
    if ('Notification' in window) {
      const result = await Notification.requestPermission()
      setPermission(result)
      return result
    }
    return 'denied'
  }

  return { permission, requestPermission }
}