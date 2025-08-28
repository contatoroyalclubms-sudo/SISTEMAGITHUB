import React, { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  DocumentIcon,
  QrCodeIcon,
  PlusIcon,
  XMarkIcon,
  CheckCircleIcon,
  ClockIcon,
  ExclamationTriangleIcon,
  PrinterIcon,
  MagnifyingGlassIcon,
  BanknotesIcon,
  CreditCardIcon,
  UserGroupIcon,
  SparklesIcon
} from '@heroicons/react/24/outline'

interface ComandaItem {
  id: string
  productName: string
  quantity: number
  unitPrice: number
  total: number
  notes?: string
}

interface Comanda {
  id: string
  number: string
  customerName: string
  table?: string
  items: ComandaItem[]
  total: number
  status: 'open' | 'closed' | 'paid' | 'cancelled'
  createdAt: string
  closedAt?: string
  paymentMethod?: string
  operator: string
  qrCode: string
}

const mockComandas: Comanda[] = [
  {
    id: '1',
    number: 'CMD001',
    customerName: 'João Silva',
    table: 'Mesa 05',
    items: [
      { id: '1', productName: 'Cerveja Heineken 600ml', quantity: 3, unitPrice: 8.50, total: 25.50 },
      { id: '2', productName: 'Hambúrguer Artesanal', quantity: 1, unitPrice: 25.90, total: 25.90 },
      { id: '3', productName: 'Batata Frita Grande', quantity: 1, unitPrice: 12.50, total: 12.50 }
    ],
    total: 63.90,
    status: 'open',
    createdAt: '2024-08-27T12:30:00Z',
    operator: 'Operador 01',
    qrCode: 'QR_CMD001_2024'
  },
  {
    id: '2',
    number: 'CMD002',
    customerName: 'Maria Santos',
    table: 'Mesa 12',
    items: [
      { id: '4', productName: 'Hot Dog Especial', quantity: 2, unitPrice: 15.00, total: 30.00 },
      { id: '5', productName: 'Refrigerante Cola 350ml', quantity: 2, unitPrice: 4.50, total: 9.00 }
    ],
    total: 39.00,
    status: 'closed',
    createdAt: '2024-08-27T11:15:00Z',
    closedAt: '2024-08-27T14:20:00Z',
    operator: 'Operador 02',
    qrCode: 'QR_CMD002_2024'
  },
  {
    id: '3',
    number: 'CMD003',
    customerName: 'Carlos Oliveira',
    items: [
      { id: '6', productName: 'Água Mineral 500ml', quantity: 1, unitPrice: 3.00, total: 3.00 }
    ],
    total: 3.00,
    status: 'paid',
    createdAt: '2024-08-27T10:45:00Z',
    closedAt: '2024-08-27T14:45:00Z',
    paymentMethod: 'PIX',
    operator: 'Sistema',
    qrCode: 'QR_CMD003_2024'
  }
]

const mockProducts = [
  { id: '1', name: 'Cerveja Heineken 600ml', price: 8.50, category: 'bebidas' },
  { id: '2', name: 'Água Mineral 500ml', price: 3.00, category: 'bebidas' },
  { id: '3', name: 'Hambúrguer Artesanal', price: 25.90, category: 'lanches' },
  { id: '4', name: 'Hot Dog Especial', price: 15.00, category: 'lanches' },
  { id: '5', name: 'Refrigerante Cola 350ml', price: 4.50, category: 'bebidas' },
  { id: '6', name: 'Batata Frita Grande', price: 12.50, category: 'lanches' }
]

const ComandasPage: React.FC = () => {
  const [comandas, setComandas] = useState<Comanda[]>(mockComandas)
  const [selectedComanda, setSelectedComanda] = useState<Comanda | null>(null)
  const [showNewComanda, setShowNewComanda] = useState(false)
  const [showPayment, setShowPayment] = useState(false)
  const [searchTerm, setSearchTerm] = useState('')
  const [statusFilter, setStatusFilter] = useState<string>('all')
  const [newComandaData, setNewComandaData] = useState({
    customerName: '',
    table: ''
  })
  const [selectedProducts, setSelectedProducts] = useState<ComandaItem[]>([])
  const [paymentMethod, setPaymentMethod] = useState<'dinheiro' | 'cartao' | 'pix' | 'cashless'>('dinheiro')

  const filteredComandas = comandas.filter(comanda => {
    const matchesSearch = comanda.customerName.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         comanda.number.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         comanda.table?.toLowerCase().includes(searchTerm.toLowerCase())
    
    const matchesStatus = statusFilter === 'all' || comanda.status === statusFilter
    
    return matchesSearch && matchesStatus
  })

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'open': return 'bg-blue-100/10 text-blue-500'
      case 'closed': return 'bg-yellow-100/10 text-yellow-500'
      case 'paid': return 'bg-green-100/10 text-green-500'
      case 'cancelled': return 'bg-red-100/10 text-red-500'
      default: return 'bg-supreme-100/10 text-supreme-500'
    }
  }

  const getStatusText = (status: string) => {
    switch (status) {
      case 'open': return 'Aberta'
      case 'closed': return 'Fechada'
      case 'paid': return 'Paga'
      case 'cancelled': return 'Cancelada'
      default: return 'Desconhecido'
    }
  }

  const getTotalsByStatus = () => {
    return {
      open: comandas.filter(c => c.status === 'open').length,
      closed: comandas.filter(c => c.status === 'closed').length,
      paid: comandas.filter(c => c.status === 'paid').length,
      totalValue: comandas.reduce((sum, c) => c.status === 'paid' ? sum + c.total : sum, 0)
    }
  }

  const addProductToComanda = (productId: string) => {
    const product = mockProducts.find(p => p.id === productId)
    if (!product) return

    setSelectedProducts(current => {
      const existing = current.find(item => item.productName === product.name)
      if (existing) {
        return current.map(item =>
          item.productName === product.name
            ? { ...item, quantity: item.quantity + 1, total: (item.quantity + 1) * item.unitPrice }
            : item
        )
      } else {
        return [...current, {
          id: Date.now().toString(),
          productName: product.name,
          quantity: 1,
          unitPrice: product.price,
          total: product.price
        }]
      }
    })
  }

  const updateProductQuantity = (itemId: string, change: number) => {
    setSelectedProducts(current =>
      current.map(item => {
        if (item.id === itemId) {
          const newQuantity = Math.max(0, item.quantity + change)
          return newQuantity === 0
            ? null
            : { ...item, quantity: newQuantity, total: newQuantity * item.unitPrice }
        }
        return item
      }).filter(Boolean) as ComandaItem[]
    )
  }

  const createComanda = () => {
    if (!newComandaData.customerName || selectedProducts.length === 0) return

    const newComanda: Comanda = {
      id: Date.now().toString(),
      number: `CMD${String(comandas.length + 1).padStart(3, '0')}`,
      customerName: newComandaData.customerName,
      table: newComandaData.table,
      items: [...selectedProducts],
      total: selectedProducts.reduce((sum, item) => sum + item.total, 0),
      status: 'open',
      createdAt: new Date().toISOString(),
      operator: 'Administrador MEEP',
      qrCode: `QR_CMD${Date.now()}`
    }

    setComandas(current => [...current, newComanda])
    setNewComandaData({ customerName: '', table: '' })
    setSelectedProducts([])
    setShowNewComanda(false)

    alert(`✅ Comanda ${newComanda.number} criada com sucesso!`)
  }

  const closeComanda = (comandaId: string) => {
    setComandas(current =>
      current.map(comanda =>
        comanda.id === comandaId
          ? { ...comanda, status: 'closed', closedAt: new Date().toISOString() }
          : comanda
      )
    )
  }

  const processPayment = () => {
    if (!selectedComanda) return

    setComandas(current =>
      current.map(comanda =>
        comanda.id === selectedComanda.id
          ? { 
              ...comanda, 
              status: 'paid', 
              paymentMethod: paymentMethod,
              closedAt: new Date().toISOString()
            }
          : comanda
      )
    )

    setShowPayment(false)
    setSelectedComanda(null)
    
    alert(`✅ Pagamento processado com sucesso!\nComanda: ${selectedComanda.number}\nValor: R$ ${selectedComanda.total.toFixed(2)}\nMétodo: ${paymentMethod}`)
  }

  const stats = getTotalsByStatus()

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-white">Sistema de Comandas</h1>
          <p className="text-supreme-400 mt-1">
            Gerenciamento digital de comandas e pedidos
          </p>
        </div>
        
        <button
          onClick={() => setShowNewComanda(true)}
          className="btn-primary"
        >
          <PlusIcon className="w-4 h-4 mr-2" />
          Nova Comanda
        </button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <div className="bg-supreme-800/50 backdrop-blur-xl rounded-2xl p-6 border border-supreme-700/50">
          <div className="flex items-center space-x-3">
            <div className="p-3 bg-blue-600/20 rounded-xl">
              <DocumentIcon className="w-6 h-6 text-blue-500" />
            </div>
            <div>
              <p className="text-supreme-400 text-sm">Comandas Abertas</p>
              <p className="text-2xl font-bold text-white">{stats.open}</p>
            </div>
          </div>
        </div>

        <div className="bg-supreme-800/50 backdrop-blur-xl rounded-2xl p-6 border border-supreme-700/50">
          <div className="flex items-center space-x-3">
            <div className="p-3 bg-yellow-600/20 rounded-xl">
              <ClockIcon className="w-6 h-6 text-yellow-500" />
            </div>
            <div>
              <p className="text-supreme-400 text-sm">Aguardando Pagamento</p>
              <p className="text-2xl font-bold text-white">{stats.closed}</p>
            </div>
          </div>
        </div>

        <div className="bg-supreme-800/50 backdrop-blur-xl rounded-2xl p-6 border border-supreme-700/50">
          <div className="flex items-center space-x-3">
            <div className="p-3 bg-green-600/20 rounded-xl">
              <CheckCircleIcon className="w-6 h-6 text-green-500" />
            </div>
            <div>
              <p className="text-supreme-400 text-sm">Comandas Pagas</p>
              <p className="text-2xl font-bold text-white">{stats.paid}</p>
            </div>
          </div>
        </div>

        <div className="bg-supreme-800/50 backdrop-blur-xl rounded-2xl p-6 border border-supreme-700/50">
          <div className="flex items-center space-x-3">
            <div className="p-3 bg-primary-600/20 rounded-xl">
              <BanknotesIcon className="w-6 h-6 text-primary-500" />
            </div>
            <div>
              <p className="text-supreme-400 text-sm">Faturamento</p>
              <p className="text-2xl font-bold text-white">R$ {stats.totalValue.toFixed(2)}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-4">
        <div className="flex-1 relative">
          <MagnifyingGlassIcon className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-supreme-400" />
          <input
            type="text"
            placeholder="Buscar por cliente, número ou mesa..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-3 bg-supreme-800 border border-supreme-600 rounded-xl text-white placeholder-supreme-400 focus:border-primary-500 focus:ring-2 focus:ring-primary-500/20"
          />
        </div>
        
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="px-4 py-3 bg-supreme-800 border border-supreme-600 rounded-xl text-white focus:border-primary-500 focus:ring-2 focus:ring-primary-500/20"
        >
          <option value="all">Todos os Status</option>
          <option value="open">Abertas</option>
          <option value="closed">Fechadas</option>
          <option value="paid">Pagas</option>
          <option value="cancelled">Canceladas</option>
        </select>
      </div>

      {/* Comandas List */}
      <div className="bg-supreme-800/50 backdrop-blur-xl rounded-2xl border border-supreme-700/50 overflow-hidden">
        <div className="p-6 border-b border-supreme-700/50">
          <h2 className="text-xl font-bold text-white">Comandas Ativas</h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 p-6">
          <AnimatePresence>
            {filteredComandas.map((comanda) => (
              <motion.div
                key={comanda.id}
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.9 }}
                className="bg-supreme-900/50 rounded-xl p-4 border border-supreme-700/30 hover:border-primary-500/50 transition-all cursor-pointer"
                onClick={() => setSelectedComanda(comanda)}
              >
                <div className="flex items-center justify-between mb-3">
                  <div>
                    <h3 className="text-white font-bold">{comanda.number}</h3>
                    <p className="text-supreme-400 text-sm">{comanda.customerName}</p>
                  </div>
                  <span className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(comanda.status)}`}>
                    {getStatusText(comanda.status)}
                  </span>
                </div>

                {comanda.table && (
                  <p className="text-supreme-300 text-sm mb-2">📍 {comanda.table}</p>
                )}

                <div className="mb-3">
                  <p className="text-supreme-400 text-xs mb-1">{comanda.items.length} itens</p>
                  <div className="space-y-1">
                    {comanda.items.slice(0, 2).map((item) => (
                      <div key={item.id} className="flex justify-between text-xs">
                        <span className="text-supreme-300 truncate">{item.quantity}x {item.productName}</span>
                        <span className="text-primary-400">R$ {item.total.toFixed(2)}</span>
                      </div>
                    ))}
                    {comanda.items.length > 2 && (
                      <p className="text-supreme-500 text-xs">+{comanda.items.length - 2} mais itens...</p>
                    )}
                  </div>
                </div>

                <div className="flex items-center justify-between pt-3 border-t border-supreme-700/30">
                  <span className="text-white font-bold">R$ {comanda.total.toFixed(2)}</span>
                  <div className="flex items-center space-x-2">
                    {comanda.status === 'open' && (
                      <button
                        onClick={(e) => {
                          e.stopPropagation()
                          closeComanda(comanda.id)
                        }}
                        className="text-xs text-yellow-400 hover:text-yellow-300"
                      >
                        Fechar
                      </button>
                    )}
                    {comanda.status === 'closed' && (
                      <button
                        onClick={(e) => {
                          e.stopPropagation()
                          setSelectedComanda(comanda)
                          setShowPayment(true)
                        }}
                        className="text-xs text-green-400 hover:text-green-300"
                      >
                        Pagar
                      </button>
                    )}
                    <button
                      onClick={(e) => {
                        e.stopPropagation()
                        console.log('🖨️ Imprimindo comanda:', comanda.number)
                        alert(`🖨️ Comanda ${comanda.number} enviada para impressão!`)
                      }}
                      className="text-xs text-primary-400 hover:text-primary-300"
                    >
                      <PrinterIcon className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      </div>

      {/* New Comanda Modal */}
      {showNewComanda && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-supreme-800 rounded-2xl w-full max-w-4xl max-h-[90vh] overflow-hidden border border-supreme-700"
          >
            <div className="flex items-center justify-between p-6 border-b border-supreme-700">
              <h3 className="text-xl font-bold text-white">Nova Comanda</h3>
              <button
                onClick={() => setShowNewComanda(false)}
                className="text-supreme-400 hover:text-white"
              >
                <XMarkIcon className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto max-h-[calc(90vh-200px)]">
              <div className="grid md:grid-cols-2 gap-6">
                {/* Left - Customer Info and Products */}
                <div className="space-y-6">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-supreme-300 text-sm font-medium mb-2">
                        Nome do Cliente *
                      </label>
                      <input
                        type="text"
                        value={newComandaData.customerName}
                        onChange={(e) => setNewComandaData(prev => ({ ...prev, customerName: e.target.value }))}
                        className="w-full px-4 py-2 bg-supreme-900 border border-supreme-600 rounded-lg text-white focus:border-primary-500 focus:ring-1 focus:ring-primary-500"
                        placeholder="Nome completo"
                      />
                    </div>
                    <div>
                      <label className="block text-supreme-300 text-sm font-medium mb-2">
                        Mesa
                      </label>
                      <input
                        type="text"
                        value={newComandaData.table}
                        onChange={(e) => setNewComandaData(prev => ({ ...prev, table: e.target.value }))}
                        className="w-full px-4 py-2 bg-supreme-900 border border-supreme-600 rounded-lg text-white focus:border-primary-500 focus:ring-1 focus:ring-primary-500"
                        placeholder="Mesa 01"
                      />
                    </div>
                  </div>

                  <div>
                    <h4 className="text-white font-medium mb-4">Adicionar Produtos</h4>
                    <div className="grid grid-cols-1 gap-2 max-h-64 overflow-y-auto">
                      {mockProducts.map(product => (
                        <button
                          key={product.id}
                          onClick={() => addProductToComanda(product.id)}
                          className="flex items-center justify-between p-3 bg-supreme-900/30 rounded-lg hover:bg-supreme-700/30 transition-colors text-left"
                        >
                          <div>
                            <p className="text-white font-medium text-sm">{product.name}</p>
                            <p className="text-supreme-400 text-xs">{product.category}</p>
                          </div>
                          <span className="text-primary-400 font-bold">R$ {product.price.toFixed(2)}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Right - Selected Items */}
                <div>
                  <h4 className="text-white font-medium mb-4">Itens da Comanda</h4>
                  {selectedProducts.length === 0 ? (
                    <div className="text-center text-supreme-400 py-12">
                      <DocumentIcon className="w-16 h-16 mx-auto mb-4 opacity-50" />
                      <p>Nenhum item adicionado</p>
                    </div>
                  ) : (
                    <div className="space-y-3 max-h-64 overflow-y-auto">
                      {selectedProducts.map(item => (
                        <div key={item.id} className="bg-supreme-900/30 rounded-lg p-3">
                          <div className="flex justify-between items-start mb-2">
                            <h5 className="text-white font-medium text-sm">{item.productName}</h5>
                            <button
                              onClick={() => setSelectedProducts(current => current.filter(i => i.id !== item.id))}
                              className="text-supreme-400 hover:text-red-400"
                            >
                              <XMarkIcon className="w-4 h-4" />
                            </button>
                          </div>
                          <div className="flex items-center justify-between">
                            <div className="flex items-center space-x-2">
                              <button
                                onClick={() => updateProductQuantity(item.id, -1)}
                                className="w-6 h-6 bg-supreme-700 rounded text-white flex items-center justify-center hover:bg-supreme-600"
                              >
                                -
                              </button>
                              <span className="text-white font-medium w-8 text-center">{item.quantity}</span>
                              <button
                                onClick={() => updateProductQuantity(item.id, 1)}
                                className="w-6 h-6 bg-primary-600 rounded text-white flex items-center justify-center hover:bg-primary-700"
                              >
                                +
                              </button>
                            </div>
                            <span className="text-primary-400 font-bold">R$ {item.total.toFixed(2)}</span>
                          </div>
                        </div>
                      ))}
                      
                      <div className="border-t border-supreme-700/50 pt-3">
                        <div className="flex justify-between text-lg font-bold">
                          <span className="text-white">Total:</span>
                          <span className="text-primary-400">
                            R$ {selectedProducts.reduce((sum, item) => sum + item.total, 0).toFixed(2)}
                          </span>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>

            <div className="flex justify-end space-x-3 p-6 border-t border-supreme-700">
              <button
                onClick={() => setShowNewComanda(false)}
                className="py-2 px-4 bg-supreme-700 text-white rounded-lg hover:bg-supreme-600 transition-colors"
              >
                Cancelar
              </button>
              <button
                onClick={createComanda}
                disabled={!newComandaData.customerName || selectedProducts.length === 0}
                className="py-2 px-4 bg-gradient-to-r from-primary-600 to-primary-700 text-white rounded-lg hover:from-primary-700 hover:to-primary-800 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
              >
                Criar Comanda
              </button>
            </div>
          </motion.div>
        </div>
      )}

      {/* Payment Modal */}
      {showPayment && selectedComanda && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-supreme-800 rounded-2xl p-6 w-full max-w-md border border-supreme-700"
          >
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-xl font-bold text-white">Processar Pagamento</h3>
              <button
                onClick={() => setShowPayment(false)}
                className="text-supreme-400 hover:text-white"
              >
                <XMarkIcon className="w-5 h-5" />
              </button>
            </div>

            <div className="mb-6">
              <div className="bg-supreme-900/50 rounded-lg p-4 mb-4">
                <div className="flex justify-between mb-2">
                  <span className="text-supreme-300">Comanda:</span>
                  <span className="text-white font-medium">{selectedComanda.number}</span>
                </div>
                <div className="flex justify-between mb-2">
                  <span className="text-supreme-300">Cliente:</span>
                  <span className="text-white">{selectedComanda.customerName}</span>
                </div>
                <div className="flex justify-between text-lg font-bold">
                  <span className="text-white">Total:</span>
                  <span className="text-primary-400">R$ {selectedComanda.total.toFixed(2)}</span>
                </div>
              </div>

              <div>
                <label className="block text-supreme-300 text-sm font-medium mb-2">
                  Forma de Pagamento
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {[
                    { id: 'dinheiro' as const, name: 'Dinheiro', icon: BanknotesIcon },
                    { id: 'cartao' as const, name: 'Cartão', icon: CreditCardIcon },
                    { id: 'pix' as const, name: 'PIX', icon: QrCodeIcon },
                    { id: 'cashless' as const, name: 'Cashless', icon: SparklesIcon }
                  ].map(method => (
                    <button
                      key={method.id}
                      onClick={() => setPaymentMethod(method.id)}
                      className={`p-3 rounded-lg border transition-all flex flex-col items-center space-y-1 ${
                        paymentMethod === method.id
                          ? 'border-primary-500 bg-primary-500/10 text-primary-400'
                          : 'border-supreme-600 text-supreme-300 hover:border-supreme-500'
                      }`}
                    >
                      <method.icon className="w-5 h-5" />
                      <span className="text-xs">{method.name}</span>
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="flex space-x-3">
              <button
                onClick={() => setShowPayment(false)}
                className="flex-1 py-2 px-4 bg-supreme-700 text-white rounded-lg hover:bg-supreme-600 transition-colors"
              >
                Cancelar
              </button>
              <button
                onClick={processPayment}
                className="flex-1 py-2 px-4 bg-gradient-to-r from-green-600 to-green-700 text-white rounded-lg hover:from-green-700 hover:to-green-800 transition-all flex items-center justify-center space-x-2"
              >
                <CheckCircleIcon className="w-4 h-4" />
                <span>Confirmar</span>
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </div>
  )
}

export default ComandasPage