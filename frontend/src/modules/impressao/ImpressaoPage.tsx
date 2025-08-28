import React, { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import {
  PrinterIcon,
  DocumentTextIcon,
  CheckCircleIcon,
  ExclamationTriangleIcon,
  XCircleIcon,
  CogIcon,
  SignalIcon,
  DocumentIcon,
  ClockIcon,
  ArrowPathIcon,
  WifiIcon,
  BoltIcon
} from '@heroicons/react/24/outline'

interface Printer {
  id: string
  name: string
  model: string
  connection: 'USB' | 'Serial' | 'Network' | 'Bluetooth'
  port: string
  status: 'connected' | 'disconnected' | 'error' | 'printing'
  lastPrint?: string
  totalPrints: number
  paperStatus: 'ok' | 'low' | 'empty'
  fiscalNumber?: string
}

interface PrintJob {
  id: string
  type: 'cupom_fiscal' | 'nfe' | 'sat' | 'relatorio'
  document: string
  status: 'pending' | 'printing' | 'completed' | 'error'
  timestamp: string
  printer: string
  total?: number
  customer?: string
  error?: string
}

const mockPrinters: Printer[] = [
  {
    id: '1',
    name: 'Impressora Fiscal Principal',
    model: 'Bematech MP-4200 TH',
    connection: 'Serial',
    port: 'COM3',
    status: 'connected',
    lastPrint: '2024-08-27T14:25:00Z',
    totalPrints: 1543,
    paperStatus: 'ok',
    fiscalNumber: '123456789'
  },
  {
    id: '2',
    name: 'Impressora Fiscal Backup',
    model: 'Elgin i9',
    connection: 'USB',
    port: 'USB001',
    status: 'connected',
    lastPrint: '2024-08-27T12:15:00Z',
    totalPrints: 856,
    paperStatus: 'low',
    fiscalNumber: '987654321'
  },
  {
    id: '3',
    name: 'Impressora SAT',
    model: 'Epson TM-T20X',
    connection: 'Network',
    port: '192.168.1.100:9100',
    status: 'error',
    lastPrint: '2024-08-26T18:30:00Z',
    totalPrints: 234,
    paperStatus: 'empty',
    fiscalNumber: '456789123'
  }
]

const mockPrintJobs: PrintJob[] = [
  {
    id: '1',
    type: 'cupom_fiscal',
    document: 'CF001234',
    status: 'completed',
    timestamp: '2024-08-27T14:25:00Z',
    printer: 'Bematech MP-4200 TH',
    total: 63.90,
    customer: 'João Silva'
  },
  {
    id: '2',
    type: 'nfe',
    document: 'NFe-35240812345678901234550010000000123456789012',
    status: 'printing',
    timestamp: '2024-08-27T14:20:00Z',
    printer: 'Bematech MP-4200 TH',
    total: 125.50,
    customer: 'Maria Santos'
  },
  {
    id: '3',
    type: 'sat',
    document: 'SAT001456',
    status: 'pending',
    timestamp: '2024-08-27T14:18:00Z',
    printer: 'Epson TM-T20X',
    total: 45.30,
    customer: 'Carlos Oliveira'
  },
  {
    id: '4',
    type: 'cupom_fiscal',
    document: 'CF001235',
    status: 'error',
    timestamp: '2024-08-27T14:15:00Z',
    printer: 'Elgin i9',
    total: 28.70,
    customer: 'Ana Costa',
    error: 'Papel insuficiente'
  }
]

const ImpressaoPage: React.FC = () => {
  const [printers, setPrinters] = useState<Printer[]>(mockPrinters)
  const [printJobs, setPrintJobs] = useState<PrintJob[]>(mockPrintJobs)
  const [selectedPrinter, setSelectedPrinter] = useState<Printer | null>(null)
  const [showConfig, setShowConfig] = useState(false)
  const [testPrinting, setTestPrinting] = useState<string | null>(null)

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'connected': return 'text-green-500'
      case 'disconnected': return 'text-supreme-400'
      case 'error': return 'text-red-500'
      case 'printing': return 'text-blue-500'
      default: return 'text-supreme-400'
    }
  }

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'connected': return CheckCircleIcon
      case 'disconnected': return XCircleIcon
      case 'error': return ExclamationTriangleIcon
      case 'printing': return ArrowPathIcon
      default: return XCircleIcon
    }
  }

  const getJobStatusColor = (status: string) => {
    switch (status) {
      case 'completed': return 'bg-green-100/10 text-green-500'
      case 'printing': return 'bg-blue-100/10 text-blue-500'
      case 'pending': return 'bg-yellow-100/10 text-yellow-500'
      case 'error': return 'bg-red-100/10 text-red-500'
      default: return 'bg-supreme-100/10 text-supreme-500'
    }
  }

  const getPaperStatusColor = (status: string) => {
    switch (status) {
      case 'ok': return 'text-green-500'
      case 'low': return 'text-yellow-500'
      case 'empty': return 'text-red-500'
      default: return 'text-supreme-400'
    }
  }

  const getConnectionIcon = (connection: string) => {
    switch (connection) {
      case 'USB': return BoltIcon
      case 'Serial': return SignalIcon
      case 'Network': return WifiIcon
      case 'Bluetooth': return SignalIcon
      default: return SignalIcon
    }
  }

  const testPrint = async (printerId: string) => {
    setTestPrinting(printerId)
    
    try {
      // Simular teste de impressão
      await new Promise(resolve => setTimeout(resolve, 3000))
      
      const newJob: PrintJob = {
        id: Date.now().toString(),
        type: 'cupom_fiscal',
        document: `TESTE-${Date.now()}`,
        status: 'completed',
        timestamp: new Date().toISOString(),
        printer: printers.find(p => p.id === printerId)?.name || 'Desconhecida',
        total: 0.01,
        customer: 'TESTE'
      }

      setPrintJobs(current => [newJob, ...current])
      
      // Atualizar contador da impressora
      setPrinters(current => 
        current.map(printer => 
          printer.id === printerId 
            ? { ...printer, totalPrints: printer.totalPrints + 1, lastPrint: new Date().toISOString() }
            : printer
        )
      )

      alert('✅ Teste de impressão realizado com sucesso!')
      
    } catch (error) {
      console.error('Erro no teste de impressão:', error)
      alert('❌ Erro no teste de impressão')
    } finally {
      setTestPrinting(null)
    }
  }

  const reconnectPrinter = async (printerId: string) => {
    setPrinters(current =>
      current.map(printer =>
        printer.id === printerId
          ? { ...printer, status: 'connected' }
          : printer
      )
    )
    
    alert('🔌 Impressora reconectada!')
  }

  const retryPrintJob = async (jobId: string) => {
    setPrintJobs(current =>
      current.map(job =>
        job.id === jobId
          ? { ...job, status: 'printing' }
          : job
      )
    )

    // Simular reprocessamento
    setTimeout(() => {
      setPrintJobs(current =>
        current.map(job =>
          job.id === jobId
            ? { ...job, status: 'completed' }
            : job
        )
      )
      alert('✅ Documento reimpresso com sucesso!')
    }, 2000)
  }

  const connectedPrinters = printers.filter(p => p.status === 'connected').length
  const errorPrinters = printers.filter(p => p.status === 'error').length
  const todayJobs = printJobs.filter(job => {
    const today = new Date().toDateString()
    return new Date(job.timestamp).toDateString() === today
  }).length
  const pendingJobs = printJobs.filter(job => job.status === 'pending' || job.status === 'printing').length

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-white">Sistema de Impressão Fiscal</h1>
          <p className="text-supreme-400 mt-1">
            Gerenciamento de impressoras fiscais e documentos
          </p>
        </div>
        
        <div className="flex items-center space-x-3">
          <button
            onClick={() => setShowConfig(true)}
            className="btn-outline"
          >
            <CogIcon className="w-4 h-4 mr-2" />
            Configurações
          </button>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <div className="bg-supreme-800/50 backdrop-blur-xl rounded-2xl p-6 border border-supreme-700/50">
          <div className="flex items-center space-x-3">
            <div className="p-3 bg-green-600/20 rounded-xl">
              <PrinterIcon className="w-6 h-6 text-green-500" />
            </div>
            <div>
              <p className="text-supreme-400 text-sm">Impressoras Ativas</p>
              <p className="text-2xl font-bold text-white">{connectedPrinters}</p>
            </div>
          </div>
        </div>

        <div className="bg-supreme-800/50 backdrop-blur-xl rounded-2xl p-6 border border-supreme-700/50">
          <div className="flex items-center space-x-3">
            <div className="p-3 bg-red-600/20 rounded-xl">
              <ExclamationTriangleIcon className="w-6 h-6 text-red-500" />
            </div>
            <div>
              <p className="text-supreme-400 text-sm">Com Problemas</p>
              <p className="text-2xl font-bold text-white">{errorPrinters}</p>
            </div>
          </div>
        </div>

        <div className="bg-supreme-800/50 backdrop-blur-xl rounded-2xl p-6 border border-supreme-700/50">
          <div className="flex items-center space-x-3">
            <div className="p-3 bg-blue-600/20 rounded-xl">
              <DocumentTextIcon className="w-6 h-6 text-blue-500" />
            </div>
            <div>
              <p className="text-supreme-400 text-sm">Impressões Hoje</p>
              <p className="text-2xl font-bold text-white">{todayJobs}</p>
            </div>
          </div>
        </div>

        <div className="bg-supreme-800/50 backdrop-blur-xl rounded-2xl p-6 border border-supreme-700/50">
          <div className="flex items-center space-x-3">
            <div className="p-3 bg-yellow-600/20 rounded-xl">
              <ClockIcon className="w-6 h-6 text-yellow-500" />
            </div>
            <div>
              <p className="text-supreme-400 text-sm">Na Fila</p>
              <p className="text-2xl font-bold text-white">{pendingJobs}</p>
            </div>
          </div>
        </div>
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        {/* Printers Panel */}
        <div className="bg-supreme-800/50 backdrop-blur-xl rounded-2xl border border-supreme-700/50">
          <div className="p-6 border-b border-supreme-700/50">
            <h2 className="text-xl font-bold text-white">Impressoras Configuradas</h2>
          </div>

          <div className="p-6 space-y-4">
            {printers.map((printer) => {
              const StatusIcon = getStatusIcon(printer.status)
              const ConnectionIcon = getConnectionIcon(printer.connection)
              
              return (
                <motion.div
                  key={printer.id}
                  className="bg-supreme-900/30 rounded-xl p-4 border border-supreme-700/30"
                >
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center space-x-3">
                      <div className="p-2 bg-supreme-800 rounded-lg">
                        <PrinterIcon className="w-5 h-5 text-supreme-300" />
                      </div>
                      <div>
                        <h3 className="text-white font-medium">{printer.name}</h3>
                        <p className="text-supreme-400 text-sm">{printer.model}</p>
                      </div>
                    </div>
                    <div className="flex items-center space-x-2">
                      <StatusIcon className={`w-5 h-5 ${getStatusColor(printer.status)}`} />
                      <span className={`text-sm ${getStatusColor(printer.status)}`}>
                        {printer.status === 'connected' ? 'Conectada' :
                         printer.status === 'disconnected' ? 'Desconectada' :
                         printer.status === 'error' ? 'Erro' : 'Imprimindo'}
                      </span>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4 mb-4">
                    <div className="flex items-center space-x-2">
                      <ConnectionIcon className="w-4 h-4 text-supreme-400" />
                      <span className="text-supreme-300 text-sm">{printer.connection}: {printer.port}</span>
                    </div>
                    <div className="flex items-center space-x-2">
                      <DocumentIcon className="w-4 h-4 text-supreme-400" />
                      <span className="text-supreme-300 text-sm">{printer.totalPrints} impressões</span>
                    </div>
                  </div>

                  <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center space-x-4">
                      <div className="text-sm">
                        <span className="text-supreme-400">Papel: </span>
                        <span className={getPaperStatusColor(printer.paperStatus)}>
                          {printer.paperStatus === 'ok' ? 'OK' :
                           printer.paperStatus === 'low' ? 'Baixo' : 'Vazio'}
                        </span>
                      </div>
                      {printer.fiscalNumber && (
                        <div className="text-sm">
                          <span className="text-supreme-400">Fiscal: </span>
                          <span className="text-primary-400">{printer.fiscalNumber}</span>
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center space-x-2">
                    {printer.status === 'connected' && (
                      <button
                        onClick={() => testPrint(printer.id)}
                        disabled={testPrinting === printer.id}
                        className="text-sm px-3 py-1 bg-primary-600 text-white rounded hover:bg-primary-700 disabled:opacity-50 flex items-center space-x-1"
                      >
                        {testPrinting === printer.id ? (
                          <>
                            <ArrowPathIcon className="w-3 h-3 animate-spin" />
                            <span>Testando...</span>
                          </>
                        ) : (
                          <>
                            <PrinterIcon className="w-3 h-3" />
                            <span>Teste</span>
                          </>
                        )}
                      </button>
                    )}
                    
                    {printer.status !== 'connected' && (
                      <button
                        onClick={() => reconnectPrinter(printer.id)}
                        className="text-sm px-3 py-1 bg-green-600 text-white rounded hover:bg-green-700 flex items-center space-x-1"
                      >
                        <ArrowPathIcon className="w-3 h-3" />
                        <span>Reconectar</span>
                      </button>
                    )}
                    
                    <button
                      onClick={() => setSelectedPrinter(printer)}
                      className="text-sm px-3 py-1 bg-supreme-600 text-white rounded hover:bg-supreme-500 flex items-center space-x-1"
                    >
                      <CogIcon className="w-3 h-3" />
                      <span>Config</span>
                    </button>
                  </div>
                </motion.div>
              )
            })}
          </div>
        </div>

        {/* Print Jobs Panel */}
        <div className="bg-supreme-800/50 backdrop-blur-xl rounded-2xl border border-supreme-700/50">
          <div className="p-6 border-b border-supreme-700/50">
            <h2 className="text-xl font-bold text-white">Fila de Impressão</h2>
          </div>

          <div className="p-6">
            <div className="max-h-96 overflow-y-auto space-y-3">
              {printJobs.map((job) => (
                <motion.div
                  key={job.id}
                  className="bg-supreme-900/30 rounded-lg p-4 border border-supreme-700/30"
                >
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center space-x-3">
                      <DocumentTextIcon className="w-5 h-5 text-supreme-300" />
                      <div>
                        <h4 className="text-white font-medium text-sm">{job.document}</h4>
                        <p className="text-supreme-400 text-xs">
                          {job.type === 'cupom_fiscal' ? 'Cupom Fiscal' :
                           job.type === 'nfe' ? 'Nota Fiscal Eletrônica' :
                           job.type === 'sat' ? 'SAT' : 'Relatório'}
                        </p>
                      </div>
                    </div>
                    <span className={`px-2 py-1 rounded-full text-xs font-medium ${getJobStatusColor(job.status)}`}>
                      {job.status === 'completed' ? 'Concluído' :
                       job.status === 'printing' ? 'Imprimindo' :
                       job.status === 'pending' ? 'Pendente' : 'Erro'}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-2 mb-3 text-xs text-supreme-400">
                    <div>Cliente: <span className="text-supreme-200">{job.customer || 'N/A'}</span></div>
                    <div>Total: <span className="text-primary-400">R$ {job.total?.toFixed(2) || '0,00'}</span></div>
                    <div>Impressora: <span className="text-supreme-200">{job.printer}</span></div>
                    <div>Horário: <span className="text-supreme-200">{new Date(job.timestamp).toLocaleTimeString('pt-BR')}</span></div>
                  </div>

                  {job.error && (
                    <div className="mb-3 p-2 bg-red-900/20 border border-red-500/20 rounded text-red-400 text-xs">
                      ⚠️ {job.error}
                    </div>
                  )}

                  <div className="flex items-center justify-end space-x-2">
                    {job.status === 'error' && (
                      <button
                        onClick={() => retryPrintJob(job.id)}
                        className="text-xs px-2 py-1 bg-yellow-600 text-white rounded hover:bg-yellow-700 flex items-center space-x-1"
                      >
                        <ArrowPathIcon className="w-3 h-3" />
                        <span>Tentar Novamente</span>
                      </button>
                    )}
                    
                    {job.status === 'completed' && (
                      <button
                        onClick={() => retryPrintJob(job.id)}
                        className="text-xs px-2 py-1 bg-primary-600 text-white rounded hover:bg-primary-700 flex items-center space-x-1"
                      >
                        <PrinterIcon className="w-3 h-3" />
                        <span>Reimprimir</span>
                      </button>
                    )}
                  </div>
                </motion.div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Configuration Modal */}
      {showConfig && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-supreme-800 rounded-2xl p-6 w-full max-w-2xl border border-supreme-700 max-h-[80vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-xl font-bold text-white">Configurações de Impressão</h3>
              <button
                onClick={() => setShowConfig(false)}
                className="text-supreme-400 hover:text-white"
              >
                <XMarkIcon className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-6">
              {/* Gateway Configuration */}
              <div className="bg-supreme-900/50 rounded-lg p-4">
                <h4 className="text-white font-medium mb-4">Gateway de Comunicação</h4>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-supreme-300 text-sm font-medium mb-2">
                      Porta Gateway
                    </label>
                    <input
                      type="text"
                      defaultValue="8080"
                      className="w-full px-3 py-2 bg-supreme-800 border border-supreme-600 rounded-lg text-white focus:border-primary-500"
                    />
                  </div>
                  <div>
                    <label className="block text-supreme-300 text-sm font-medium mb-2">
                      Timeout (ms)
                    </label>
                    <input
                      type="number"
                      defaultValue="5000"
                      className="w-full px-3 py-2 bg-supreme-800 border border-supreme-600 rounded-lg text-white focus:border-primary-500"
                    />
                  </div>
                </div>
              </div>

              {/* MQTT Configuration */}
              <div className="bg-supreme-900/50 rounded-lg p-4">
                <h4 className="text-white font-medium mb-4">Configuração MQTT</h4>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-supreme-300 text-sm font-medium mb-2">
                      Broker Host
                    </label>
                    <input
                      type="text"
                      defaultValue="localhost"
                      className="w-full px-3 py-2 bg-supreme-800 border border-supreme-600 rounded-lg text-white focus:border-primary-500"
                    />
                  </div>
                  <div>
                    <label className="block text-supreme-300 text-sm font-medium mb-2">
                      Porta
                    </label>
                    <input
                      type="number"
                      defaultValue="1883"
                      className="w-full px-3 py-2 bg-supreme-800 border border-supreme-600 rounded-lg text-white focus:border-primary-500"
                    />
                  </div>
                </div>
              </div>

              {/* Fiscal Settings */}
              <div className="bg-supreme-900/50 rounded-lg p-4">
                <h4 className="text-white font-medium mb-4">Configurações Fiscais</h4>
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-supreme-300">Emissão automática de cupom</span>
                    <button className="relative inline-flex h-6 w-11 items-center rounded-full bg-primary-600">
                      <span className="inline-block h-4 w-4 transform rounded-full bg-white transition translate-x-6" />
                    </button>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-supreme-300">Backup automático</span>
                    <button className="relative inline-flex h-6 w-11 items-center rounded-full bg-primary-600">
                      <span className="inline-block h-4 w-4 transform rounded-full bg-white transition translate-x-6" />
                    </button>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-supreme-300">Log detalhado</span>
                    <button className="relative inline-flex h-6 w-11 items-center rounded-full bg-supreme-600">
                      <span className="inline-block h-4 w-4 transform rounded-full bg-white transition translate-x-1" />
                    </button>
                  </div>
                </div>
              </div>
            </div>

            <div className="flex justify-end space-x-3 mt-6">
              <button
                onClick={() => setShowConfig(false)}
                className="py-2 px-4 bg-supreme-700 text-white rounded-lg hover:bg-supreme-600 transition-colors"
              >
                Cancelar
              </button>
              <button
                onClick={() => {
                  setShowConfig(false)
                  alert('✅ Configurações salvas com sucesso!')
                }}
                className="py-2 px-4 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors"
              >
                Salvar Configurações
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </div>
  )
}

export default ImpressaoPage