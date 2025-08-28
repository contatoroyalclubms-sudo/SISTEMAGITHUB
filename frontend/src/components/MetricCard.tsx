import React from 'react'
import { motion } from 'framer-motion'
import { TrendingUp, TrendingDown, LucideIcon } from 'lucide-react'

interface MetricCardProps {
  title: string
  value: string | number
  change?: number
  icon: LucideIcon
  color?: 'primary' | 'secondary' | 'accent' | 'success' | 'warning' | 'danger'
  loading?: boolean
  subtitle?: string
  onClick?: () => void
}

const colorClasses = {
  primary: {
    bg: 'bg-primary-500/10',
    text: 'text-primary-500',
    gradient: 'from-primary-500/20 to-primary-600/20'
  },
  secondary: {
    bg: 'bg-secondary-500/10',
    text: 'text-secondary-500',
    gradient: 'from-secondary-500/20 to-secondary-600/20'
  },
  accent: {
    bg: 'bg-accent-500/10',
    text: 'text-accent-500',
    gradient: 'from-accent-500/20 to-accent-600/20'
  },
  success: {
    bg: 'bg-success-500/10',
    text: 'text-success-500',
    gradient: 'from-success-500/20 to-success-600/20'
  },
  warning: {
    bg: 'bg-warning-500/10',
    text: 'text-warning-500',
    gradient: 'from-warning-500/20 to-warning-600/20'
  },
  danger: {
    bg: 'bg-danger-500/10',
    text: 'text-danger-500',
    gradient: 'from-danger-500/20 to-danger-600/20'
  }
}

const MetricCard: React.FC<MetricCardProps> = ({
  title,
  value,
  change,
  icon: Icon,
  color = 'primary',
  loading = false,
  subtitle,
  onClick
}) => {
  const colorClass = colorClasses[color]
  
  const isPositive = change !== undefined ? change > 0 : null
  const isNeutral = change !== undefined ? change === 0 : null
  
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      whileHover={{ scale: 1.02 }}
      whileTap={onClick ? { scale: 0.98 } : undefined}
      className={`
        relative overflow-hidden rounded-2xl border border-supreme-800
        bg-gradient-to-br from-supreme-900 to-supreme-800
        p-6 transition-all duration-300
        hover:shadow-lg hover:shadow-${color}-500/10
        ${onClick ? 'cursor-pointer hover:border-supreme-700' : ''}
      `}
      onClick={onClick}
    >
      {/* Background Gradient */}
      <div 
        className={`absolute inset-0 bg-gradient-to-br ${colorClass.gradient} opacity-50`}
      />
      
      <div className="relative">
        {loading ? (
          <div className="animate-pulse">
            <div className="flex items-center justify-between mb-4">
              <div className={`p-3 rounded-xl ${colorClass.bg}`}>
                <div className="w-6 h-6 bg-supreme-700 rounded"></div>
              </div>
              <div className="w-16 h-8 bg-supreme-700 rounded"></div>
            </div>
            <div className="w-24 h-4 bg-supreme-700 rounded mb-2"></div>
            <div className="w-16 h-3 bg-supreme-700 rounded"></div>
          </div>
        ) : (
          <>
            {/* Icon and Value */}
            <div className="flex items-center justify-between mb-4">
              <div className={`p-3 rounded-xl ${colorClass.bg} backdrop-blur-sm`}>
                <Icon className={`w-6 h-6 ${colorClass.text}`} />
              </div>
              
              <div className="text-right">
                <motion.div
                  key={value}
                  initial={{ opacity: 0, y: -10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="text-2xl font-bold text-white"
                >
                  {value}
                </motion.div>
                {change !== undefined && (
                  <div className={`flex items-center text-sm font-medium ${
                    isPositive ? 'text-success-400' :
                    isNeutral ? 'text-supreme-400' :
                    'text-danger-400'
                  }`}>
                    {!isNeutral && (
                      <motion.div
                        initial={{ scale: 0 }}
                        animate={{ scale: 1 }}
                        transition={{ delay: 0.2 }}
                      >
                        {isPositive ? (
                          <TrendingUp className="w-4 h-4 mr-1" />
                        ) : (
                          <TrendingDown className="w-4 h-4 mr-1" />
                        )}
                      </motion.div>
                    )}
                    <span>
                      {isNeutral ? '0%' : `${isPositive ? '+' : ''}${change.toFixed(1)}%`}
                    </span>
                  </div>
                )}
              </div>
            </div>
            
            {/* Title and Subtitle */}
            <div>
              <h3 className="font-semibold text-white mb-1">
                {title}
              </h3>
              {subtitle && (
                <p className="text-xs text-supreme-400">
                  {subtitle}
                </p>
              )}
              {change !== undefined && (
                <p className="text-xs text-supreme-500 mt-1">
                  {isPositive ? 'Crescimento' : isNeutral ? 'Estável' : 'Declínio'} comparado ao período anterior
                </p>
              )}
            </div>
          </>
        )}
      </div>
      
      {/* Hover Effect */}
      {onClick && (
        <div className="absolute inset-0 bg-white/5 opacity-0 hover:opacity-100 transition-opacity duration-300" />
      )}
    </motion.div>
  )
}

export default MetricCard