import React, { useState, useEffect } from 'react'
import { Outlet, useLocation, Link } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { 
  Menu, X, Home, Calendar, ShoppingCart, Printer, 
  CreditCard, FileText, BarChart3, Settings, User, 
  Bell, Search, Wifi, WifiOff, Maximize2, Minimize2
} from 'lucide-react'

import { useAuth } from '@hooks/useAuth'
import { useNetwork } from '@hooks/useNetwork'
import { useNotifications } from '@hooks/useNotifications'

interface NavigationItem {
  name: string
  href: string
  icon: React.ElementType
  badge?: number
  description: string
}

const navigation: NavigationItem[] = [
  { 
    name: 'Dashboard', 
    href: '/dashboard', 
    icon: Home, 
    description: 'Visão geral do sistema' 
  },
  { 
    name: 'Eventos', 
    href: '/eventos', 
    icon: Calendar, 
    description: 'Gestão completa de eventos' 
  },
  { 
    name: 'Vendas', 
    href: '/vendas', 
    icon: ShoppingCart, 
    badge: 5,
    description: 'Sistema POS e vendas' 
  },
  { 
    name: 'Impressão', 
    href: '/impressao', 
    icon: Printer,
    description: 'Gateway de impressão' 
  },
  { 
    name: 'Cashless', 
    href: '/cashless', 
    icon: CreditCard,
    description: 'Pagamentos sem contato' 
  },
  { 
    name: 'Comandas', 
    href: '/comandas', 
    icon: FileText,
    badge: 12,
    description: 'Gestão de pedidos' 
  },
  { 
    name: 'Analytics', 
    href: '/analytics', 
    icon: BarChart3,
    description: 'Relatórios e métricas' 
  },
]

const Layout: React.FC = () => {
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [isFullscreen, setIsFullscreen] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  
  const location = useLocation()
  const { user, logout } = useAuth()
  const { isOnline } = useNetwork()
  const { notifications, unreadCount } = useNotifications()
  
  // Handle fullscreen toggle
  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen()
      setIsFullscreen(true)
    } else {
      document.exitFullscreen()
      setIsFullscreen(false)
    }
  }
  
  // Handle escape key
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setSidebarOpen(false)
        setSearchQuery('')
      }
      if (event.key === 'F11') {
        event.preventDefault()
        toggleFullscreen()
      }
    }
    
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [])
  
  // Current page info
  const currentPage = navigation.find(item => 
    location.pathname.startsWith(item.href)
  ) || navigation[0]
  
  // Sidebar animation variants
  const sidebarVariants = {
    open: { x: 0, opacity: 1 },
    closed: { x: '-100%', opacity: 0 }
  }
  
  const overlayVariants = {
    open: { opacity: 1 },
    closed: { opacity: 0 }
  }

  return (
    <div className="min-h-screen bg-supreme-950 flex">
      {/* Mobile Sidebar Overlay */}
      <AnimatePresence>
        {sidebarOpen && (
          <motion.div
            initial="closed"
            animate="open"
            exit="closed"
            variants={overlayVariants}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 bg-black/50 backdrop-blur-sm z-40 lg:hidden"
            onClick={() => setSidebarOpen(false)}
          />
        )}
      </AnimatePresence>
      
      {/* Sidebar */}
      <motion.div
        initial="closed"
        animate={sidebarOpen ? "open" : "closed"}
        variants={sidebarVariants}
        transition={{ duration: 0.3, type: "tween" }}
        className={`
          fixed lg:static inset-y-0 left-0 z-50 w-72
          bg-supreme-900 border-r border-supreme-800
          flex flex-col shadow-2xl lg:shadow-none
          ${sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}
        `}
      >
        {/* Sidebar Header */}
        <div className="flex items-center justify-between h-16 px-6 border-b border-supreme-800">
          <div className="flex items-center space-x-3">
            <div className="w-8 h-8 bg-gradient-primary rounded-lg flex items-center justify-center">
              <span className="text-white font-bold text-sm">M3</span>
            </div>
            <div>
              <h1 className="text-lg font-bold text-white">MEEP 3.0</h1>
              <p className="text-xs text-supreme-400">SUPREMO</p>
            </div>
          </div>
          <button
            onClick={() => setSidebarOpen(false)}
            className="lg:hidden p-1 rounded-md hover:bg-supreme-800 text-supreme-400 hover:text-white"
          >
            <X size={20} />
          </button>
        </div>
        
        {/* Search Bar */}
        <div className="p-4 border-b border-supreme-800">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-supreme-400 w-4 h-4" />
            <input
              type="text"
              placeholder="Buscar..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2 bg-supreme-800 border border-supreme-700 rounded-lg text-sm text-white placeholder-supreme-400 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
            />
          </div>
        </div>
        
        {/* Navigation */}
        <nav className="flex-1 px-4 py-4 space-y-2 overflow-y-auto scrollbar-thin">
          {navigation.map((item) => {
            const isActive = location.pathname.startsWith(item.href)
            const Icon = item.icon
            
            return (
              <Link
                key={item.name}
                to={item.href}
                onClick={() => setSidebarOpen(false)}
                className={`
                  flex items-center px-3 py-3 rounded-xl text-sm font-medium transition-all duration-200 group
                  ${isActive 
                    ? 'bg-primary-600 text-white shadow-lg' 
                    : 'text-supreme-300 hover:text-white hover:bg-supreme-800'
                  }
                `}
              >
                <Icon size={20} className="mr-3 flex-shrink-0" />
                <div className="flex-1">
                  <div className="flex items-center justify-between">
                    <span>{item.name}</span>
                    {item.badge && (
                      <span className="bg-accent-500 text-white text-xs px-2 py-1 rounded-full">
                        {item.badge}
                      </span>
                    )}
                  </div>
                  <p className={`text-xs mt-1 ${isActive ? 'text-purple-100' : 'text-supreme-500'}`}>
                    {item.description}
                  </p>
                </div>
              </Link>
            )
          })}
        </nav>
        
        {/* User Profile */}
        <div className="border-t border-supreme-800 p-4">
          <div className="flex items-center space-x-3 mb-4">
            <div className="w-10 h-10 bg-gradient-secondary rounded-full flex items-center justify-center">
              <User size={20} className="text-white" />
            </div>
            <div className="flex-1">
              <p className="text-sm font-medium text-white">{user?.name || 'Usuário'}</p>
              <p className="text-xs text-supreme-400">{user?.email || 'user@meep.com'}</p>
            </div>
            <div className={`w-3 h-3 rounded-full ${isOnline ? 'bg-success-500' : 'bg-danger-500'}`} />
          </div>
          
          <div className="flex space-x-2">
            <Link
              to="/profile"
              className="flex-1 btn-outline text-xs py-2"
              onClick={() => setSidebarOpen(false)}
            >
              Perfil
            </Link>
            <Link
              to="/settings"
              className="flex-1 btn-outline text-xs py-2"
              onClick={() => setSidebarOpen(false)}
            >
              Config
            </Link>
            <button
              onClick={logout}
              className="btn-outline text-xs py-2 px-3"
            >
              Sair
            </button>
          </div>
        </div>
      </motion.div>
      
      {/* Main Content */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Top Bar */}
        <header className="bg-supreme-900 border-b border-supreme-800 h-16 flex items-center justify-between px-4 lg:px-6">
          <div className="flex items-center space-x-4">
            <button
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 rounded-md hover:bg-supreme-800 text-supreme-400 hover:text-white"
            >
              <Menu size={20} />
            </button>
            
            <div className="hidden lg:block">
              <h1 className="text-lg font-semibold text-white">{currentPage.name}</h1>
              <p className="text-sm text-supreme-400">{currentPage.description}</p>
            </div>
          </div>
          
          <div className="flex items-center space-x-4">
            {/* Network Status */}
            <div className="flex items-center space-x-2">
              {isOnline ? (
                <Wifi size={16} className="text-success-500" />
              ) : (
                <WifiOff size={16} className="text-danger-500" />
              )}
              <span className="text-xs text-supreme-400 hidden sm:block">
                {isOnline ? 'Online' : 'Offline'}
              </span>
            </div>
            
            {/* Notifications */}
            <div className="relative">
              <button className="p-2 rounded-md hover:bg-supreme-800 text-supreme-400 hover:text-white relative">
                <Bell size={20} />
                {unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 bg-danger-500 text-white text-xs w-5 h-5 rounded-full flex items-center justify-center">
                    {unreadCount}
                  </span>
                )}
              </button>
            </div>
            
            {/* Fullscreen Toggle */}
            <button
              onClick={toggleFullscreen}
              className="p-2 rounded-md hover:bg-supreme-800 text-supreme-400 hover:text-white hidden sm:block"
            >
              {isFullscreen ? <Minimize2 size={20} /> : <Maximize2 size={20} />}
            </button>
            
            {/* User Menu */}
            <div className="relative">
              <button className="flex items-center space-x-2 p-2 rounded-md hover:bg-supreme-800">
                <div className="w-8 h-8 bg-gradient-accent rounded-full flex items-center justify-center">
                  <User size={16} className="text-white" />
                </div>
                <span className="text-sm font-medium text-white hidden sm:block">
                  {user?.name?.split(' ')[0] || 'Usuário'}
                </span>
              </button>
            </div>
          </div>
        </header>
        
        {/* Page Content */}
        <main className="flex-1 overflow-auto bg-supreme-950 p-4 lg:p-6">
          <motion.div
            key={location.pathname}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            transition={{ duration: 0.2 }}
            className="h-full"
          >
            <Outlet />
          </motion.div>
        </main>
      </div>
    </div>
  )
}

export default Layout