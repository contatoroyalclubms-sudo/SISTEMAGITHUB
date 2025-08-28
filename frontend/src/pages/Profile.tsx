import React, { useState } from 'react'
import { motion } from 'framer-motion'
import { 
  UserCircleIcon,
  PencilIcon,
  ShieldCheckIcon,
  ClockIcon,
  KeyIcon,
  DevicePhoneMobileIcon,
  EnvelopeIcon,
  CheckCircleIcon
} from '@heroicons/react/24/outline'

const Profile: React.FC = () => {
  const [isEditing, setIsEditing] = useState(false)
  const [showChangePassword, setShowChangePassword] = useState(false)

  const user = {
    name: 'Administrador MEEP',
    email: 'admin@meep.com.br',
    role: 'Administrador',
    phone: '+55 (11) 99999-9999',
    avatar: null,
    lastLogin: '2024-08-27 15:30',
    createdAt: '2024-01-15',
    permissions: [
      'Gerenciar Eventos',
      'Configurar Sistema',
      'Visualizar Relatórios',
      'Gerenciar Usuários',
      'Administrar Caixa',
      'Sistema Cashless'
    ]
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
          <h1 className="text-3xl font-bold text-white">Meu Perfil</h1>
          <p className="text-supreme-400 mt-1">
            Gerencie suas informações pessoais e configurações de conta
          </p>
        </div>
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        {/* Profile Overview */}
        <div className="lg:col-span-2 space-y-6">
          {/* Basic Info */}
          <div className="bg-supreme-800/50 backdrop-blur-xl rounded-2xl p-6 border border-supreme-700/50">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-bold text-white">Informações Pessoais</h2>
              <button
                onClick={() => setIsEditing(!isEditing)}
                className="btn-outline"
              >
                <PencilIcon className="w-4 h-4 mr-2" />
                {isEditing ? 'Cancelar' : 'Editar'}
              </button>
            </div>

            <div className="flex items-start space-x-6 mb-6">
              <div className="relative">
                {user.avatar ? (
                  <img
                    src={user.avatar}
                    alt="Avatar"
                    className="w-20 h-20 rounded-full object-cover"
                  />
                ) : (
                  <div className="w-20 h-20 bg-primary-600 rounded-full flex items-center justify-center">
                    <UserCircleIcon className="w-12 h-12 text-white" />
                  </div>
                )}
                {isEditing && (
                  <button className="absolute -bottom-1 -right-1 w-6 h-6 bg-primary-600 rounded-full flex items-center justify-center text-white hover:bg-primary-700 transition-colors">
                    <PencilIcon className="w-3 h-3" />
                  </button>
                )}
              </div>
              <div className="flex-1">
                <div className="grid md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-supreme-300 mb-2">
                      Nome Completo
                    </label>
                    <input
                      type="text"
                      disabled={!isEditing}
                      defaultValue={user.name}
                      className="w-full px-4 py-2 bg-supreme-900/50 border border-supreme-600 rounded-lg text-white placeholder-supreme-400 focus:border-primary-500 focus:ring-1 focus:ring-primary-500 disabled:opacity-60 disabled:cursor-not-allowed"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-supreme-300 mb-2">
                      Cargo
                    </label>
                    <input
                      type="text"
                      disabled={!isEditing}
                      defaultValue={user.role}
                      className="w-full px-4 py-2 bg-supreme-900/50 border border-supreme-600 rounded-lg text-white placeholder-supreme-400 focus:border-primary-500 focus:ring-1 focus:ring-primary-500 disabled:opacity-60 disabled:cursor-not-allowed"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-supreme-300 mb-2">
                      Email
                    </label>
                    <input
                      type="email"
                      disabled={!isEditing}
                      defaultValue={user.email}
                      className="w-full px-4 py-2 bg-supreme-900/50 border border-supreme-600 rounded-lg text-white placeholder-supreme-400 focus:border-primary-500 focus:ring-1 focus:ring-primary-500 disabled:opacity-60 disabled:cursor-not-allowed"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-supreme-300 mb-2">
                      Telefone
                    </label>
                    <input
                      type="tel"
                      disabled={!isEditing}
                      defaultValue={user.phone}
                      className="w-full px-4 py-2 bg-supreme-900/50 border border-supreme-600 rounded-lg text-white placeholder-supreme-400 focus:border-primary-500 focus:ring-1 focus:ring-primary-500 disabled:opacity-60 disabled:cursor-not-allowed"
                    />
                  </div>
                </div>
              </div>
            </div>

            {isEditing && (
              <div className="flex justify-end space-x-3">
                <button 
                  onClick={() => setIsEditing(false)}
                  className="btn-outline"
                >
                  Cancelar
                </button>
                <button className="btn-primary">
                  Salvar Alterações
                </button>
              </div>
            )}
          </div>

          {/* Security */}
          <div className="bg-supreme-800/50 backdrop-blur-xl rounded-2xl p-6 border border-supreme-700/50">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-bold text-white">Segurança</h2>
            </div>

            <div className="space-y-4">
              <div className="flex items-center justify-between p-4 bg-supreme-900/30 rounded-lg">
                <div className="flex items-center space-x-3">
                  <KeyIcon className="w-5 h-5 text-primary-500" />
                  <div>
                    <p className="font-medium text-white">Senha</p>
                    <p className="text-sm text-supreme-400">Última alteração há 30 dias</p>
                  </div>
                </div>
                <button
                  onClick={() => setShowChangePassword(!showChangePassword)}
                  className="btn-outline text-sm"
                >
                  Alterar Senha
                </button>
              </div>

              {showChangePassword && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  className="bg-supreme-900/50 rounded-lg p-4 space-y-4"
                >
                  <div>
                    <label className="block text-sm font-medium text-supreme-300 mb-2">
                      Senha Atual
                    </label>
                    <input
                      type="password"
                      className="w-full px-4 py-2 bg-supreme-900/50 border border-supreme-600 rounded-lg text-white placeholder-supreme-400 focus:border-primary-500 focus:ring-1 focus:ring-primary-500"
                    />
                  </div>
                  <div className="grid md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-supreme-300 mb-2">
                        Nova Senha
                      </label>
                      <input
                        type="password"
                        className="w-full px-4 py-2 bg-supreme-900/50 border border-supreme-600 rounded-lg text-white placeholder-supreme-400 focus:border-primary-500 focus:ring-1 focus:ring-primary-500"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-supreme-300 mb-2">
                        Confirmar Nova Senha
                      </label>
                      <input
                        type="password"
                        className="w-full px-4 py-2 bg-supreme-900/50 border border-supreme-600 rounded-lg text-white placeholder-supreme-400 focus:border-primary-500 focus:ring-1 focus:ring-primary-500"
                      />
                    </div>
                  </div>
                  <div className="flex justify-end space-x-3">
                    <button
                      onClick={() => setShowChangePassword(false)}
                      className="btn-outline text-sm"
                    >
                      Cancelar
                    </button>
                    <button className="btn-primary text-sm">
                      Alterar Senha
                    </button>
                  </div>
                </motion.div>
              )}

              <div className="flex items-center justify-between p-4 bg-supreme-900/30 rounded-lg">
                <div className="flex items-center space-x-3">
                  <DevicePhoneMobileIcon className="w-5 h-5 text-green-500" />
                  <div>
                    <p className="font-medium text-white">Autenticação em Dois Fatores</p>
                    <p className="text-sm text-supreme-400">Ativo via SMS</p>
                  </div>
                </div>
                <div className="flex items-center space-x-2">
                  <CheckCircleIcon className="w-5 h-5 text-green-500" />
                  <span className="text-sm text-green-500">Ativo</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Sidebar Info */}
        <div className="lg:col-span-1 space-y-6">
          {/* Account Info */}
          <div className="bg-supreme-800/50 backdrop-blur-xl rounded-2xl p-6 border border-supreme-700/50">
            <h3 className="text-lg font-semibold text-white mb-4">Informações da Conta</h3>
            <div className="space-y-4">
              <div className="flex items-center space-x-3">
                <ClockIcon className="w-5 h-5 text-supreme-400" />
                <div>
                  <p className="text-sm text-supreme-300">Último Login</p>
                  <p className="text-xs text-supreme-500">{user.lastLogin}</p>
                </div>
              </div>
              <div className="flex items-center space-x-3">
                <UserCircleIcon className="w-5 h-5 text-supreme-400" />
                <div>
                  <p className="text-sm text-supreme-300">Membro desde</p>
                  <p className="text-xs text-supreme-500">{user.createdAt}</p>
                </div>
              </div>
              <div className="flex items-center space-x-3">
                <ShieldCheckIcon className="w-5 h-5 text-primary-500" />
                <div>
                  <p className="text-sm text-supreme-300">Nível de Acesso</p>
                  <p className="text-xs font-medium text-primary-400">{user.role}</p>
                </div>
              </div>
            </div>
          </div>

          {/* Permissions */}
          <div className="bg-supreme-800/50 backdrop-blur-xl rounded-2xl p-6 border border-supreme-700/50">
            <h3 className="text-lg font-semibold text-white mb-4">Permissões</h3>
            <div className="space-y-2">
              {user.permissions.map((permission, index) => (
                <div key={index} className="flex items-center space-x-2">
                  <CheckCircleIcon className="w-4 h-4 text-green-500" />
                  <span className="text-sm text-supreme-300">{permission}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </motion.div>
  )
}

export default Profile