/**
 * MEEP 3.0 SUPREMO - Service Worker
 * Advanced PWA Service Worker with offline capabilities, background sync, and push notifications
 */

const CACHE_NAME = 'meep-30-supremo-v3.0.0'
const API_CACHE_NAME = 'meep-api-cache-v3.0.0'
const DYNAMIC_CACHE_NAME = 'meep-dynamic-cache-v3.0.0'

// Static assets to cache immediately
const STATIC_ASSETS = [
  '/',
  '/dashboard',
  '/login',
  '/offline.html',
  '/manifest.json',
  '/icons/icon-192.png',
  '/icons/icon-512.png'
]

// API routes that can be cached
const CACHEABLE_API_ROUTES = [
  '/api/v1/analytics/dashboard',
  '/api/v1/events',
  '/api/v1/sales',
  '/api/v1/auth/profile'
]

// Network-first routes (always try network first)
const NETWORK_FIRST_ROUTES = [
  '/api/v1/auth/login',
  '/api/v1/auth/logout',
  '/api/v1/auth/refresh',
  '/api/v1/sales/create',
  '/api/v1/cashless/transaction'
]

// Background sync tags
const SYNC_TAGS = {
  SYNC_SALES: 'sync-sales',
  SYNC_ANALYTICS: 'sync-analytics',
  SYNC_OFFLINE_ACTIONS: 'sync-offline-actions'
}

// Install event - cache static assets
self.addEventListener('install', (event) => {
  console.log('🚀 MEEP 3.0 SUPREMO SW: Installing...')
  
  event.waitUntil(
    Promise.all([
      // Cache static assets
      caches.open(CACHE_NAME).then((cache) => {
        console.log('📦 SW: Caching static assets')
        return cache.addAll(STATIC_ASSETS)
      }),
      
      // Initialize IndexedDB for offline data
      initializeOfflineStorage()
    ]).then(() => {
      console.log('✅ SW: Installation complete')
      // Skip waiting to activate immediately
      self.skipWaiting()
    })
  )
})

// Activate event - cleanup old caches
self.addEventListener('activate', (event) => {
  console.log('🔄 MEEP 3.0 SUPREMO SW: Activating...')
  
  event.waitUntil(
    Promise.all([
      // Cleanup old caches
      caches.keys().then((cacheNames) => {
        return Promise.all(
          cacheNames
            .filter((cacheName) => {
              return cacheName.startsWith('meep-') && 
                     cacheName !== CACHE_NAME &&
                     cacheName !== API_CACHE_NAME &&
                     cacheName !== DYNAMIC_CACHE_NAME
            })
            .map((cacheName) => {
              console.log(`🗑️ SW: Deleting old cache: ${cacheName}`)
              return caches.delete(cacheName)
            })
        )
      }),
      
      // Claim all clients
      self.clients.claim()
    ]).then(() => {
      console.log('✅ SW: Activation complete')
    })
  )
})

// Fetch event - handle all network requests
self.addEventListener('fetch', (event) => {
  const { request } = event
  const url = new URL(request.url)
  
  // Skip non-GET requests for caching
  if (request.method !== 'GET') {
    // Handle POST requests for offline functionality
    if (isOfflineCapableRequest(request)) {
      event.respondWith(handleOfflineCapableRequest(request))
    }
    return
  }
  
  // Handle different types of requests
  if (url.pathname.startsWith('/api/')) {
    event.respondWith(handleApiRequest(request))
  } else if (isStaticAsset(url.pathname)) {
    event.respondWith(handleStaticAsset(request))
  } else {
    event.respondWith(handleNavigationRequest(request))
  }
})

// Background Sync event
self.addEventListener('sync', (event) => {
  console.log('🔄 SW: Background sync triggered:', event.tag)
  
  switch (event.tag) {
    case SYNC_TAGS.SYNC_SALES:
      event.waitUntil(syncOfflineSales())
      break
    case SYNC_TAGS.SYNC_ANALYTICS:
      event.waitUntil(syncAnalyticsData())
      break
    case SYNC_TAGS.SYNC_OFFLINE_ACTIONS:
      event.waitUntil(syncOfflineActions())
      break
  }
})

// Push event - handle push notifications
self.addEventListener('push', (event) => {
  console.log('🔔 SW: Push notification received')
  
  const options = {
    body: 'Nova notificação do MEEP 3.0 SUPREMO',
    icon: '/icons/icon-192.png',
    badge: '/icons/badge-72.png',
    tag: 'meep-notification',
    data: {},
    actions: [
      {
        action: 'open',
        title: 'Abrir App',
        icon: '/icons/action-open.png'
      },
      {
        action: 'dismiss',
        title: 'Dispensar',
        icon: '/icons/action-dismiss.png'
      }
    ],
    requireInteraction: false,
    silent: false,
    vibrate: [200, 100, 200]
  }
  
  if (event.data) {
    try {
      const data = event.data.json()
      options.body = data.body || options.body
      options.tag = data.tag || options.tag
      options.data = data.data || options.data
      options.requireInteraction = data.requireInteraction || options.requireInteraction
      
      if (data.actions) {
        options.actions = data.actions
      }
    } catch (e) {
      console.warn('SW: Failed to parse push data:', e)
    }
  }
  
  event.waitUntil(
    self.registration.showNotification('MEEP 3.0 SUPREMO', options)
  )
})

// Notification click event
self.addEventListener('notificationclick', (event) => {
  console.log('🔔 SW: Notification clicked:', event.notification.tag)
  
  event.notification.close()
  
  const action = event.action
  const data = event.notification.data || {}
  
  event.waitUntil(
    (async () => {
      const clients = await self.clients.matchAll({
        type: 'window',
        includeUncontrolled: true
      })
      
      // If app is already open, focus it
      if (clients.length > 0) {
        const client = clients[0]
        await client.focus()
        
        // Send message to client about notification action
        client.postMessage({
          type: 'NOTIFICATION_ACTION',
          action,
          data
        })
      } else {
        // Open new window/tab
        let url = '/'
        
        if (action === 'open' || !action) {
          if (data.url) {
            url = data.url
          } else if (data.type === 'sale') {
            url = '/vendas'
          } else if (data.type === 'event') {
            url = '/eventos'
          } else if (data.type === 'alert') {
            url = '/dashboard'
          }
        }
        
        await self.clients.openWindow(url)
      }
    })()
  )
})

// Message event - handle messages from main thread
self.addEventListener('message', (event) => {
  const { type, payload } = event.data
  
  switch (type) {
    case 'SKIP_WAITING':
      self.skipWaiting()
      break
      
    case 'GET_VERSION':
      event.ports[0].postMessage({ version: CACHE_NAME })
      break
      
    case 'CLEAR_CACHE':
      event.waitUntil(clearAllCaches())
      break
      
    case 'CACHE_API_RESPONSE':
      event.waitUntil(cacheApiResponse(payload.url, payload.response))
      break
      
    case 'STORE_OFFLINE_ACTION':
      event.waitUntil(storeOfflineAction(payload))
      break
  }
})

// Helper Functions

async function handleApiRequest(request) {
  const url = new URL(request.url)
  const apiPath = url.pathname
  
  // Network-first for critical endpoints
  if (NETWORK_FIRST_ROUTES.some(route => apiPath.startsWith(route))) {
    try {
      const response = await fetch(request)
      
      // Cache successful responses
      if (response.ok && CACHEABLE_API_ROUTES.some(route => apiPath.startsWith(route))) {
        const cache = await caches.open(API_CACHE_NAME)
        cache.put(request, response.clone())
      }
      
      return response
    } catch (error) {
      console.warn('SW: Network request failed, trying cache:', error)
      return getCachedResponse(request) || createOfflineResponse()
    }
  }
  
  // Cache-first for non-critical endpoints
  const cachedResponse = await getCachedResponse(request)
  if (cachedResponse) {
    // Update cache in background
    updateCacheInBackground(request)
    return cachedResponse
  }
  
  // Fallback to network
  try {
    const response = await fetch(request)
    
    if (response.ok) {
      const cache = await caches.open(API_CACHE_NAME)
      cache.put(request, response.clone())
    }
    
    return response
  } catch (error) {
    return createOfflineResponse()
  }
}

async function handleStaticAsset(request) {
  // Cache-first for static assets
  const cachedResponse = await caches.match(request)
  if (cachedResponse) {
    return cachedResponse
  }
  
  try {
    const response = await fetch(request)
    
    if (response.ok) {
      const cache = await caches.open(DYNAMIC_CACHE_NAME)
      cache.put(request, response.clone())
    }
    
    return response
  } catch (error) {
    return createOfflineResponse()
  }
}

async function handleNavigationRequest(request) {
  try {
    const response = await fetch(request)
    return response
  } catch (error) {
    // Return cached page or offline page
    const cachedResponse = await caches.match(request)
    if (cachedResponse) {
      return cachedResponse
    }
    
    // Return offline page for navigation requests
    return caches.match('/offline.html') || createOfflineResponse()
  }
}

async function handleOfflineCapableRequest(request) {
  // Store offline action for later sync
  const requestData = {
    url: request.url,
    method: request.method,
    headers: Object.fromEntries(request.headers.entries()),
    body: request.method !== 'GET' ? await request.text() : null,
    timestamp: Date.now()
  }
  
  await storeOfflineAction(requestData)
  
  // Register background sync
  await self.registration.sync.register(SYNC_TAGS.SYNC_OFFLINE_ACTIONS)
  
  return new Response(
    JSON.stringify({ 
      success: true, 
      message: 'Action stored for sync when online',
      offline: true
    }),
    {
      status: 202,
      headers: { 'Content-Type': 'application/json' }
    }
  )
}

async function getCachedResponse(request) {
  // Try API cache first
  let response = await caches.match(request, { cacheName: API_CACHE_NAME })
  if (response) return response
  
  // Try dynamic cache
  response = await caches.match(request, { cacheName: DYNAMIC_CACHE_NAME })
  if (response) return response
  
  // Try static cache
  return caches.match(request, { cacheName: CACHE_NAME })
}

async function updateCacheInBackground(request) {
  try {
    const response = await fetch(request)
    if (response.ok) {
      const cache = await caches.open(API_CACHE_NAME)
      await cache.put(request, response.clone())
    }
  } catch (error) {
    console.warn('SW: Background cache update failed:', error)
  }
}

function createOfflineResponse() {
  return new Response(
    JSON.stringify({
      error: 'Offline',
      message: 'Esta funcionalidade não está disponível offline',
      timestamp: new Date().toISOString()
    }),
    {
      status: 503,
      statusText: 'Service Unavailable',
      headers: { 'Content-Type': 'application/json' }
    }
  )
}

function isStaticAsset(pathname) {
  return pathname.match(/\.(js|css|png|jpg|jpeg|gif|svg|woff|woff2|ttf|eot|ico)$/)
}

function isOfflineCapableRequest(request) {
  const url = new URL(request.url)
  const offlineCapableRoutes = [
    '/api/v1/sales/create',
    '/api/v1/analytics/track',
    '/api/v1/events/checkin'
  ]
  
  return offlineCapableRoutes.some(route => url.pathname.startsWith(route))
}

// IndexedDB operations for offline storage
async function initializeOfflineStorage() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open('meep-offline-storage', 1)
    
    request.onerror = () => reject(request.error)
    request.onsuccess = () => resolve(request.result)
    
    request.onupgradeneeded = (event) => {
      const db = event.target.result
      
      // Store offline actions
      if (!db.objectStoreNames.contains('offline-actions')) {
        const store = db.createObjectStore('offline-actions', { 
          keyPath: 'id', 
          autoIncrement: true 
        })
        store.createIndex('timestamp', 'timestamp', { unique: false })
        store.createIndex('synced', 'synced', { unique: false })
      }
      
      // Store cached data
      if (!db.objectStoreNames.contains('cached-data')) {
        const store = db.createObjectStore('cached-data', { keyPath: 'key' })
        store.createIndex('timestamp', 'timestamp', { unique: false })
        store.createIndex('expires', 'expires', { unique: false })
      }
      
      // Store user preferences
      if (!db.objectStoreNames.contains('user-preferences')) {
        db.createObjectStore('user-preferences', { keyPath: 'key' })
      }
    }
  })
}

async function storeOfflineAction(actionData) {
  const db = await initializeOfflineStorage()
  const transaction = db.transaction(['offline-actions'], 'readwrite')
  const store = transaction.objectStore('offline-actions')
  
  await store.add({
    ...actionData,
    synced: false,
    id: `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`
  })
}

async function syncOfflineActions() {
  console.log('🔄 SW: Syncing offline actions...')
  
  const db = await initializeOfflineStorage()
  const transaction = db.transaction(['offline-actions'], 'readonly')
  const store = transaction.objectStore('offline-actions')
  const index = store.index('synced')
  
  const unsyncedActions = await index.getAll(false)
  
  for (const action of unsyncedActions) {
    try {
      const response = await fetch(action.url, {
        method: action.method,
        headers: action.headers,
        body: action.body
      })
      
      if (response.ok) {
        // Mark as synced
        const updateTransaction = db.transaction(['offline-actions'], 'readwrite')
        const updateStore = updateTransaction.objectStore('offline-actions')
        action.synced = true
        action.syncedAt = Date.now()
        await updateStore.put(action)
        
        console.log('✅ SW: Synced offline action:', action.id)
      }
    } catch (error) {
      console.warn('SW: Failed to sync action:', action.id, error)
    }
  }
  
  // Notify clients about sync completion
  const clients = await self.clients.matchAll()
  clients.forEach(client => {
    client.postMessage({
      type: 'SYNC_COMPLETED',
      syncedCount: unsyncedActions.length
    })
  })
}

async function syncOfflineSales() {
  console.log('🔄 SW: Syncing offline sales...')
  // Implementation for syncing sales data
}

async function syncAnalyticsData() {
  console.log('🔄 SW: Syncing analytics data...')
  // Implementation for syncing analytics data
}

async function clearAllCaches() {
  const cacheNames = await caches.keys()
  await Promise.all(
    cacheNames.map(cacheName => caches.delete(cacheName))
  )
  console.log('🗑️ SW: All caches cleared')
}

async function cacheApiResponse(url, responseData) {
  const cache = await caches.open(API_CACHE_NAME)
  const response = new Response(JSON.stringify(responseData), {
    headers: { 'Content-Type': 'application/json' }
  })
  await cache.put(url, response)
}

// Periodic background sync (if supported)
if ('periodicSync' in self.registration) {
  self.addEventListener('periodicsync', (event) => {
    if (event.tag === 'background-sync') {
      event.waitUntil(performPeriodicSync())
    }
  })
}

async function performPeriodicSync() {
  console.log('🔄 SW: Performing periodic sync...')
  
  // Update critical cached data
  const criticalEndpoints = [
    '/api/v1/analytics/dashboard?period=today',
    '/api/v1/events/active',
    '/api/v1/auth/profile'
  ]
  
  for (const endpoint of criticalEndpoints) {
    try {
      const response = await fetch(endpoint)
      if (response.ok) {
        const cache = await caches.open(API_CACHE_NAME)
        await cache.put(endpoint, response.clone())
      }
    } catch (error) {
      console.warn('SW: Periodic sync failed for:', endpoint, error)
    }
  }
}

console.log('🚀 MEEP 3.0 SUPREMO Service Worker loaded successfully!')