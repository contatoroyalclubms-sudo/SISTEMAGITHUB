import React, { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import {
  CreditCardIcon,
  UserIcon,
  PlusIcon,
  MinusIcon,
  MagnifyingGlassIcon,
  QrCodeIcon,
  WifiIcon,
  ExclamationTriangleIcon,
  CheckCircleIcon,
  CurrencyDollarIcon,
  ArrowUpIcon,
  ArrowDownIcon,
  ClockIcon
} from '@heroicons/react/24/outline'

interface CashlessCard {
  id: string
  rfidCode: string
  customerName: string
  customerEmail: string
  balance: number
  status: 'active' | 'blocked' | 'pending'
  createdAt: string
  lastTransaction?: string
  totalSpent: number
  totalRecharged: number
}

interface Transaction {
  id: string
  cardId: string
  type: 'recharge' | 'purchase' | 'refund'
  amount: number
  description: string
  timestamp: string
  location: string
  operator: string
}

const mockCards: CashlessCard[] = [
  {
    id: '1',
    rfidCode: 'RF001234567890',
    customerName: 'João Silva Santos',
    customerEmail: 'joao.silva@email.com',
    balance: 45.80,
    status: 'active',
    createdAt: '2024-08-15T10:30:00Z',
    lastTransaction: '2024-08-27T14:22:00Z',
    totalSpent: 234.20,
    totalRecharged: 280.00
  },
  {
    id: '2',
    rfidCode: 'RF001234567891',
    customerName: 'Maria Oliveira',
    customerEmail: 'maria.oliveira@email.com',
    balance: 12.50,
    status: 'active',
    createdAt: '2024-08-16T11:15:00Z',
    lastTransaction: '2024-08-27T13:45:00Z',
    totalSpent: 87.50,
    totalRecharged: 100.00
  },
  {
    id: '3',
    rfidCode: 'RF001234567892',
    customerName: 'Carlos Mendes',
    customerEmail: 'carlos.mendes@email.com',
    balance: 0.00,
    status: 'blocked',
    createdAt: '2024-08-14T09:20:00Z',
    lastTransaction: '2024-08-26T16:10:00Z',
    totalSpent: 156.30,
    totalRecharged: 156.30
  }
]

const mockTransactions: Transaction[] = [
  {
    id: '1',
    cardId: '1',
    type: 'purchase',
    amount: -8.50,
    description: 'Cerveja Heineken 600ml',
    timestamp: '2024-08-27T14:22:00Z',
    location: 'Bar Principal',
    operator: 'Operador 01'
  },
  {
    id: '2',
    cardId: '1',
    type: 'recharge',
    amount: 50.00,
    description: 'Recarga via PIX',
    timestamp: '2024-08-27T12:15:00Z',
    location: 'Totem Autoatendimento',
    operator: 'Sistema'
  },
  {
    id: '3',
    cardId: '2',
    type: 'purchase',
    amount: -15.00,
    description: 'Hot Dog Especial',
    timestamp: '2024-08-27T13:45:00Z',
    location: 'Lanchonete Central',
    operator: 'Operador 02'
  }
]

const CashlessPage: React.FC = () => {
  const [cards, setCards] = useState<CashlessCard[]>(mockCards)
  const [selectedCard, setSelectedCard] = useState<CashlessCard | null>(null)
  const [searchTerm, setSearchTerm] = useState('')
  const [showRecharge, setShowRecharge] = useState(false)
  const [rechargeAmount, setRechargeAmount] = useState('')
  const [rfidScanning, setRfidScanning] = useState(false)
  const [newCardData, setNewCardData] = useState({
    name: '',
    email: '',
    phone: ''
  })
  const [showNewCard, setShowNewCard] = useState(false)
  const [showTransactions, setShowTransactions] = useState(false)

  const filteredCards = cards.filter(card =>
    card.customerName.toLowerCase().includes(searchTerm.toLowerCase()) ||
    card.customerEmail.toLowerCase().includes(searchTerm.toLowerCase()) ||
    card.rfidCode.toLowerCase().includes(searchTerm.toLowerCase())
  )

  const activeCards = cards.filter(card => card.status === 'active').length
  const totalBalance = cards.reduce((sum, card) => sum + card.balance, 0)
  const totalTransactions = mockTransactions.length

  const handleRfidScan = () => {
    setRfidScanning(true)
    
    // Simular leitura RFID
    setTimeout(() => {
      const newRfidCode = `RF${Date.now()}`
      
      // Se estiver criando um novo cartão
      if (showNewCard) {
        setNewCardData(prev => ({ ...prev, rfidCode: newRfidCode }))
      }
      
      setRfidScanning(false)
      alert(`📡 RFID detectado: ${newRfidCode}`)
    }, 2000)
  }

  const handleRecharge = () => {
    if (!selectedCard || !rechargeAmount) return

    const amount = parseFloat(rechargeAmount)
    if (amount <= 0) return

    // Atualizar saldo do cartão
    setCards(currentCards =>
      currentCards.map(card =>
        card.id === selectedCard.id
          ? {
              ...card,
              balance: card.balance + amount,
              totalRecharged: card.totalRecharged + amount,
              lastTransaction: new Date().toISOString()
            }
          : card
      )
    )

    // Adicionar transação
    const newTransaction: Transaction = {
      id: Date.now().toString(),
      cardId: selectedCard.id,
      type: 'recharge',
      amount: amount,
      description: `Recarga manual`,
      timestamp: new Date().toISOString(),
      location: 'Terminal MEEP',
      operator: 'Administrador MEEP'
    }

    setShowRecharge(false)
    setRechargeAmount('')
    setSelectedCard(null)
    
    alert(`✅ Recarga realizada com sucesso!\nValor: R$ ${amount.toFixed(2)}\nNovo saldo: R$ ${(selectedCard.balance + amount).toFixed(2)}`)
  }

  const handleCreateNewCard = () => {
    if (!newCardData.name || !newCardData.email) return

    const newCard: CashlessCard = {
      id: Date.now().toString(),
      rfidCode: `RF${Date.now()}`,
      customerName: newCardData.name,
      customerEmail: newCardData.email,
      balance: 0.00,
      status: 'active',
      createdAt: new Date().toISOString(),
      totalSpent: 0,
      totalRecharged: 0
    }

    setCards(currentCards => [...currentCards, newCard])
    setNewCardData({ name: '', email: '', phone: '' })
    setShowNewCard(false)
    
    alert(`✅ Novo cartão criado com sucesso!\nRFID: ${newCard.rfidCode}\nCliente: ${newCard.customerName}`)
  }

  const toggleCardStatus = (cardId: string) => {
    setCards(currentCards =>
      currentCards.map(card =>
        card.id === cardId
          ? {
              ...card,
              status: card.status === 'active' ? 'blocked' : 'active'
            }
          : card
      )
    )
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active': return 'text-green-500'
      case 'blocked': return 'text-red-500'
      case 'pending': return 'text-yellow-500'
      default: return 'text-supreme-400'
    }
  }

  const getStatusText = (status: string) => {
    switch (status) {
      case 'active': return 'Ativo'
      case 'blocked': return 'Bloqueado'
      case 'pending': return 'Pendente'
      default: return 'Desconhecido'
    }
  }

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-white">Sistema Cashless</h1>
          <p className="text-supreme-400 mt-1">
            Gerenciamento de cartões RFID e transações
          </p>
        </div>
        
        <div className="flex items-center space-x-3">
          <button
            onClick={() => setShowTransactions(true)}
            className="btn-outline"
          >
            <ClockIcon className="w-4 h-4 mr-2" />
            Transações
          </button>
          <button
            onClick={() => setShowNewCard(true)}
            className="btn-primary"
          >
            <PlusIcon className="w-4 h-4 mr-2" />
            Novo Cartão
          </button>
          <button
            onClick={handleRfidScan}
            disabled={rfidScanning}
            className="btn-outline"
          >
            {rfidScanning ? (
              <div className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin mr-2" />
            ) : (
              <WifiIcon className="w-4 h-4 mr-2" />
            )}
            {rfidScanning ? 'Escaneando...' : 'Escanear RFID'}
          </button>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-supreme-800/50 backdrop-blur-xl rounded-2xl p-6 border border-supreme-700/50">
          <div className="flex items-center space-x-3">
            <div className="p-3 bg-green-600/20 rounded-xl">
              <CreditCardIcon className="w-6 h-6 text-green-500" />
            </div>
            <div>
              <p className="text-supreme-400 text-sm">Cartões Ativos</p>
              <p className="text-2xl font-bold text-white">{activeCards}</p>
            </div>
          </div>
        </div>

        <div className="bg-supreme-800/50 backdrop-blur-xl rounded-2xl p-6 border border-supreme-700/50">
          <div className="flex items-center space-x-3">
            <div className="p-3 bg-primary-600/20 rounded-xl">
              <CurrencyDollarIcon className="w-6 h-6 text-primary-500" />
            </div>
            <div>
              <p className="text-supreme-400 text-sm">Saldo Total</p>
              <p className="text-2xl font-bold text-white">R$ {totalBalance.toFixed(2)}</p>
            </div>
          </div>
        </div>

        <div className="bg-supreme-800/50 backdrop-blur-xl rounded-2xl p-6 border border-supreme-700/50">
          <div className="flex items-center space-x-3">
            <div className="p-3 bg-purple-600/20 rounded-xl">
              <ArrowUpIcon className="w-6 h-6 text-purple-500" />
            </div>
            <div>
              <p className="text-supreme-400 text-sm">Transações Hoje</p>
              <p className="text-2xl font-bold text-white">{totalTransactions}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Search */}
      <div className="relative">
        <MagnifyingGlassIcon className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-supreme-400" />
        <input
          type="text"
          placeholder="Buscar por nome, email ou código RFID..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="w-full pl-10 pr-4 py-3 bg-supreme-800 border border-supreme-600 rounded-xl text-white placeholder-supreme-400 focus:border-primary-500 focus:ring-2 focus:ring-primary-500/20"
        />
      </div>

      {/* Cards List */}
      <div className="bg-supreme-800/50 backdrop-blur-xl rounded-2xl border border-supreme-700/50 overflow-hidden">
        <div className="p-6 border-b border-supreme-700/50">
          <h2 className="text-xl font-bold text-white">Cartões Cadastrados</h2>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-supreme-900/50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-supreme-400 uppercase tracking-wider">
                  Cliente
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-supreme-400 uppercase tracking-wider">
                  RFID
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-supreme-400 uppercase tracking-wider">
                  Saldo
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-supreme-400 uppercase tracking-wider">
                  Status
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-supreme-400 uppercase tracking-wider">
                  Última Transação
                </th>
                <th className="px-6 py-3 text-right text-xs font-medium text-supreme-400 uppercase tracking-wider">
                  Ações
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-supreme-700/50">
              {filteredCards.map((card) => (
                <tr key={card.id} className="hover:bg-supreme-800/30 transition-colors">
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div>
                      <div className="text-sm font-medium text-white">{card.customerName}</div>
                      <div className="text-sm text-supreme-400">{card.customerEmail}</div>
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className="text-sm font-mono text-primary-400">{card.rfidCode}</span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className={`text-sm font-bold ${card.balance > 0 ? 'text-green-500' : 'text-red-500'}`}>
                      R$ {card.balance.toFixed(2)}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                      card.status === 'active' ? 'bg-green-100/10 text-green-500' :
                      card.status === 'blocked' ? 'bg-red-100/10 text-red-500' :
                      'bg-yellow-100/10 text-yellow-500'
                    }`}>
                      {getStatusText(card.status)}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-supreme-400">
                    {card.lastTransaction ? new Date(card.lastTransaction).toLocaleString('pt-BR') : 'Nunca'}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-right text-sm space-x-2">
                    <button
                      onClick={() => {
                        setSelectedCard(card)
                        setShowRecharge(true)
                      }}
                      disabled={card.status !== 'active'}
                      className="text-primary-400 hover:text-primary-300 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      Recarregar
                    </button>
                    <button
                      onClick={() => toggleCardStatus(card.id)}
                      className={`${
                        card.status === 'active' 
                          ? 'text-red-400 hover:text-red-300' 
                          : 'text-green-400 hover:text-green-300'
                      }`}
                    >
                      {card.status === 'active' ? 'Bloquear' : 'Ativar'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Recharge Modal */}
      {showRecharge && selectedCard && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-supreme-800 rounded-2xl p-6 w-full max-w-md border border-supreme-700"
          >
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-xl font-bold text-white">Recarregar Cartão</h3>
              <button
                onClick={() => setShowRecharge(false)}
                className="text-supreme-400 hover:text-white"
              >
                ×
              </button>
            </div>

            <div className="mb-6">
              <div className="bg-supreme-900/50 rounded-lg p-4 mb-4">
                <p className="text-supreme-300 text-sm">Cliente</p>
                <p className="text-white font-medium">{selectedCard.customerName}</p>
                <p className="text-supreme-400 text-sm mt-1">RFID: {selectedCard.rfidCode}</p>
                <p className="text-primary-400 font-bold mt-2">
                  Saldo Atual: R$ {selectedCard.balance.toFixed(2)}
                </p>
              </div>

              <div>
                <label className="block text-supreme-300 text-sm font-medium mb-2">
                  Valor da Recarga (R$)
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="0.01"
                  value={rechargeAmount}
                  onChange={(e) => setRechargeAmount(e.target.value)}
                  className="w-full px-4 py-2 bg-supreme-900 border border-supreme-600 rounded-lg text-white focus:border-primary-500 focus:ring-1 focus:ring-primary-500"
                  placeholder="0,00"
                />
              </div>
            </div>

            <div className="flex space-x-3">
              <button
                onClick={() => setShowRecharge(false)}
                className="flex-1 py-2 px-4 bg-supreme-700 text-white rounded-lg hover:bg-supreme-600 transition-colors"
              >
                Cancelar
              </button>
              <button
                onClick={handleRecharge}
                disabled={!rechargeAmount || parseFloat(rechargeAmount) <= 0}
                className="flex-1 py-2 px-4 bg-gradient-to-r from-green-600 to-green-700 text-white rounded-lg hover:from-green-700 hover:to-green-800 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
              >
                Confirmar Recarga
              </button>
            </div>
          </motion.div>
        </div>
      )}

      {/* New Card Modal */}
      {showNewCard && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-supreme-800 rounded-2xl p-6 w-full max-w-md border border-supreme-700"
          >
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-xl font-bold text-white">Novo Cartão Cashless</h3>
              <button
                onClick={() => setShowNewCard(false)}
                className="text-supreme-400 hover:text-white"
              >
                ×
              </button>
            </div>

            <div className="space-y-4 mb-6">
              <div>
                <label className="block text-supreme-300 text-sm font-medium mb-2">
                  Nome Completo *
                </label>
                <input
                  type="text"
                  value={newCardData.name}
                  onChange={(e) => setNewCardData(prev => ({ ...prev, name: e.target.value }))}
                  className="w-full px-4 py-2 bg-supreme-900 border border-supreme-600 rounded-lg text-white focus:border-primary-500 focus:ring-1 focus:ring-primary-500"
                  placeholder="Digite o nome completo"
                />
              </div>

              <div>
                <label className="block text-supreme-300 text-sm font-medium mb-2">
                  Email *
                </label>
                <input
                  type="email"
                  value={newCardData.email}
                  onChange={(e) => setNewCardData(prev => ({ ...prev, email: e.target.value }))}
                  className="w-full px-4 py-2 bg-supreme-900 border border-supreme-600 rounded-lg text-white focus:border-primary-500 focus:ring-1 focus:ring-primary-500"
                  placeholder="email@exemplo.com"
                />
              </div>

              <div>
                <label className="block text-supreme-300 text-sm font-medium mb-2">
                  Telefone
                </label>
                <input
                  type="tel"
                  value={newCardData.phone}
                  onChange={(e) => setNewCardData(prev => ({ ...prev, phone: e.target.value }))}
                  className="w-full px-4 py-2 bg-supreme-900 border border-supreme-600 rounded-lg text-white focus:border-primary-500 focus:ring-1 focus:ring-primary-500"
                  placeholder="(11) 99999-9999"
                />
              </div>

              <div className="bg-primary-600/10 border border-primary-500/20 rounded-lg p-3">
                <p className="text-primary-400 text-sm">
                  💡 Após criar o cartão, aproxime-o do leitor RFID para vincular automaticamente.
                </p>
              </div>
            </div>

            <div className="flex space-x-3">
              <button
                onClick={() => setShowNewCard(false)}
                className="flex-1 py-2 px-4 bg-supreme-700 text-white rounded-lg hover:bg-supreme-600 transition-colors"
              >
                Cancelar
              </button>
              <button
                onClick={handleCreateNewCard}
                disabled={!newCardData.name || !newCardData.email}
                className="flex-1 py-2 px-4 bg-gradient-to-r from-primary-600 to-primary-700 text-white rounded-lg hover:from-primary-700 hover:to-primary-800 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
              >
                Criar Cartão
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </div>
  )
}

export default CashlessPage