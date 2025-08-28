import React, { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import {
  ChartBarIcon,
  CurrencyDollarIcon,
  UsersIcon,
  ShoppingCartIcon,
  TrendingUpIcon,
  TrendingDownIcon,
  CalendarIcon,
  ClockIcon,
  ArrowTopRightOnSquareIcon,
  DocumentChartBarIcon
} from '@heroicons/react/24/outline'

interface AnalyticsData {
  sales: {
    today: number
    week: number
    month: number
    change: number
  }
  revenue: {
    today: number
    week: number
    month: number
    change: number
  }
  customers: {
    active: number
    new: number
    returning: number
    change: number
  }
  events: {
    active: number
    completed: number
    total: number
    change: number
  }
  topProducts: Array<{
    name: string
    sales: number
    revenue: number
  }>
  hourlyData: Array<{
    hour: string
    sales: number
    revenue: number
  }>
  dailyData: Array<{
    date: string
    sales: number
    revenue: number
    customers: number
  }>
}

const mockAnalytics: AnalyticsData = {
  sales: {
    today: 187,
    week: 1234,
    month: 5678,
    change: 12.5
  },
  revenue: {
    today: 15420.80,
    week: 87543.20,
    month: 256789.45,
    change: 18.7
  },
  customers: {
    active: 1847,
    new: 234,
    returning: 1613,
    change: 8.3
  },
  events: {
    active: 12,
    completed: 156,
    total: 168,
    change: 15.2
  },
  topProducts: [
    { name: 'Cerveja Heineken 600ml', sales: 456, revenue: 3876.00 },
    { name: 'Hambúrguer Artesanal', sales: 234, revenue: 6061.60 },
    { name: 'Hot Dog Especial', sales: 189, revenue: 2835.00 },
    { name: 'Batata Frita Grande', sales: 167, revenue: 2087.50 },
    { name: 'Refrigerante Cola 350ml', sales: 298, revenue: 1341.00 }
  ],
  hourlyData: [
    { hour: '08:00', sales: 12, revenue: 245.80 },
    { hour: '09:00', sales: 18, revenue: 389.50 },
    { hour: '10:00', sales: 24, revenue: 567.30 },
    { hour: '11:00', sales: 31, revenue: 798.20 },
    { hour: '12:00', sales: 45, revenue: 1234.80 },
    { hour: '13:00', sales: 52, revenue: 1456.90 },
    { hour: '14:00', sales: 48, revenue: 1298.70 },
    { hour: '15:00', sales: 41, revenue: 1087.60 },
    { hour: '16:00', sales: 38, revenue: 976.40 },
    { hour: '17:00', sales: 35, revenue: 854.30 },
    { hour: '18:00', sales: 29, revenue: 687.90 },
    { hour: '19:00', sales: 22, revenue: 456.70 }
  ],
  dailyData: Array.from({ length: 30 }, (_, i) => {
    const date = new Date()
    date.setDate(date.getDate() - (29 - i))
    return {
      date: date.toISOString().split('T')[0],
      sales: Math.floor(Math.random() * 200) + 100,
      revenue: Math.floor(Math.random() * 10000) + 5000,
      customers: Math.floor(Math.random() * 100) + 50
    }
  })
}

const AnalyticsPage: React.FC = () => {
  const [analytics, setAnalytics] = useState<AnalyticsData>(mockAnalytics)
  const [timeFilter, setTimeFilter] = useState<'today' | 'week' | 'month'>('today')
  const [selectedMetric, setSelectedMetric] = useState<'sales' | 'revenue' | 'customers'>('revenue')

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL'
    }).format(value)
  }

  const formatPercentage = (value: number) => {
    const sign = value >= 0 ? '+' : ''
    return `${sign}${value.toFixed(1)}%`
  }

  const getChangeColor = (change: number) => {
    return change >= 0 ? 'text-green-500' : 'text-red-500'
  }

  const getChangeIcon = (change: number) => {
    return change >= 0 ? TrendingUpIcon : TrendingDownIcon
  }

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-white">Analytics Dashboard</h1>
          <p className="text-supreme-400 mt-1">
            Análise completa de performance e métricas
          </p>
        </div>
        
        <div className="flex items-center space-x-3">
          <select
            value={timeFilter}
            onChange={(e) => setTimeFilter(e.target.value as typeof timeFilter)}
            className="px-4 py-2 bg-supreme-800 border border-supreme-600 rounded-xl text-white focus:border-primary-500 focus:ring-2 focus:ring-primary-500/20"
          >
            <option value="today">Hoje</option>
            <option value="week">Esta Semana</option>
            <option value="month">Este Mês</option>
          </select>
          
          <button className="btn-primary">
            <DocumentChartBarIcon className="w-4 h-4 mr-2" />
            Exportar Relatório
          </button>
        </div>
      </div>

      {/* Main Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {/* Revenue Card */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-supreme-800/50 backdrop-blur-xl rounded-2xl p-6 border border-supreme-700/50 hover:border-primary-500/50 transition-all"
        >
          <div className="flex items-center justify-between">
            <div className="p-3 bg-primary-600/20 rounded-xl">
              <CurrencyDollarIcon className="w-6 h-6 text-primary-500" />
            </div>
            <div className="text-right">
              {React.createElement(getChangeIcon(analytics.revenue.change), {
                className: `w-4 h-4 ${getChangeColor(analytics.revenue.change)}`
              })}
            </div>
          </div>
          
          <div className="mt-4">
            <p className="text-supreme-400 text-sm">Receita - {timeFilter === 'today' ? 'Hoje' : timeFilter === 'week' ? 'Semana' : 'Mês'}</p>
            <p className="text-2xl font-bold text-white mt-1">
              {formatCurrency(analytics.revenue[timeFilter])}
            </p>
            <div className="flex items-center mt-2">
              <span className={`text-sm font-medium ${getChangeColor(analytics.revenue.change)}`}>
                {formatPercentage(analytics.revenue.change)}
              </span>
              <span className="text-supreme-500 text-sm ml-1">vs período anterior</span>
            </div>
          </div>
        </motion.div>

        {/* Sales Card */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="bg-supreme-800/50 backdrop-blur-xl rounded-2xl p-6 border border-supreme-700/50 hover:border-green-500/50 transition-all"
        >
          <div className="flex items-center justify-between">
            <div className="p-3 bg-green-600/20 rounded-xl">
              <ShoppingCartIcon className="w-6 h-6 text-green-500" />
            </div>
            <div className="text-right">
              {React.createElement(getChangeIcon(analytics.sales.change), {
                className: `w-4 h-4 ${getChangeColor(analytics.sales.change)}`
              })}
            </div>
          </div>
          
          <div className="mt-4">
            <p className="text-supreme-400 text-sm">Vendas - {timeFilter === 'today' ? 'Hoje' : timeFilter === 'week' ? 'Semana' : 'Mês'}</p>
            <p className="text-2xl font-bold text-white mt-1">
              {analytics.sales[timeFilter].toLocaleString('pt-BR')}
            </p>
            <div className="flex items-center mt-2">
              <span className={`text-sm font-medium ${getChangeColor(analytics.sales.change)}`}>
                {formatPercentage(analytics.sales.change)}
              </span>
              <span className="text-supreme-500 text-sm ml-1">vs período anterior</span>
            </div>
          </div>
        </motion.div>

        {/* Customers Card */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="bg-supreme-800/50 backdrop-blur-xl rounded-2xl p-6 border border-supreme-700/50 hover:border-purple-500/50 transition-all"
        >
          <div className="flex items-center justify-between">
            <div className="p-3 bg-purple-600/20 rounded-xl">
              <UsersIcon className="w-6 h-6 text-purple-500" />
            </div>
            <div className="text-right">
              {React.createElement(getChangeIcon(analytics.customers.change), {
                className: `w-4 h-4 ${getChangeColor(analytics.customers.change)}`
              })}
            </div>
          </div>
          
          <div className="mt-4">
            <p className="text-supreme-400 text-sm">Clientes Ativos</p>
            <p className="text-2xl font-bold text-white mt-1">
              {analytics.customers.active.toLocaleString('pt-BR')}
            </p>
            <div className="flex items-center mt-2">
              <span className={`text-sm font-medium ${getChangeColor(analytics.customers.change)}`}>
                {formatPercentage(analytics.customers.change)}
              </span>
              <span className="text-supreme-500 text-sm ml-1">novos: {analytics.customers.new}</span>
            </div>
          </div>
        </motion.div>

        {/* Events Card */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="bg-supreme-800/50 backdrop-blur-xl rounded-2xl p-6 border border-supreme-700/50 hover:border-orange-500/50 transition-all"
        >
          <div className="flex items-center justify-between">
            <div className="p-3 bg-orange-600/20 rounded-xl">
              <CalendarIcon className="w-6 h-6 text-orange-500" />
            </div>
            <div className="text-right">
              {React.createElement(getChangeIcon(analytics.events.change), {
                className: `w-4 h-4 ${getChangeColor(analytics.events.change)}`
              })}
            </div>
          </div>
          
          <div className="mt-4">
            <p className="text-supreme-400 text-sm">Eventos Ativos</p>
            <p className="text-2xl font-bold text-white mt-1">
              {analytics.events.active}
            </p>
            <div className="flex items-center mt-2">
              <span className={`text-sm font-medium ${getChangeColor(analytics.events.change)}`}>
                {formatPercentage(analytics.events.change)}
              </span>
              <span className="text-supreme-500 text-sm ml-1">total: {analytics.events.total}</span>
            </div>
          </div>
        </motion.div>
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        {/* Hourly Performance Chart */}
        <div className="lg:col-span-2 bg-supreme-800/50 backdrop-blur-xl rounded-2xl border border-supreme-700/50">
          <div className="p-6 border-b border-supreme-700/50">
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-bold text-white">Performance por Hora</h2>
              <div className="flex items-center space-x-2">
                <button
                  onClick={() => setSelectedMetric('sales')}
                  className={`px-3 py-1 rounded-lg text-sm transition-all ${
                    selectedMetric === 'sales'
                      ? 'bg-green-600 text-white'
                      : 'text-supreme-400 hover:text-white'
                  }`}
                >
                  Vendas
                </button>
                <button
                  onClick={() => setSelectedMetric('revenue')}
                  className={`px-3 py-1 rounded-lg text-sm transition-all ${
                    selectedMetric === 'revenue'
                      ? 'bg-primary-600 text-white'
                      : 'text-supreme-400 hover:text-white'
                  }`}
                >
                  Receita
                </button>
              </div>
            </div>
          </div>

          <div className="p-6">
            {/* Simple Bar Chart */}
            <div className="flex items-end justify-between h-64 mb-4">
              {analytics.hourlyData.map((data, index) => {
                const maxValue = Math.max(...analytics.hourlyData.map(d => selectedMetric === 'sales' ? d.sales : d.revenue))
                const height = selectedMetric === 'sales' 
                  ? (data.sales / maxValue) * 240
                  : (data.revenue / maxValue) * 240

                return (
                  <motion.div
                    key={data.hour}
                    initial={{ height: 0 }}
                    animate={{ height }}
                    transition={{ delay: index * 0.1 }}
                    className="flex flex-col items-center group cursor-pointer"
                  >
                    <div className="relative mb-2">
                      <div
                        className={`w-6 rounded-t transition-all ${
                          selectedMetric === 'sales'
                            ? 'bg-gradient-to-t from-green-600 to-green-400'
                            : 'bg-gradient-to-t from-primary-600 to-primary-400'
                        } hover:opacity-80`}
                        style={{ height: `${height}px` }}
                      />
                      
                      {/* Tooltip */}
                      <div className="absolute bottom-full left-1/2 transform -translate-x-1/2 mb-2 px-2 py-1 bg-supreme-900 text-white text-xs rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap">
                        {selectedMetric === 'sales' 
                          ? `${data.sales} vendas`
                          : formatCurrency(data.revenue)
                        }
                      </div>
                    </div>
                    <span className="text-supreme-400 text-xs">{data.hour}</span>
                  </motion.div>
                )
              })}
            </div>

            <div className="flex justify-center">
              <div className="text-supreme-400 text-sm">Horário do dia</div>
            </div>
          </div>
        </div>

        {/* Top Products */}
        <div className="bg-supreme-800/50 backdrop-blur-xl rounded-2xl border border-supreme-700/50">
          <div className="p-6 border-b border-supreme-700/50">
            <h2 className="text-xl font-bold text-white">Produtos Mais Vendidos</h2>
          </div>

          <div className="p-6">
            <div className="space-y-4">
              {analytics.topProducts.map((product, index) => (
                <motion.div
                  key={product.name}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: index * 0.1 }}
                  className="flex items-center justify-between p-3 bg-supreme-900/30 rounded-lg hover:bg-supreme-700/30 transition-all"
                >
                  <div className="flex items-center space-x-3">
                    <div className={`w-8 h-8 rounded-lg flex items-center justify-center text-white font-bold text-sm ${
                      index === 0 ? 'bg-yellow-600' :
                      index === 1 ? 'bg-gray-400' :
                      index === 2 ? 'bg-orange-600' : 'bg-supreme-600'
                    }`}>
                      {index + 1}
                    </div>
                    <div>
                      <p className="text-white font-medium text-sm line-clamp-1">{product.name}</p>
                      <p className="text-supreme-400 text-xs">{product.sales} vendas</p>
                    </div>
                  </div>
                  
                  <div className="text-right">
                    <p className="text-primary-400 font-bold text-sm">
                      {formatCurrency(product.revenue)}
                    </p>
                    <p className="text-supreme-500 text-xs">
                      {formatCurrency(product.revenue / product.sales)}/un
                    </p>
                  </div>
                </motion.div>
              ))}
            </div>

            <button className="w-full mt-4 py-2 text-primary-400 hover:text-primary-300 text-sm font-medium transition-colors flex items-center justify-center space-x-1">
              <span>Ver todos os produtos</span>
              <ArrowTopRightOnSquareIcon className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Daily Trend Chart */}
      <div className="bg-supreme-800/50 backdrop-blur-xl rounded-2xl border border-supreme-700/50">
        <div className="p-6 border-b border-supreme-700/50">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-bold text-white">Tendência dos Últimos 30 Dias</h2>
            <div className="flex items-center space-x-4">
              <div className="flex items-center space-x-2">
                <div className="w-3 h-3 bg-primary-500 rounded-full" />
                <span className="text-supreme-300 text-sm">Receita</span>
              </div>
              <div className="flex items-center space-x-2">
                <div className="w-3 h-3 bg-green-500 rounded-full" />
                <span className="text-supreme-300 text-sm">Vendas</span>
              </div>
            </div>
          </div>
        </div>

        <div className="p-6">
          {/* Simple Line Chart Simulation */}
          <div className="relative h-48 mb-4">
            <div className="absolute inset-0 flex items-end justify-between">
              {analytics.dailyData.slice(-14).map((data, index) => {
                const maxRevenue = Math.max(...analytics.dailyData.map(d => d.revenue))
                const maxSales = Math.max(...analytics.dailyData.map(d => d.sales))
                
                const revenueHeight = (data.revenue / maxRevenue) * 180
                const salesHeight = (data.sales / maxSales) * 180

                return (
                  <div key={data.date} className="flex flex-col items-center group cursor-pointer">
                    <div className="relative mb-2">
                      {/* Revenue Bar */}
                      <motion.div
                        initial={{ height: 0 }}
                        animate={{ height: revenueHeight }}
                        transition={{ delay: index * 0.05 }}
                        className="w-2 bg-gradient-to-t from-primary-600 to-primary-400 rounded-full mr-1"
                        style={{ height: `${revenueHeight}px` }}
                      />
                      
                      {/* Sales Bar */}
                      <motion.div
                        initial={{ height: 0 }}
                        animate={{ height: salesHeight }}
                        transition={{ delay: index * 0.05 + 0.1 }}
                        className="w-2 bg-gradient-to-t from-green-600 to-green-400 rounded-full absolute top-0 left-3"
                        style={{ height: `${salesHeight}px` }}
                      />

                      {/* Tooltip */}
                      <div className="absolute bottom-full left-1/2 transform -translate-x-1/2 mb-2 px-2 py-1 bg-supreme-900 text-white text-xs rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap">
                        <div>{formatCurrency(data.revenue)}</div>
                        <div>{data.sales} vendas</div>
                      </div>
                    </div>
                    <span className="text-supreme-400 text-xs transform -rotate-45 origin-left">
                      {new Date(data.date).getDate()}/{new Date(data.date).getMonth() + 1}
                    </span>
                  </div>
                )
              })}
            </div>
          </div>

          <div className="grid grid-cols-3 gap-4 mt-6">
            <div className="text-center">
              <p className="text-supreme-400 text-sm">Receita Média</p>
              <p className="text-white font-bold">
                {formatCurrency(analytics.dailyData.reduce((sum, d) => sum + d.revenue, 0) / analytics.dailyData.length)}
              </p>
            </div>
            <div className="text-center">
              <p className="text-supreme-400 text-sm">Vendas Médias</p>
              <p className="text-white font-bold">
                {Math.round(analytics.dailyData.reduce((sum, d) => sum + d.sales, 0) / analytics.dailyData.length)}
              </p>
            </div>
            <div className="text-center">
              <p className="text-supreme-400 text-sm">Ticket Médio</p>
              <p className="text-white font-bold">
                {formatCurrency(
                  analytics.dailyData.reduce((sum, d) => sum + d.revenue, 0) /
                  analytics.dailyData.reduce((sum, d) => sum + d.sales, 0)
                )}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Quick Actions */}
      <div className="bg-supreme-800/50 backdrop-blur-xl rounded-2xl border border-supreme-700/50 p-6">
        <h2 className="text-xl font-bold text-white mb-4">Ações Rápidas</h2>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <button className="p-4 bg-supreme-900/30 rounded-lg hover:bg-supreme-700/30 transition-all text-center group">
            <ChartBarIcon className="w-6 h-6 text-primary-500 mx-auto mb-2 group-hover:scale-110 transition-transform" />
            <p className="text-white font-medium text-sm">Relatório Detalhado</p>
            <p className="text-supreme-400 text-xs mt-1">Análise completa</p>
          </button>
          
          <button className="p-4 bg-supreme-900/30 rounded-lg hover:bg-supreme-700/30 transition-all text-center group">
            <CurrencyDollarIcon className="w-6 h-6 text-green-500 mx-auto mb-2 group-hover:scale-110 transition-transform" />
            <p className="text-white font-medium text-sm">Fluxo de Caixa</p>
            <p className="text-supreme-400 text-xs mt-1">Entradas e saídas</p>
          </button>
          
          <button className="p-4 bg-supreme-900/30 rounded-lg hover:bg-supreme-700/30 transition-all text-center group">
            <UsersIcon className="w-6 h-6 text-purple-500 mx-auto mb-2 group-hover:scale-110 transition-transform" />
            <p className="text-white font-medium text-sm">Análise de Clientes</p>
            <p className="text-supreme-400 text-xs mt-1">Comportamento</p>
          </button>
          
          <button className="p-4 bg-supreme-900/30 rounded-lg hover:bg-supreme-700/30 transition-all text-center group">
            <ClockIcon className="w-6 h-6 text-orange-500 mx-auto mb-2 group-hover:scale-110 transition-transform" />
            <p className="text-white font-medium text-sm">Histórico</p>
            <p className="text-supreme-400 text-xs mt-1">Dados anteriores</p>
          </button>
        </div>
      </div>
    </div>
  )
}

export default AnalyticsPage