import React, { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  CalendarIcon,
  UserGroupIcon,
  MapPinIcon,
  ClockIcon,
  PlusIcon,
  PencilIcon,
  TrashIcon,
  EyeIcon,
  TicketIcon,
  ChartBarIcon,
  BanknotesIcon,
  CheckCircleIcon,
  ExclamationTriangleIcon,
  XMarkIcon,
  MagnifyingGlassIcon
} from '@heroicons/react/24/outline'

interface Event {
  id: string
  name: string
  description: string
  startDate: string
  endDate: string
  location: string
  capacity: number
  ticketsSold: number
  ticketPrice: number
  status: 'planning' | 'active' | 'completed' | 'cancelled'
  category: string
  organizer: string
  image?: string
  revenue: number
}

const mockEvents: Event[] = [
  {
    id: '1',
    name: 'Festival de Música Eletrônica 2024',
    description: 'O maior festival de música eletrônica da região com os melhores DJs nacionais e internacionais.',
    startDate: '2024-09-15T20:00:00Z',
    endDate: '2024-09-16T06:00:00Z',
    location: 'Arena MEEP - São Paulo, SP',
    capacity: 5000,
    ticketsSold: 3750,
    ticketPrice: 120.00,
    status: 'active',
    category: 'música',
    organizer: 'MEEP Productions',
    revenue: 450000.00
  },
  {
    id: '2',
    name: 'Conferência Tech Brasil 2024',
    description: 'Encontro de tecnologia com palestrantes renomados da área de desenvolvimento e inovação.',
    startDate: '2024-08-30T09:00:00Z',
    endDate: '2024-08-30T18:00:00Z',
    location: 'Centro de Convenções - Rio de Janeiro, RJ',
    capacity: 800,
    ticketsSold: 650,
    ticketPrice: 280.00,
    status: 'active',
    category: 'tecnologia',
    organizer: 'Tech Events',
    revenue: 182000.00
  },
  {
    id: '3',
    name: 'Show Rock Nacional',
    description: 'Noite especial com as melhores bandas de rock nacional.',
    startDate: '2024-07-20T19:00:00Z',
    endDate: '2024-07-20T23:30:00Z',
    location: 'Teatro Municipal - Belo Horizonte, MG',
    capacity: 1200,
    ticketsSold: 1200,
    ticketPrice: 85.00,
    status: 'completed',
    category: 'música',
    organizer: 'Rock Productions',
    revenue: 102000.00
  },
  {
    id: '4',
    name: 'Workshop de Culinária',
    description: 'Aprenda técnicas culinárias avançadas com chefs renomados.',
    startDate: '2024-09-25T14:00:00Z',
    endDate: '2024-09-25T18:00:00Z',
    location: 'Espaço Gourmet - Curitiba, PR',
    capacity: 50,
    ticketsSold: 12,
    ticketPrice: 180.00,
    status: 'planning',
    category: 'gastronomia',
    organizer: 'Culinary Masters',
    revenue: 2160.00
  }
]

const EventosPage: React.FC = () => {
  const [events, setEvents] = useState<Event[]>(mockEvents)
  const [selectedEvent, setSelectedEvent] = useState<Event | null>(null)
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [showDetailsModal, setShowDetailsModal] = useState(false)
  const [searchTerm, setSearchTerm] = useState('')
  const [statusFilter, setStatusFilter] = useState<string>('all')
  const [categoryFilter, setCategoryFilter] = useState<string>('all')
  const [newEventData, setNewEventData] = useState({
    name: '',
    description: '',
    startDate: '',
    endDate: '',
    location: '',
    capacity: '',
    ticketPrice: '',
    category: 'música',
    organizer: 'MEEP Productions'
  })

  const categories = [
    { id: 'all', name: 'Todas as Categorias' },
    { id: 'música', name: 'Música' },
    { id: 'tecnologia', name: 'Tecnologia' },
    { id: 'gastronomia', name: 'Gastronomia' },
    { id: 'esporte', name: 'Esporte' },
    { id: 'teatro', name: 'Teatro' },
    { id: 'educação', name: 'Educação' }
  ]

  const filteredEvents = events.filter(event => {
    const matchesSearch = event.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         event.location.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         event.organizer.toLowerCase().includes(searchTerm.toLowerCase())
    
    const matchesStatus = statusFilter === 'all' || event.status === statusFilter
    const matchesCategory = categoryFilter === 'all' || event.category === categoryFilter
    
    return matchesSearch && matchesStatus && matchesCategory
  })

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'planning': return 'bg-blue-100/10 text-blue-500'
      case 'active': return 'bg-green-100/10 text-green-500'
      case 'completed': return 'bg-purple-100/10 text-purple-500'
      case 'cancelled': return 'bg-red-100/10 text-red-500'
      default: return 'bg-supreme-100/10 text-supreme-500'
    }
  }

  const getStatusText = (status: string) => {
    switch (status) {
      case 'planning': return 'Planejamento'
      case 'active': return 'Ativo'
      case 'completed': return 'Finalizado'
      case 'cancelled': return 'Cancelado'
      default: return 'Desconhecido'
    }
  }

  const getOccupancyPercentage = (sold: number, capacity: number) => {
    return Math.round((sold / capacity) * 100)
  }

  const getOccupancyColor = (percentage: number) => {
    if (percentage >= 90) return 'text-red-500'
    if (percentage >= 70) return 'text-yellow-500'
    return 'text-green-500'
  }

  const getTotalStats = () => {
    return {
      total: events.length,
      active: events.filter(e => e.status === 'active').length,
      totalRevenue: events.reduce((sum, e) => sum + e.revenue, 0),
      totalTickets: events.reduce((sum, e) => sum + e.ticketsSold, 0)
    }
  }

  const createEvent = () => {
    if (!newEventData.name || !newEventData.startDate || !newEventData.location) return

    const newEvent: Event = {
      id: Date.now().toString(),
      name: newEventData.name,
      description: newEventData.description,
      startDate: new Date(newEventData.startDate).toISOString(),
      endDate: new Date(newEventData.endDate || newEventData.startDate).toISOString(),
      location: newEventData.location,
      capacity: parseInt(newEventData.capacity) || 100,
      ticketsSold: 0,
      ticketPrice: parseFloat(newEventData.ticketPrice) || 0,
      status: 'planning',
      category: newEventData.category,
      organizer: newEventData.organizer,
      revenue: 0
    }

    setEvents(current => [newEvent, ...current])
    setNewEventData({
      name: '',
      description: '',
      startDate: '',
      endDate: '',
      location: '',
      capacity: '',
      ticketPrice: '',
      category: 'música',
      organizer: 'MEEP Productions'
    })
    setShowCreateModal(false)

    alert(`✅ Evento "${newEvent.name}" criado com sucesso!`)
  }

  const updateEventStatus = (eventId: string, newStatus: Event['status']) => {
    setEvents(current =>
      current.map(event =>
        event.id === eventId
          ? { ...event, status: newStatus }
          : event
      )
    )
  }

  const deleteEvent = (eventId: string) => {
    if (!confirm('Tem certeza que deseja excluir este evento?')) return
    
    setEvents(current => current.filter(event => event.id !== eventId))
    alert('🗑️ Evento excluído com sucesso!')
  }

  const stats = getTotalStats()

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-white">Gerenciamento de Eventos</h1>
          <p className="text-supreme-400 mt-1">
            Crie, gerencie e monitore seus eventos
          </p>
        </div>
        
        <button
          onClick={() => setShowCreateModal(true)}
          className="btn-primary"
        >
          <PlusIcon className="w-4 h-4 mr-2" />
          Novo Evento
        </button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <div className="bg-supreme-800/50 backdrop-blur-xl rounded-2xl p-6 border border-supreme-700/50">
          <div className="flex items-center space-x-3">
            <div className="p-3 bg-primary-600/20 rounded-xl">
              <CalendarIcon className="w-6 h-6 text-primary-500" />
            </div>
            <div>
              <p className="text-supreme-400 text-sm">Total de Eventos</p>
              <p className="text-2xl font-bold text-white">{stats.total}</p>
            </div>
          </div>
        </div>

        <div className="bg-supreme-800/50 backdrop-blur-xl rounded-2xl p-6 border border-supreme-700/50">
          <div className="flex items-center space-x-3">
            <div className="p-3 bg-green-600/20 rounded-xl">
              <CheckCircleIcon className="w-6 h-6 text-green-500" />
            </div>
            <div>
              <p className="text-supreme-400 text-sm">Eventos Ativos</p>
              <p className="text-2xl font-bold text-white">{stats.active}</p>
            </div>
          </div>
        </div>

        <div className="bg-supreme-800/50 backdrop-blur-xl rounded-2xl p-6 border border-supreme-700/50">
          <div className="flex items-center space-x-3">
            <div className="p-3 bg-purple-600/20 rounded-xl">
              <BanknotesIcon className="w-6 h-6 text-purple-500" />
            </div>
            <div>
              <p className="text-supreme-400 text-sm">Receita Total</p>
              <p className="text-2xl font-bold text-white">R$ {stats.totalRevenue.toLocaleString('pt-BR')}</p>
            </div>
          </div>
        </div>

        <div className="bg-supreme-800/50 backdrop-blur-xl rounded-2xl p-6 border border-supreme-700/50">
          <div className="flex items-center space-x-3">
            <div className="p-3 bg-orange-600/20 rounded-xl">
              <TicketIcon className="w-6 h-6 text-orange-500" />
            </div>
            <div>
              <p className="text-supreme-400 text-sm">Ingressos Vendidos</p>
              <p className="text-2xl font-bold text-white">{stats.totalTickets.toLocaleString('pt-BR')}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-col lg:flex-row gap-4">
        <div className="flex-1 relative">
          <MagnifyingGlassIcon className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-supreme-400" />
          <input
            type="text"
            placeholder="Buscar eventos por nome, local ou organizador..."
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
          <option value="planning">Planejamento</option>
          <option value="active">Ativos</option>
          <option value="completed">Finalizados</option>
          <option value="cancelled">Cancelados</option>
        </select>

        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className="px-4 py-3 bg-supreme-800 border border-supreme-600 rounded-xl text-white focus:border-primary-500 focus:ring-2 focus:ring-primary-500/20"
        >
          {categories.map(category => (
            <option key={category.id} value={category.id}>{category.name}</option>
          ))}
        </select>
      </div>

      {/* Events Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-6">
        <AnimatePresence>
          {filteredEvents.map((event) => {
            const occupancyPercentage = getOccupancyPercentage(event.ticketsSold, event.capacity)
            
            return (
              <motion.div
                key={event.id}
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.9 }}
                className="bg-supreme-800/50 backdrop-blur-xl rounded-2xl border border-supreme-700/50 overflow-hidden hover:border-primary-500/50 transition-all duration-200"
              >
                {/* Event Image Placeholder */}
                <div className="h-32 bg-gradient-to-r from-primary-600 to-purple-600 relative">
                  <div className="absolute inset-0 bg-black/20" />
                  <div className="absolute top-4 right-4">
                    <span className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(event.status)}`}>
                      {getStatusText(event.status)}
                    </span>
                  </div>
                  <div className="absolute bottom-4 left-4">
                    <span className="px-2 py-1 bg-black/30 backdrop-blur-sm rounded text-white text-xs font-medium">
                      {event.category}
                    </span>
                  </div>
                </div>

                <div className="p-6">
                  {/* Event Info */}
                  <h3 className="text-white font-bold text-lg mb-2 line-clamp-2">{event.name}</h3>
                  <p className="text-supreme-400 text-sm mb-4 line-clamp-2">{event.description}</p>

                  {/* Event Details */}
                  <div className="space-y-2 mb-4">
                    <div className="flex items-center space-x-2 text-supreme-300 text-sm">
                      <CalendarIcon className="w-4 h-4" />
                      <span>{new Date(event.startDate).toLocaleDateString('pt-BR')}</span>
                    </div>
                    <div className="flex items-center space-x-2 text-supreme-300 text-sm">
                      <ClockIcon className="w-4 h-4" />
                      <span>{new Date(event.startDate).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}</span>
                    </div>
                    <div className="flex items-center space-x-2 text-supreme-300 text-sm">
                      <MapPinIcon className="w-4 h-4" />
                      <span className="truncate">{event.location}</span>
                    </div>
                    <div className="flex items-center space-x-2 text-supreme-300 text-sm">
                      <UserGroupIcon className="w-4 h-4" />
                      <span>{event.ticketsSold} / {event.capacity} participantes</span>
                    </div>
                  </div>

                  {/* Occupancy Bar */}
                  <div className="mb-4">
                    <div className="flex justify-between items-center mb-1">
                      <span className="text-supreme-400 text-xs">Ocupação</span>
                      <span className={`text-xs font-medium ${getOccupancyColor(occupancyPercentage)}`}>
                        {occupancyPercentage}%
                      </span>
                    </div>
                    <div className="w-full bg-supreme-700 rounded-full h-2">
                      <div 
                        className="bg-gradient-to-r from-primary-500 to-purple-500 h-2 rounded-full transition-all duration-300"
                        style={{ width: `${occupancyPercentage}%` }}
                      />
                    </div>
                  </div>

                  {/* Revenue & Price */}
                  <div className="flex justify-between items-center mb-4">
                    <div>
                      <p className="text-supreme-400 text-xs">Receita</p>
                      <p className="text-primary-400 font-bold">R$ {event.revenue.toLocaleString('pt-BR')}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-supreme-400 text-xs">Ingresso</p>
                      <p className="text-white font-bold">R$ {event.ticketPrice.toFixed(2)}</p>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex items-center space-x-2">
                    <button
                      onClick={() => {
                        setSelectedEvent(event)
                        setShowDetailsModal(true)
                      }}
                      className="flex-1 py-2 px-3 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors text-sm flex items-center justify-center space-x-1"
                    >
                      <EyeIcon className="w-4 h-4" />
                      <span>Detalhes</span>
                    </button>
                    
                    <button
                      onClick={() => console.log('Editando evento:', event.id)}
                      className="py-2 px-3 bg-supreme-600 text-white rounded-lg hover:bg-supreme-500 transition-colors"
                    >
                      <PencilIcon className="w-4 h-4" />
                    </button>
                    
                    <button
                      onClick={() => deleteEvent(event.id)}
                      className="py-2 px-3 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors"
                    >
                      <TrashIcon className="w-4 h-4" />
                    </button>
                  </div>

                  {/* Quick Status Actions */}
                  {event.status === 'planning' && (
                    <button
                      onClick={() => updateEventStatus(event.id, 'active')}
                      className="w-full mt-2 py-1 px-3 bg-green-600/20 text-green-400 rounded-lg hover:bg-green-600/30 transition-colors text-xs"
                    >
                      Ativar Evento
                    </button>
                  )}
                  {event.status === 'active' && (
                    <button
                      onClick={() => updateEventStatus(event.id, 'completed')}
                      className="w-full mt-2 py-1 px-3 bg-purple-600/20 text-purple-400 rounded-lg hover:bg-purple-600/30 transition-colors text-xs"
                    >
                      Finalizar Evento
                    </button>
                  )}
                </div>
              </motion.div>
            )
          })}
        </AnimatePresence>
      </div>

      {/* Create Event Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-supreme-800 rounded-2xl w-full max-w-2xl max-h-[90vh] overflow-hidden border border-supreme-700"
          >
            <div className="flex items-center justify-between p-6 border-b border-supreme-700">
              <h3 className="text-xl font-bold text-white">Criar Novo Evento</h3>
              <button
                onClick={() => setShowCreateModal(false)}
                className="text-supreme-400 hover:text-white"
              >
                <XMarkIcon className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto max-h-[calc(90vh-200px)]">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                <div className="md:col-span-2">
                  <label className="block text-supreme-300 text-sm font-medium mb-2">
                    Nome do Evento *
                  </label>
                  <input
                    type="text"
                    value={newEventData.name}
                    onChange={(e) => setNewEventData(prev => ({ ...prev, name: e.target.value }))}
                    className="w-full px-4 py-2 bg-supreme-900 border border-supreme-600 rounded-lg text-white focus:border-primary-500 focus:ring-1 focus:ring-primary-500"
                    placeholder="Nome do seu evento"
                  />
                </div>

                <div className="md:col-span-2">
                  <label className="block text-supreme-300 text-sm font-medium mb-2">
                    Descrição
                  </label>
                  <textarea
                    value={newEventData.description}
                    onChange={(e) => setNewEventData(prev => ({ ...prev, description: e.target.value }))}
                    className="w-full px-4 py-2 bg-supreme-900 border border-supreme-600 rounded-lg text-white focus:border-primary-500 focus:ring-1 focus:ring-primary-500 h-20"
                    placeholder="Descrição detalhada do evento"
                  />
                </div>

                <div>
                  <label className="block text-supreme-300 text-sm font-medium mb-2">
                    Data de Início *
                  </label>
                  <input
                    type="datetime-local"
                    value={newEventData.startDate}
                    onChange={(e) => setNewEventData(prev => ({ ...prev, startDate: e.target.value }))}
                    className="w-full px-4 py-2 bg-supreme-900 border border-supreme-600 rounded-lg text-white focus:border-primary-500 focus:ring-1 focus:ring-primary-500"
                  />
                </div>

                <div>
                  <label className="block text-supreme-300 text-sm font-medium mb-2">
                    Data de Término
                  </label>
                  <input
                    type="datetime-local"
                    value={newEventData.endDate}
                    onChange={(e) => setNewEventData(prev => ({ ...prev, endDate: e.target.value }))}
                    className="w-full px-4 py-2 bg-supreme-900 border border-supreme-600 rounded-lg text-white focus:border-primary-500 focus:ring-1 focus:ring-primary-500"
                  />
                </div>

                <div className="md:col-span-2">
                  <label className="block text-supreme-300 text-sm font-medium mb-2">
                    Local do Evento *
                  </label>
                  <input
                    type="text"
                    value={newEventData.location}
                    onChange={(e) => setNewEventData(prev => ({ ...prev, location: e.target.value }))}
                    className="w-full px-4 py-2 bg-supreme-900 border border-supreme-600 rounded-lg text-white focus:border-primary-500 focus:ring-1 focus:ring-primary-500"
                    placeholder="Endereço completo do evento"
                  />
                </div>

                <div>
                  <label className="block text-supreme-300 text-sm font-medium mb-2">
                    Capacidade
                  </label>
                  <input
                    type="number"
                    value={newEventData.capacity}
                    onChange={(e) => setNewEventData(prev => ({ ...prev, capacity: e.target.value }))}
                    className="w-full px-4 py-2 bg-supreme-900 border border-supreme-600 rounded-lg text-white focus:border-primary-500 focus:ring-1 focus:ring-primary-500"
                    placeholder="100"
                  />
                </div>

                <div>
                  <label className="block text-supreme-300 text-sm font-medium mb-2">
                    Preço do Ingresso (R$)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    value={newEventData.ticketPrice}
                    onChange={(e) => setNewEventData(prev => ({ ...prev, ticketPrice: e.target.value }))}
                    className="w-full px-4 py-2 bg-supreme-900 border border-supreme-600 rounded-lg text-white focus:border-primary-500 focus:ring-1 focus:ring-primary-500"
                    placeholder="0,00"
                  />
                </div>

                <div>
                  <label className="block text-supreme-300 text-sm font-medium mb-2">
                    Categoria
                  </label>
                  <select
                    value={newEventData.category}
                    onChange={(e) => setNewEventData(prev => ({ ...prev, category: e.target.value }))}
                    className="w-full px-4 py-2 bg-supreme-900 border border-supreme-600 rounded-lg text-white focus:border-primary-500 focus:ring-1 focus:ring-primary-500"
                  >
                    {categories.slice(1).map(category => (
                      <option key={category.id} value={category.id}>{category.name}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-supreme-300 text-sm font-medium mb-2">
                    Organizador
                  </label>
                  <input
                    type="text"
                    value={newEventData.organizer}
                    onChange={(e) => setNewEventData(prev => ({ ...prev, organizer: e.target.value }))}
                    className="w-full px-4 py-2 bg-supreme-900 border border-supreme-600 rounded-lg text-white focus:border-primary-500 focus:ring-1 focus:ring-primary-500"
                    placeholder="Nome do organizador"
                  />
                </div>
              </div>
            </div>

            <div className="flex justify-end space-x-3 p-6 border-t border-supreme-700">
              <button
                onClick={() => setShowCreateModal(false)}
                className="py-2 px-4 bg-supreme-700 text-white rounded-lg hover:bg-supreme-600 transition-colors"
              >
                Cancelar
              </button>
              <button
                onClick={createEvent}
                disabled={!newEventData.name || !newEventData.startDate || !newEventData.location}
                className="py-2 px-4 bg-primary-600 text-white rounded-lg hover:bg-primary-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
              >
                Criar Evento
              </button>
            </div>
          </motion.div>
        </div>
      )}

      {/* Event Details Modal */}
      {showDetailsModal && selectedEvent && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-supreme-800 rounded-2xl w-full max-w-4xl max-h-[90vh] overflow-hidden border border-supreme-700"
          >
            <div className="flex items-center justify-between p-6 border-b border-supreme-700">
              <div>
                <h3 className="text-xl font-bold text-white">{selectedEvent.name}</h3>
                <span className={`inline-block px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(selectedEvent.status)} mt-2`}>
                  {getStatusText(selectedEvent.status)}
                </span>
              </div>
              <button
                onClick={() => setShowDetailsModal(false)}
                className="text-supreme-400 hover:text-white"
              >
                <XMarkIcon className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto max-h-[calc(90vh-200px)]">
              <div className="grid md:grid-cols-2 gap-6">
                {/* Left Column */}
                <div className="space-y-4">
                  <div>
                    <h4 className="text-white font-medium mb-2">Descrição</h4>
                    <p className="text-supreme-300 text-sm">{selectedEvent.description}</p>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <h4 className="text-white font-medium mb-2">Data de Início</h4>
                      <p className="text-supreme-300 text-sm">
                        {new Date(selectedEvent.startDate).toLocaleString('pt-BR')}
                      </p>
                    </div>
                    <div>
                      <h4 className="text-white font-medium mb-2">Data de Término</h4>
                      <p className="text-supreme-300 text-sm">
                        {new Date(selectedEvent.endDate).toLocaleString('pt-BR')}
                      </p>
                    </div>
                  </div>

                  <div>
                    <h4 className="text-white font-medium mb-2">Local</h4>
                    <p className="text-supreme-300 text-sm">{selectedEvent.location}</p>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <h4 className="text-white font-medium mb-2">Organizador</h4>
                      <p className="text-supreme-300 text-sm">{selectedEvent.organizer}</p>
                    </div>
                    <div>
                      <h4 className="text-white font-medium mb-2">Categoria</h4>
                      <p className="text-supreme-300 text-sm capitalize">{selectedEvent.category}</p>
                    </div>
                  </div>
                </div>

                {/* Right Column - Stats */}
                <div className="space-y-4">
                  <div className="bg-supreme-900/50 rounded-lg p-4">
                    <h4 className="text-white font-medium mb-4">Estatísticas</h4>
                    
                    <div className="space-y-3">
                      <div className="flex justify-between">
                        <span className="text-supreme-300">Capacidade:</span>
                        <span className="text-white font-medium">{selectedEvent.capacity}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-supreme-300">Ingressos Vendidos:</span>
                        <span className="text-primary-400 font-medium">{selectedEvent.ticketsSold}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-supreme-300">Disponíveis:</span>
                        <span className="text-green-400 font-medium">{selectedEvent.capacity - selectedEvent.ticketsSold}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-supreme-300">Preço Unitário:</span>
                        <span className="text-white font-medium">R$ {selectedEvent.ticketPrice.toFixed(2)}</span>
                      </div>
                      <div className="flex justify-between pt-2 border-t border-supreme-700">
                        <span className="text-supreme-300">Receita Total:</span>
                        <span className="text-primary-400 font-bold text-lg">R$ {selectedEvent.revenue.toLocaleString('pt-BR')}</span>
                      </div>
                    </div>

                    <div className="mt-4">
                      <div className="flex justify-between items-center mb-2">
                        <span className="text-supreme-300 text-sm">Ocupação</span>
                        <span className={`text-sm font-medium ${getOccupancyColor(getOccupancyPercentage(selectedEvent.ticketsSold, selectedEvent.capacity))}`}>
                          {getOccupancyPercentage(selectedEvent.ticketsSold, selectedEvent.capacity)}%
                        </span>
                      </div>
                      <div className="w-full bg-supreme-700 rounded-full h-3">
                        <div 
                          className="bg-gradient-to-r from-primary-500 to-purple-500 h-3 rounded-full transition-all duration-300"
                          style={{ width: `${getOccupancyPercentage(selectedEvent.ticketsSold, selectedEvent.capacity)}%` }}
                        />
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <button className="py-2 px-4 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors text-sm flex items-center justify-center space-x-2">
                      <ChartBarIcon className="w-4 h-4" />
                      <span>Relatórios</span>
                    </button>
                    <button className="py-2 px-4 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors text-sm flex items-center justify-center space-x-2">
                      <TicketIcon className="w-4 h-4" />
                      <span>Vendas</span>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </div>
  )
}

export default EventosPage