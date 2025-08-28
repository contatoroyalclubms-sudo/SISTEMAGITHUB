import React, { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { 
  TrendingUp, TrendingDown, Users, DollarSign, 
  ShoppingCart, CreditCard, Printer, Calendar,
  Activity, AlertTriangle, CheckCircle, Clock,
  BarChart3, PieChart, LineChart, Zap
} from 'lucide-react'

import MetricCard from '@components/MetricCard'
import RevenueChart from '@components/charts/RevenueChart'
import SalesDistribution from '@components/charts/SalesDistribution'
import LiveTransactions from '@components/LiveTransactions'
import EventsOverview from '@components/EventsOverview'
import SystemStatus from '@components/SystemStatus'
import AIInsights from '@components/AIInsights'
import { useAnalytics } from '@hooks/useAnalytics'
import { useWebSocket } from '@hooks/useWebSocket'
import { useAuth } from '@hooks/useAuth'

interface DashboardData {
  metrics: {
    totalRevenue: number
    totalSales: number
    activeEvents: number
    onlineUsers: number
    averageTicket: number
    conversionRate: number
    cashlessBalance: number
    printedTickets: number
  }
  trends: {
    revenue: number
    sales: number
    users: number
    conversion: number
  }
  recentActivity: Array<{
    id: string
    type: string
    description: string
    timestamp: string
    amount?: number
    status: string
  }>
}

const Dashboard: React.FC = () => {
  const [dashboardData, setDashboardData] = useState<DashboardData | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [selectedPeriod, setSelectedPeriod] = useState('today')
  const [autoRefresh, setAutoRefresh] = useState(true)
  
  const { user } = useAuth()
  const { getDashboardData, isLoading: analyticsLoading } = useAnalytics()
  const { isConnected, lastMessage } = useWebSocket()

  // Real-time data updates
  useEffect(() => {
    const loadDashboardData = async () => {
      try {
        setIsLoading(true)
        const data = await getDashboardData(selectedPeriod)
        setDashboardData(data)
      } catch (error) {
        console.error('Failed to load dashboard data:', error)
      } finally {
        setIsLoading(false)
      }
    }

    loadDashboardData()

    // Auto-refresh every 30 seconds
    if (autoRefresh) {
      const interval = setInterval(loadDashboardData, 30000)
      return () => clearInterval(interval)
    }
  }, [selectedPeriod, autoRefresh, getDashboardData])

  // WebSocket real-time updates
  useEffect(() => {
    if (lastMessage && dashboardData) {
      // Update metrics based on real-time events
      switch (lastMessage.type) {
        case 'pos_transaction':
          setDashboardData(prev => prev ? {
            ...prev,
            metrics: {
              ...prev.metrics,
              totalRevenue: prev.metrics.totalRevenue + (lastMessage.data.amount || 0),
              totalSales: prev.metrics.totalSales + 1
            }
          } : null)
          break
        
        case 'cashless_transaction':
          setDashboardData(prev => prev ? {
            ...prev,
            metrics: {
              ...prev.metrics,
              cashlessBalance: prev.metrics.cashlessBalance - (lastMessage.data.amount || 0)
            }
          } : null)
          break
          
        case 'checkin_scan':
          setDashboardData(prev => prev ? {
            ...prev,
            metrics: {
              ...prev.metrics,
              printedTickets: prev.metrics.printedTickets + 1
            }
          } : null)
          break
      }
    }
  }, [lastMessage, dashboardData])

  if (isLoading || !dashboardData) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="text-center">
          <div className="animate-spin w-12 h-12 border-4 border-primary-500 border-t-transparent rounded-full mx-auto mb-4"></div>
          <p className="text-supreme-400">Carregando dashboard...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-white">
            Dashboard
          </h1>
          <p className="text-supreme-400 mt-1">
            Bem-vindo de volta, {user?.name?.split(' ')[0]}! 
            {isConnected ? (
              <span className="inline-flex items-center ml-2 text-success-400">
                <Activity className="w-4 h-4 mr-1" />
                Tempo Real
              </span>
            ) : (
              <span className="inline-flex items-center ml-2 text-warning-400">
                <Clock className="w-4 h-4 mr-1" />
                Offline
              </span>
            )}
          </p>
        </div>
        
        <div className="flex items-center space-x-4">
          {/* Period Selector */}
          <select
            value={selectedPeriod}
            onChange={(e) => setSelectedPeriod(e.target.value)}
            className="input w-32"
          >
            <option value="today">Hoje</option>
            <option value="week">7 dias</option>
            <option value="month">30 dias</option>
            <option value="quarter">3 meses</option>
          </select>
          
          {/* Auto-refresh Toggle */}
          <button
            onClick={() => setAutoRefresh(!autoRefresh)}
            className={`p-2 rounded-lg transition-colors ${
              autoRefresh 
                ? 'bg-primary-600 text-white' 
                : 'bg-supreme-800 text-supreme-400 hover:text-white'
            }`}
          >
            <Zap className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Key Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <MetricCard
          title="Receita Total"
          value={`R$ ${dashboardData.metrics.totalRevenue.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`}
          change={dashboardData.trends.revenue}
          icon={DollarSign}
          color="primary"
        />
        
        <MetricCard
          title="Vendas"
          value={dashboardData.metrics.totalSales.toLocaleString('pt-BR')}
          change={dashboardData.trends.sales}
          icon={ShoppingCart}
          color="secondary"
        />
        
        <MetricCard
          title="Usuários Online"
          value={dashboardData.metrics.onlineUsers.toLocaleString('pt-BR')}
          change={dashboardData.trends.users}
          icon={Users}
          color="accent"
        />
        
        <MetricCard
          title="Taxa de Conversão"
          value={`${dashboardData.metrics.conversionRate.toFixed(1)}%`}
          change={dashboardData.trends.conversion}
          icon={TrendingUp}
          color="success"
        />
      </div>

      {/* Secondary Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="metric-card"
        >
          <div className="flex items-center justify-between mb-4">
            <div className="p-3 bg-primary-500/10 rounded-xl">
              <Calendar className="w-6 h-6 text-primary-500" />
            </div>
            <span className="text-2xl font-bold text-success-400">
              {dashboardData.metrics.activeEvents}
            </span>
          </div>
          <h3 className="font-medium text-supreme-300">Eventos Ativos</h3>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="metric-card"
        >
          <div className="flex items-center justify-between mb-4">
            <div className="p-3 bg-secondary-500/10 rounded-xl">
              <CreditCard className="w-6 h-6 text-secondary-500" />
            </div>
            <span className="text-2xl font-bold text-white">
              R$ {dashboardData.metrics.averageTicket.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
            </span>
          </div>
          <h3 className="font-medium text-supreme-300">Ticket Médio</h3>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="metric-card"
        >
          <div className="flex items-center justify-between mb-4">
            <div className="p-3 bg-accent-500/10 rounded-xl">
              <CreditCard className="w-6 h-6 text-accent-500" />
            </div>
            <span className="text-2xl font-bold text-white">
              R$ {dashboardData.metrics.cashlessBalance.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
            </span>
          </div>
          <h3 className="font-medium text-supreme-300">Saldo Cashless</h3>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
          className="metric-card"
        >
          <div className="flex items-center justify-between mb-4">
            <div className="p-3 bg-warning-500/10 rounded-xl">
              <Printer className="w-6 h-6 text-warning-500" />
            </div>
            <span className="text-2xl font-bold text-white">
              {dashboardData.metrics.printedTickets.toLocaleString('pt-BR')}
            </span>
          </div>
          <h3 className="font-medium text-supreme-300">Ingressos Impressos</h3>
        </motion.div>
      </div>

      {/* Charts and Analytics */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Revenue Chart */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5 }}
          className="card"
        >
          <div className="card-header">
            <h3 className="text-lg font-semibold text-white flex items-center">
              <BarChart3 className="w-5 h-5 mr-2" />
              Receita por Período
            </h3>
          </div>
          <div className="card-body">
            <RevenueChart period={selectedPeriod} />
          </div>
        </motion.div>

        {/* Sales Distribution */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.6 }}
          className="card"
        >
          <div className="card-header">
            <h3 className="text-lg font-semibold text-white flex items-center">
              <PieChart className="w-5 h-5 mr-2" />
              Distribuição de Vendas
            </h3>
          </div>
          <div className="card-body">
            <SalesDistribution period={selectedPeriod} />
          </div>
        </motion.div>
      </div>

      {/* Live Data Section */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        {/* Live Transactions */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.7 }}
          className="card"
        >
          <div className="card-header">
            <h3 className="text-lg font-semibold text-white flex items-center">
              <Activity className="w-5 h-5 mr-2" />
              Transações em Tempo Real
            </h3>
          </div>
          <div className="card-body p-0">
            <LiveTransactions />
          </div>
        </motion.div>

        {/* Events Overview */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.8 }}
          className="card"
        >
          <div className="card-header">
            <h3 className="text-lg font-semibold text-white flex items-center">
              <Calendar className="w-5 h-5 mr-2" />
              Eventos
            </h3>
          </div>
          <div className="card-body p-0">
            <EventsOverview />
          </div>
        </motion.div>

        {/* System Status */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.9 }}
          className="card"
        >
          <div className="card-header">
            <h3 className="text-lg font-semibold text-white flex items-center">
              <CheckCircle className="w-5 h-5 mr-2" />
              Status do Sistema
            </h3>
          </div>
          <div className="card-body p-0">
            <SystemStatus />
          </div>
        </motion.div>
      </div>

      {/* AI Insights */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 1.0 }}
        className="card"
      >
        <div className="card-header">
          <h3 className="text-lg font-semibold text-white flex items-center">
            <LineChart className="w-5 h-5 mr-2" />
            Insights Inteligentes
            <span className="ml-2 px-2 py-1 text-xs bg-gradient-primary text-white rounded-full">
              IA
            </span>
          </h3>
        </div>
        <div className="card-body">
          <AIInsights period={selectedPeriod} />
        </div>
      </motion.div>

      {/* Recent Activity */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 1.1 }}
        className="card"
      >
        <div className="card-header">
          <h3 className="text-lg font-semibold text-white">Atividade Recente</h3>
        </div>
        <div className="card-body p-0">
          <div className="space-y-0">
            {dashboardData.recentActivity.map((activity, index) => (
              <div
                key={activity.id}
                className={`p-4 flex items-center justify-between hover:bg-supreme-800/50 transition-colors ${
                  index !== dashboardData.recentActivity.length - 1 ? 'border-b border-supreme-800' : ''
                }`}
              >
                <div className="flex items-center space-x-3">
                  <div className={`p-2 rounded-lg ${
                    activity.type === 'sale' ? 'bg-success-500/10' :
                    activity.type === 'error' ? 'bg-danger-500/10' :
                    activity.type === 'warning' ? 'bg-warning-500/10' :
                    'bg-primary-500/10'
                  }`}>
                    {activity.type === 'sale' ? (
                      <ShoppingCart className={`w-4 h-4 ${
                        activity.type === 'sale' ? 'text-success-500' :
                        activity.type === 'error' ? 'text-danger-500' :
                        activity.type === 'warning' ? 'text-warning-500' :
                        'text-primary-500'
                      }`} />
                    ) : activity.type === 'error' ? (
                      <AlertTriangle className="w-4 h-4 text-danger-500" />
                    ) : activity.type === 'warning' ? (
                      <AlertTriangle className="w-4 h-4 text-warning-500" />
                    ) : (
                      <Activity className="w-4 h-4 text-primary-500" />
                    )}
                  </div>
                  <div>
                    <p className="text-sm font-medium text-white">
                      {activity.description}
                    </p>
                    <p className="text-xs text-supreme-400">
                      {new Date(activity.timestamp).toLocaleString('pt-BR')}
                    </p>
                  </div>
                </div>
                
                <div className="text-right">
                  {activity.amount && (
                    <p className="text-sm font-medium text-success-400">
                      R$ {activity.amount.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                    </p>
                  )}
                  <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                    activity.status === 'completed' ? 'bg-success-500/10 text-success-400' :
                    activity.status === 'failed' ? 'bg-danger-500/10 text-danger-400' :
                    activity.status === 'pending' ? 'bg-warning-500/10 text-warning-400' :
                    'bg-primary-500/10 text-primary-400'
                  }`}>
                    {activity.status === 'completed' ? 'Concluído' :
                     activity.status === 'failed' ? 'Falhou' :
                     activity.status === 'pending' ? 'Pendente' : activity.status}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </motion.div>
    </div>
  )
}

export default Dashboard