import React, { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import {
  ShoppingCartIcon,
  CreditCardIcon,
  BanknotesIcon,
  PrinterIcon,
  QrCodeIcon,
  PlusIcon,
  MinusIcon,
  XMarkIcon,
  CalculatorIcon,
  ReceiptRefundIcon
} from '@heroicons/react/24/outline'

interface Product {
  id: string
  name: string
  price: number
  category: string
  image?: string
  stock: number
  barcode?: string
}

interface CartItem extends Product {
  quantity: number
  subtotal: number
}

interface Sale {
  id: string
  items: CartItem[]
  total: number
  paymentMethod: string
  timestamp: string
  cashier: string
  cupomFiscal?: string
}

const mockProducts: Product[] = [
  { id: '1', name: 'Cerveja Heineken 600ml', price: 8.50, category: 'bebidas', stock: 150, barcode: '7891000100103' },
  { id: '2', name: 'Água Mineral 500ml', price: 3.00, category: 'bebidas', stock: 200, barcode: '7891000100203' },
  { id: '3', name: 'Hambúrguer Artesanal', price: 25.90, category: 'lanches', stock: 50, barcode: '7891000100303' },
  { id: '4', name: 'Batata Frita Grande', price: 12.50, category: 'lanches', stock: 30, barcode: '7891000100403' },
  { id: '5', name: 'Refrigerante Cola 350ml', price: 4.50, category: 'bebidas', stock: 180, barcode: '7891000100503' },
  { id: '6', name: 'Hot Dog Especial', price: 15.00, category: 'lanches', stock: 25, barcode: '7891000100603' }
]

const VendasPage: React.FC = () => {
  const [cart, setCart] = useState<CartItem[]>([])
  const [selectedCategory, setSelectedCategory] = useState('todos')
  const [searchTerm, setSearchTerm] = useState('')
  const [showPayment, setShowPayment] = useState(false)
  const [paymentMethod, setPaymentMethod] = useState<'dinheiro' | 'cartao' | 'pix' | 'cashless'>('dinheiro')
  const [receivedAmount, setReceivedAmount] = useState('')
  const [customerName, setCustomerName] = useState('')
  const [isProcessingPayment, setIsProcessingPayment] = useState(false)

  const categories = [
    { id: 'todos', name: 'Todos', icon: '🛍️' },
    { id: 'bebidas', name: 'Bebidas', icon: '🍺' },
    { id: 'lanches', name: 'Lanches', icon: '🍔' },
    { id: 'sobremesas', name: 'Sobremesas', icon: '🍰' },
  ]

  const filteredProducts = mockProducts.filter(product => {
    const matchesCategory = selectedCategory === 'todos' || product.category === selectedCategory
    const matchesSearch = product.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         product.barcode?.includes(searchTerm)
    return matchesCategory && matchesSearch
  })

  const addToCart = (product: Product) => {
    setCart(currentCart => {
      const existingItem = currentCart.find(item => item.id === product.id)
      if (existingItem) {
        return currentCart.map(item =>
          item.id === product.id
            ? { ...item, quantity: item.quantity + 1, subtotal: (item.quantity + 1) * item.price }
            : item
        )
      } else {
        return [...currentCart, { ...product, quantity: 1, subtotal: product.price }]
      }
    })
  }

  const updateCartQuantity = (productId: string, change: number) => {
    setCart(currentCart =>
      currentCart.map(item => {
        if (item.id === productId) {
          const newQuantity = Math.max(0, item.quantity + change)
          return newQuantity === 0
            ? null
            : { ...item, quantity: newQuantity, subtotal: newQuantity * item.price }
        }
        return item
      }).filter(Boolean) as CartItem[]
    )
  }

  const removeFromCart = (productId: string) => {
    setCart(currentCart => currentCart.filter(item => item.id !== productId))
  }

  const getTotalPrice = () => {
    return cart.reduce((total, item) => total + item.subtotal, 0)
  }

  const getTotalItems = () => {
    return cart.reduce((total, item) => total + item.quantity, 0)
  }

  const getChange = () => {
    const received = parseFloat(receivedAmount) || 0
    const total = getTotalPrice()
    return Math.max(0, received - total)
  }

  const processPayment = async () => {
    if (cart.length === 0) return

    setIsProcessingPayment(true)
    
    try {
      // Simular processamento do pagamento
      await new Promise(resolve => setTimeout(resolve, 2000))

      const sale: Sale = {
        id: Date.now().toString(),
        items: [...cart],
        total: getTotalPrice(),
        paymentMethod,
        timestamp: new Date().toISOString(),
        cashier: 'Administrador MEEP',
        cupomFiscal: `CF${Date.now()}`
      }

      // Simular impressão do cupom fiscal
      console.log('🧾 Cupom Fiscal Emitido:', sale)
      
      // Limpar carrinho e fechar modal de pagamento
      setCart([])
      setShowPayment(false)
      setReceivedAmount('')
      setCustomerName('')
      
      alert(`✅ Venda realizada com sucesso!\nCupom Fiscal: ${sale.cupomFiscal}\nTotal: R$ ${sale.total.toFixed(2)}`)

    } catch (error) {
      console.error('Erro no processamento:', error)
      alert('❌ Erro no processamento do pagamento. Tente novamente.')
    } finally {
      setIsProcessingPayment(false)
    }
  }

  const clearCart = () => {
    setCart([])
  }

  return (
    <div className="h-full flex">
      {/* Left Panel - Products */}
      <div className="flex-1 p-6 overflow-y-auto">
        <div className="mb-6">
          <div className="flex items-center justify-between mb-4">
            <h1 className="text-3xl font-bold text-white">Sistema de Vendas</h1>
            <div className="flex items-center space-x-2 text-supreme-400">
              <ShoppingCartIcon className="w-5 h-5" />
              <span>{getTotalItems()} itens no carrinho</span>
            </div>
          </div>

          {/* Search Bar */}
          <div className="mb-4">
            <input
              type="text"
              placeholder="Buscar produto ou código de barras..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full px-4 py-3 bg-supreme-800 border border-supreme-600 rounded-xl text-white placeholder-supreme-400 focus:border-primary-500 focus:ring-2 focus:ring-primary-500/20"
            />
          </div>

          {/* Categories */}
          <div className="flex space-x-2 mb-6 overflow-x-auto">
            {categories.map(category => (
              <button
                key={category.id}
                onClick={() => setSelectedCategory(category.id)}
                className={`flex items-center space-x-2 px-4 py-2 rounded-lg whitespace-nowrap transition-all ${
                  selectedCategory === category.id
                    ? 'bg-primary-600 text-white'
                    : 'bg-supreme-800 text-supreme-300 hover:bg-supreme-700'
                }`}
              >
                <span>{category.icon}</span>
                <span>{category.name}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Products Grid */}
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
          {filteredProducts.map(product => (
            <motion.div
              key={product.id}
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              onClick={() => addToCart(product)}
              className="bg-supreme-800/50 backdrop-blur-xl rounded-2xl p-4 border border-supreme-700/50 cursor-pointer hover:border-primary-500/50 transition-all duration-200"
            >
              <div className="aspect-square bg-supreme-700/50 rounded-lg mb-3 flex items-center justify-center">
                <span className="text-2xl">{product.category === 'bebidas' ? '🍺' : '🍔'}</span>
              </div>
              <h3 className="text-white font-medium text-sm mb-2 line-clamp-2">{product.name}</h3>
              <div className="flex items-center justify-between">
                <span className="text-primary-400 font-bold">R$ {product.price.toFixed(2)}</span>
                <span className="text-xs text-supreme-400">Est: {product.stock}</span>
              </div>
            </motion.div>
          ))}
        </div>
      </div>

      {/* Right Panel - Cart */}
      <div className="w-96 bg-supreme-900/50 backdrop-blur-xl border-l border-supreme-700/50 flex flex-col">
        <div className="p-6 border-b border-supreme-700/50">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-bold text-white">Carrinho</h2>
            {cart.length > 0 && (
              <button
                onClick={clearCart}
                className="text-supreme-400 hover:text-red-400 transition-colors"
              >
                <XMarkIcon className="w-5 h-5" />
              </button>
            )}
          </div>
        </div>

        <div className="flex-1 p-6 overflow-y-auto">
          {cart.length === 0 ? (
            <div className="text-center text-supreme-400 py-12">
              <ShoppingCartIcon className="w-16 h-16 mx-auto mb-4 opacity-50" />
              <p>Carrinho vazio</p>
              <p className="text-sm mt-2">Adicione produtos para começar a venda</p>
            </div>
          ) : (
            <div className="space-y-4">
              {cart.map(item => (
                <div key={item.id} className="bg-supreme-800/30 rounded-lg p-4">
                  <div className="flex justify-between items-start mb-2">
                    <h4 className="text-white font-medium text-sm flex-1">{item.name}</h4>
                    <button
                      onClick={() => removeFromCart(item.id)}
                      className="text-supreme-400 hover:text-red-400 transition-colors ml-2"
                    >
                      <XMarkIcon className="w-4 h-4" />
                    </button>
                  </div>
                  
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-2">
                      <button
                        onClick={() => updateCartQuantity(item.id, -1)}
                        className="w-6 h-6 bg-supreme-700 rounded text-white flex items-center justify-center hover:bg-supreme-600 transition-colors"
                      >
                        <MinusIcon className="w-3 h-3" />
                      </button>
                      <span className="text-white font-medium w-8 text-center">{item.quantity}</span>
                      <button
                        onClick={() => updateCartQuantity(item.id, 1)}
                        className="w-6 h-6 bg-primary-600 rounded text-white flex items-center justify-center hover:bg-primary-700 transition-colors"
                      >
                        <PlusIcon className="w-3 h-3" />
                      </button>
                    </div>
                    <div className="text-right">
                      <p className="text-primary-400 font-bold">R$ {item.subtotal.toFixed(2)}</p>
                      <p className="text-xs text-supreme-400">Un: R$ {item.price.toFixed(2)}</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {cart.length > 0 && (
          <div className="p-6 border-t border-supreme-700/50">
            <div className="mb-4">
              <div className="flex justify-between items-center text-lg font-bold">
                <span className="text-white">Total:</span>
                <span className="text-primary-400">R$ {getTotalPrice().toFixed(2)}</span>
              </div>
            </div>
            
            <button
              onClick={() => setShowPayment(true)}
              className="w-full bg-gradient-to-r from-green-600 to-green-700 hover:from-green-700 hover:to-green-800 text-white font-semibold py-3 rounded-xl transition-all duration-200 flex items-center justify-center space-x-2"
            >
              <CreditCardIcon className="w-5 h-5" />
              <span>Finalizar Venda</span>
            </button>
          </div>
        )}
      </div>

      {/* Payment Modal */}
      {showPayment && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-supreme-800 rounded-2xl p-6 w-full max-w-md border border-supreme-700"
          >
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-xl font-bold text-white">Finalizar Pagamento</h3>
              <button
                onClick={() => setShowPayment(false)}
                className="text-supreme-400 hover:text-white"
              >
                <XMarkIcon className="w-5 h-5" />
              </button>
            </div>

            <div className="mb-6">
              <div className="bg-supreme-900/50 rounded-lg p-4 mb-4">
                <div className="flex justify-between text-white text-lg font-bold">
                  <span>Total a Pagar:</span>
                  <span className="text-primary-400">R$ {getTotalPrice().toFixed(2)}</span>
                </div>
              </div>

              {/* Payment Method Selection */}
              <div className="mb-4">
                <label className="block text-supreme-300 text-sm font-medium mb-2">
                  Forma de Pagamento
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {[
                    { id: 'dinheiro' as const, name: 'Dinheiro', icon: BanknotesIcon },
                    { id: 'cartao' as const, name: 'Cartão', icon: CreditCardIcon },
                    { id: 'pix' as const, name: 'PIX', icon: QrCodeIcon },
                    { id: 'cashless' as const, name: 'Cashless', icon: CalculatorIcon }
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

              {paymentMethod === 'dinheiro' && (
                <div className="mb-4">
                  <label className="block text-supreme-300 text-sm font-medium mb-2">
                    Valor Recebido
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    value={receivedAmount}
                    onChange={(e) => setReceivedAmount(e.target.value)}
                    className="w-full px-4 py-2 bg-supreme-900 border border-supreme-600 rounded-lg text-white focus:border-primary-500 focus:ring-1 focus:ring-primary-500"
                    placeholder="0,00"
                  />
                  {receivedAmount && parseFloat(receivedAmount) >= getTotalPrice() && (
                    <div className="mt-2 text-green-400 text-sm">
                      Troco: R$ {getChange().toFixed(2)}
                    </div>
                  )}
                </div>
              )}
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
                disabled={isProcessingPayment || (paymentMethod === 'dinheiro' && parseFloat(receivedAmount) < getTotalPrice())}
                className="flex-1 py-2 px-4 bg-gradient-to-r from-green-600 to-green-700 text-white rounded-lg hover:from-green-700 hover:to-green-800 disabled:opacity-50 disabled:cursor-not-allowed transition-all flex items-center justify-center space-x-2"
              >
                {isProcessingPayment ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    <span>Processando...</span>
                  </>
                ) : (
                  <>
                    <PrinterIcon className="w-4 h-4" />
                    <span>Confirmar</span>
                  </>
                )}
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </div>
  )
}

export default VendasPage