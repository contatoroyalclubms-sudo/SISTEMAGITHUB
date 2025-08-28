import { useState, useCallback } from 'react'
import { useQuery, useMutation, useQueryClient } from 'react-query'
import { analyticsAPI } from '@services/api'

export interface AnalyticsData {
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
  charts: {
    revenue: Array<{
      date: string
      amount: number
      transactions: number
    }>
    salesDistribution: Array<{
      category: string
      value: number
      percentage: number
    }>
    userActivity: Array<{
      hour: number
      users: number
      sessions: number
    }>
  }
}

export interface ReportFilters {
  period: 'today' | 'week' | 'month' | 'quarter' | 'year' | 'custom'
  startDate?: string
  endDate?: string
  eventId?: string
  category?: string
  groupBy?: 'hour' | 'day' | 'week' | 'month'
}

export const useAnalytics = () => {
  const [filters, setFilters] = useState<ReportFilters>({ period: 'today' })
  const queryClient = useQueryClient()

  // Get dashboard data
  const {
    data: dashboardData,
    isLoading,
    error,
    refetch: refetchDashboard
  } = useQuery(
    ['analytics', 'dashboard', filters],
    () => analyticsAPI.dashboard(filters),
    {
      staleTime: 30000, // 30 seconds
      cacheTime: 300000, // 5 minutes
      refetchOnWindowFocus: true,
      refetchInterval: 60000, // Refresh every minute
    }
  )

  // Get sales analytics
  const {
    data: salesData,
    isLoading: salesLoading,
    refetch: refetchSales
  } = useQuery(
    ['analytics', 'sales', filters],
    () => analyticsAPI.sales(filters),
    {
      enabled: false, // Only fetch when explicitly called
      staleTime: 60000,
      cacheTime: 300000
    }
  )

  // Get events analytics
  const {
    data: eventsData,
    isLoading: eventsLoading,
    refetch: refetchEvents
  } = useQuery(
    ['analytics', 'events', filters],
    () => analyticsAPI.events(filters),
    {
      enabled: false,
      staleTime: 60000,
      cacheTime: 300000
    }
  )

  // Export data mutation
  const exportMutation = useMutation(
    ({ type, params }: { type: string; params: any }) =>
      analyticsAPI.export(type, params),
    {
      onSuccess: (data, variables) => {
        // Create download link
        const blob = new Blob([data], { 
          type: variables.type === 'pdf' ? 'application/pdf' : 'text/csv' 
        })
        const url = window.URL.createObjectURL(blob)
        const a = document.createElement('a')
        a.style.display = 'none'
        a.href = url
        a.download = `meep-analytics-${variables.type}-${new Date().toISOString().split('T')[0]}.${variables.type}`
        document.body.appendChild(a)
        a.click()
        window.URL.revokeObjectURL(url)
        document.body.removeChild(a)
      },
      onError: (error) => {
        console.error('Export failed:', error)
      }
    }
  )

  // Helper functions
  const getDashboardData = useCallback(async (period: string) => {
    const newFilters = { ...filters, period: period as ReportFilters['period'] }
    setFilters(newFilters)
    
    // Invalidate and refetch with new filters
    queryClient.invalidateQueries(['analytics', 'dashboard'])
    
    const result = await queryClient.fetchQuery(
      ['analytics', 'dashboard', newFilters],
      () => analyticsAPI.dashboard(newFilters)
    )
    
    return result
  }, [filters, queryClient])

  const getSalesAnalytics = useCallback(async (customFilters?: Partial<ReportFilters>) => {
    const queryFilters = { ...filters, ...customFilters }
    return queryClient.fetchQuery(
      ['analytics', 'sales', queryFilters],
      () => analyticsAPI.sales(queryFilters)
    )
  }, [filters, queryClient])

  const getEventsAnalytics = useCallback(async (customFilters?: Partial<ReportFilters>) => {
    const queryFilters = { ...filters, ...customFilters }
    return queryClient.fetchQuery(
      ['analytics', 'events', queryFilters],
      () => analyticsAPI.events(queryFilters)
    )
  }, [filters, queryClient])

  const exportToPDF = useCallback((reportType: string = 'dashboard') => {
    exportMutation.mutate({
      type: 'pdf',
      params: { ...filters, reportType }
    })
  }, [filters, exportMutation])

  const exportToCSV = useCallback((reportType: string = 'dashboard') => {
    exportMutation.mutate({
      type: 'csv',
      params: { ...filters, reportType }
    })
  }, [filters, exportMutation])

  const exportToExcel = useCallback((reportType: string = 'dashboard') => {
    exportMutation.mutate({
      type: 'xlsx',
      params: { ...filters, reportType }
    })
  }, [filters, exportMutation])

  // Real-time data refresh
  const refreshAllData = useCallback(() => {
    queryClient.invalidateQueries(['analytics'])
    refetchDashboard()
  }, [queryClient, refetchDashboard])

  // Update filters
  const updateFilters = useCallback((newFilters: Partial<ReportFilters>) => {
    setFilters(prev => ({ ...prev, ...newFilters }))
  }, [])

  // Calculate metrics
  const calculateGrowthRate = useCallback((current: number, previous: number): number => {
    if (previous === 0) return current > 0 ? 100 : 0
    return ((current - previous) / previous) * 100
  }, [])

  const formatCurrency = useCallback((amount: number): string => {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL'
    }).format(amount)
  }, [])

  const formatPercentage = useCallback((value: number): string => {
    return new Intl.NumberFormat('pt-BR', {
      style: 'percent',
      minimumFractionDigits: 1,
      maximumFractionDigits: 2
    }).format(value / 100)
  }, [])

  // Get period display name
  const getPeriodDisplayName = useCallback((period: ReportFilters['period']): string => {
    const names = {
      today: 'Hoje',
      week: 'Últimos 7 dias',
      month: 'Últimos 30 dias',
      quarter: 'Últimos 3 meses',
      year: 'Último ano',
      custom: 'Período customizado'
    }
    return names[period] || period
  }, [])

  // Generate insights from data
  const generateInsights = useCallback((data: AnalyticsData) => {
    const insights = []

    // Revenue insights
    if (data.trends.revenue > 0) {
      insights.push({
        type: 'positive',
        title: 'Crescimento na Receita',
        description: `A receita cresceu ${data.trends.revenue.toFixed(1)}% em relação ao período anterior`,
        priority: 'high'
      })
    } else if (data.trends.revenue < -10) {
      insights.push({
        type: 'negative',
        title: 'Queda na Receita',
        description: `A receita caiu ${Math.abs(data.trends.revenue).toFixed(1)}% em relação ao período anterior`,
        priority: 'high'
      })
    }

    // Conversion rate insights
    if (data.metrics.conversionRate > 5) {
      insights.push({
        type: 'positive',
        title: 'Boa Taxa de Conversão',
        description: `Taxa de conversão de ${data.metrics.conversionRate.toFixed(1)}% está acima da média`,
        priority: 'medium'
      })
    }

    // Sales insights
    if (data.trends.sales > 20) {
      insights.push({
        type: 'positive',
        title: 'Aumento Significativo nas Vendas',
        description: `As vendas aumentaram ${data.trends.sales.toFixed(1)}% - analise os fatores de sucesso`,
        priority: 'high'
      })
    }

    return insights
  }, [])

  return {
    // Data
    dashboardData,
    salesData,
    eventsData,
    filters,

    // Loading states
    isLoading,
    salesLoading,
    eventsLoading,
    isExporting: exportMutation.isLoading,

    // Error states
    error,
    exportError: exportMutation.error,

    // Functions
    getDashboardData,
    getSalesAnalytics,
    getEventsAnalytics,
    exportToPDF,
    exportToCSV,
    exportToExcel,
    refreshAllData,
    updateFilters,

    // Utilities
    calculateGrowthRate,
    formatCurrency,
    formatPercentage,
    getPeriodDisplayName,
    generateInsights,

    // Refetch functions
    refetchDashboard,
    refetchSales,
    refetchEvents
  }
}

// Hook for real-time analytics
export const useRealtimeAnalytics = () => {
  const [realtimeMetrics, setRealtimeMetrics] = useState({
    salesPerMinute: 0,
    usersOnline: 0,
    revenueToday: 0,
    transactionsToday: 0
  })

  // This would connect to WebSocket for real-time updates
  // Implementation would depend on your WebSocket setup
  
  return {
    realtimeMetrics,
    updateMetrics: setRealtimeMetrics
  }
}

// Hook for comparing periods
export const useAnalyticsComparison = () => {
  const [comparisonPeriods, setComparisonPeriods] = useState<{
    current: ReportFilters
    previous: ReportFilters
  }>({
    current: { period: 'month' },
    previous: { period: 'month' } // This would be calculated based on current period
  })

  const { data: currentData, isLoading: currentLoading } = useQuery(
    ['analytics', 'comparison', 'current', comparisonPeriods.current],
    () => analyticsAPI.dashboard(comparisonPeriods.current)
  )

  const { data: previousData, isLoading: previousLoading } = useQuery(
    ['analytics', 'comparison', 'previous', comparisonPeriods.previous],
    () => analyticsAPI.dashboard(comparisonPeriods.previous)
  )

  const calculateComparison = useCallback(() => {
    if (!currentData || !previousData) return null

    return {
      revenue: {
        current: currentData.metrics.totalRevenue,
        previous: previousData.metrics.totalRevenue,
        change: ((currentData.metrics.totalRevenue - previousData.metrics.totalRevenue) / previousData.metrics.totalRevenue) * 100
      },
      sales: {
        current: currentData.metrics.totalSales,
        previous: previousData.metrics.totalSales,
        change: ((currentData.metrics.totalSales - previousData.metrics.totalSales) / previousData.metrics.totalSales) * 100
      },
      // Add more metrics as needed
    }
  }, [currentData, previousData])

  return {
    currentData,
    previousData,
    comparison: calculateComparison(),
    isLoading: currentLoading || previousLoading,
    setComparisonPeriods
  }
}