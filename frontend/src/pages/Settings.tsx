import React, { useState } from 'react'
import { motion } from 'framer-motion'
import { 
  Cog6ToothIcon, 
  UserIcon, 
  ShieldCheckIcon, 
  BellIcon,
  PrinterIcon,
  CreditCardIcon,
  WifiIcon,
  DatabaseIcon
} from '@heroicons/react/24/outline'

interface SettingsSection {
  id: string
  title: string
  icon: React.ReactNode
  description: string
}

const settingsSections: SettingsSection[] = [
  {
    id: 'general',
    title: 'Configurações Gerais',
    icon: <Cog6ToothIcon className="w-6 h-6" />,
    description: 'Configurações básicas do sistema'
  },
  {
    id: 'users',
    title: 'Usuários e Permissões',
    icon: <UserIcon className="w-6 h-6" />,
    description: 'Gerenciar usuários e níveis de acesso'
  },
  {
    id: 'security',
    title: 'Segurança',
    icon: <ShieldCheckIcon className="w-6 h-6" />,
    description: 'Configurações de segurança e autenticação'
  },
  {
    id: 'notifications',
    title: 'Notificações',
    icon: <BellIcon className="w-6 h-6" />,
    description: 'Configurar alertas e notificações'
  },
  {
    id: 'printing',
    title: 'Impressão Fiscal',
    icon: <PrinterIcon className="w-6 h-6" />,
    description: 'Configurar impressoras e emissão fiscal'
  },
  {
    id: 'payment',
    title: 'Métodos de Pagamento',
    icon: <CreditCardIcon className="w-6 h-6" />,
    description: 'Configurar cashless e formas de pagamento'
  },
  {
    id: 'network',
    title: 'Conectividade',
    icon: <WifiIcon className="w-6 h-6" />,
    description: 'MQTT, APIs e integrações'
  },
  {
    id: 'database',
    title: 'Banco de Dados',
    icon: <DatabaseIcon className="w-6 h-6" />,
    description: 'Backup e configurações de dados'
  }
]

const Settings: React.FC = () => {
  const [activeSection, setActiveSection] = useState('general')

  const renderGeneralSettings = () => (
    <div className="space-y-6">
      <div className="bg-supreme-800/50 backdrop-blur-xl rounded-2xl p-6 border border-supreme-700/50">
        <h3 className="text-lg font-semibold text-white mb-4">Informações da Empresa</h3>
        <div className="grid md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-supreme-300 mb-2">
              Nome da Empresa
            </label>
            <input
              type="text"
              className="w-full px-4 py-2 bg-supreme-900/50 border border-supreme-600 rounded-lg text-white placeholder-supreme-400 focus:border-primary-500 focus:ring-1 focus:ring-primary-500"
              defaultValue="MEEP Eventos LTDA"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-supreme-300 mb-2">
              CNPJ
            </label>
            <input
              type="text"
              className="w-full px-4 py-2 bg-supreme-900/50 border border-supreme-600 rounded-lg text-white placeholder-supreme-400 focus:border-primary-500 focus:ring-1 focus:ring-primary-500"
              defaultValue="12.345.678/0001-90"
            />
          </div>
        </div>
      </div>

      <div className="bg-supreme-800/50 backdrop-blur-xl rounded-2xl p-6 border border-supreme-700/50">
        <h3 className="text-lg font-semibold text-white mb-4">Preferências do Sistema</h3>
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="font-medium text-white">Modo Escuro</p>
              <p className="text-sm text-supreme-400">Interface com tema escuro</p>
            </div>
            <button className="relative inline-flex h-6 w-11 items-center rounded-full bg-primary-600 transition-colors">
              <span className="sr-only">Enable dark mode</span>
              <span className="inline-block h-4 w-4 transform rounded-full bg-white transition-transform translate-x-6" />
            </button>
          </div>
          <div className="flex items-center justify-between">
            <div>
              <p className="font-medium text-white">Sons do Sistema</p>
              <p className="text-sm text-supreme-400">Alertas sonoros para notificações</p>
            </div>
            <button className="relative inline-flex h-6 w-11 items-center rounded-full bg-primary-600 transition-colors">
              <span className="sr-only">Enable sounds</span>
              <span className="inline-block h-4 w-4 transform rounded-full bg-white transition-transform translate-x-6" />
            </button>
          </div>
        </div>
      </div>
    </div>
  )

  const renderPrintingSettings = () => (
    <div className="space-y-6">
      <div className="bg-supreme-800/50 backdrop-blur-xl rounded-2xl p-6 border border-supreme-700/50">
        <h3 className="text-lg font-semibold text-white mb-4">Impressoras Fiscais</h3>
        <div className="space-y-4">
          <div className="flex items-center justify-between p-4 bg-supreme-900/30 rounded-lg">
            <div className="flex items-center space-x-3">
              <div className="w-3 h-3 bg-green-500 rounded-full"></div>
              <div>
                <p className="font-medium text-white">Bematech MP-4200 TH</p>
                <p className="text-sm text-supreme-400">COM3 - 115200 baud</p>
              </div>
            </div>
            <button className="btn-outline text-xs">Configurar</button>
          </div>
          <div className="flex items-center justify-between p-4 bg-supreme-900/30 rounded-lg">
            <div className="flex items-center space-x-3">
              <div className="w-3 h-3 bg-red-500 rounded-full"></div>
              <div>
                <p className="font-medium text-white">Elgin i9</p>
                <p className="text-sm text-supreme-400">USB - Desconectada</p>
              </div>
            </div>
            <button className="btn-outline text-xs">Configurar</button>
          </div>
        </div>
      </div>
    </div>
  )

  const renderPaymentSettings = () => (
    <div className="space-y-6">
      <div className="bg-supreme-800/50 backdrop-blur-xl rounded-2xl p-6 border border-supreme-700/50">
        <h3 className="text-lg font-semibold text-white mb-4">Sistema Cashless</h3>
        <div className="grid md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-supreme-300 mb-2">
              Taxa de Conveniência (%)
            </label>
            <input
              type="number"
              step="0.01"
              className="w-full px-4 py-2 bg-supreme-900/50 border border-supreme-600 rounded-lg text-white placeholder-supreme-400 focus:border-primary-500 focus:ring-1 focus:ring-primary-500"
              defaultValue="3.5"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-supreme-300 mb-2">
              Limite de Crédito (R$)
            </label>
            <input
              type="number"
              step="0.01"
              className="w-full px-4 py-2 bg-supreme-900/50 border border-supreme-600 rounded-lg text-white placeholder-supreme-400 focus:border-primary-500 focus:ring-1 focus:ring-primary-500"
              defaultValue="500.00"
            />
          </div>
        </div>
      </div>
    </div>
  )

  const renderSectionContent = () => {
    switch (activeSection) {
      case 'general':
        return renderGeneralSettings()
      case 'printing':
        return renderPrintingSettings()
      case 'payment':
        return renderPaymentSettings()
      default:
        return (
          <div className="bg-supreme-800/50 backdrop-blur-xl rounded-2xl p-6 border border-supreme-700/50 text-center">
            <p className="text-supreme-400">Esta seção ainda está em desenvolvimento.</p>
          </div>
        )
    }
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -20 }}
      className="p-6 space-y-6"
    >
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-white">Configurações</h1>
          <p className="text-supreme-400 mt-1">
            Gerencie as configurações do sistema MEEP
          </p>
        </div>
      </div>

      <div className="grid lg:grid-cols-4 gap-6">
        {/* Sidebar */}
        <div className="lg:col-span-1">
          <nav className="space-y-2">
            {settingsSections.map((section) => (
              <button
                key={section.id}
                onClick={() => setActiveSection(section.id)}
                className={`w-full text-left px-4 py-3 rounded-lg transition-all duration-200 ${
                  activeSection === section.id
                    ? 'bg-primary-600 text-white'
                    : 'text-supreme-300 hover:bg-supreme-800/50 hover:text-white'
                }`}
              >
                <div className="flex items-center space-x-3">
                  {section.icon}
                  <div>
                    <p className="font-medium text-sm">{section.title}</p>
                    <p className="text-xs opacity-75 mt-0.5">{section.description}</p>
                  </div>
                </div>
              </button>
            ))}
          </nav>
        </div>

        {/* Content */}
        <div className="lg:col-span-3">
          {renderSectionContent()}
          
          {/* Save Button */}
          <div className="flex justify-end pt-6">
            <button className="btn-primary">
              Salvar Configurações
            </button>
          </div>
        </div>
      </div>
    </motion.div>
  )
}

export default Settings