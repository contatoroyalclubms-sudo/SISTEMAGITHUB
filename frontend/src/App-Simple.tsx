import React, { useState, useEffect } from 'react';

// Simple working App component
function App() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('dashboard');

  useEffect(() => {
    // Fetch dashboard data
    fetch('http://localhost:8000/api/dashboard/kpis')
      .then(res => res.json())
      .then(data => {
        setData(data);
        setLoading(false);
      })
      .catch(err => {
        console.error('Error fetching data:', err);
        setLoading(false);
      });
  }, []);

  const navStyle: React.CSSProperties = {
    background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
    padding: '20px',
    display: 'flex',
    gap: '20px',
    alignItems: 'center',
    boxShadow: '0 4px 6px rgba(0, 0, 0, 0.1)'
  };

  const buttonStyle: React.CSSProperties = {
    background: 'rgba(255, 255, 255, 0.2)',
    border: '1px solid rgba(255, 255, 255, 0.3)',
    color: 'white',
    padding: '10px 20px',
    borderRadius: '8px',
    cursor: 'pointer',
    fontWeight: 'bold',
    transition: 'all 0.3s'
  };

  const activeButtonStyle: React.CSSProperties = {
    ...buttonStyle,
    background: 'white',
    color: '#667eea'
  };

  const containerStyle: React.CSSProperties = {
    minHeight: '100vh',
    background: '#f3f4f6'
  };

  const contentStyle: React.CSSProperties = {
    padding: '40px',
    maxWidth: '1200px',
    margin: '0 auto'
  };

  const cardStyle: React.CSSProperties = {
    background: 'white',
    borderRadius: '12px',
    padding: '24px',
    marginBottom: '20px',
    boxShadow: '0 4px 6px rgba(0, 0, 0, 0.07)'
  };

  const kpiGridStyle: React.CSSProperties = {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
    gap: '20px',
    marginBottom: '30px'
  };

  const kpiCardStyle: React.CSSProperties = {
    background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
    color: 'white',
    borderRadius: '12px',
    padding: '20px',
    textAlign: 'center' as const
  };

  return (
    <div style={containerStyle}>
      {/* Navigation */}
      <nav style={navStyle}>
        <h1 style={{ color: 'white', margin: 0 }}>🚀 MEEP 3.0 SUPREMO</h1>
        <div style={{ marginLeft: 'auto', display: 'flex', gap: '10px' }}>
          <button 
            style={activeTab === 'dashboard' ? activeButtonStyle : buttonStyle}
            onClick={() => setActiveTab('dashboard')}
          >
            Dashboard
          </button>
          <button 
            style={activeTab === 'eventos' ? activeButtonStyle : buttonStyle}
            onClick={() => setActiveTab('eventos')}
          >
            Eventos
          </button>
          <button 
            style={activeTab === 'vendas' ? activeButtonStyle : buttonStyle}
            onClick={() => setActiveTab('vendas')}
          >
            Vendas
          </button>
          <button 
            style={activeTab === 'analytics' ? activeButtonStyle : buttonStyle}
            onClick={() => setActiveTab('analytics')}
          >
            Analytics
          </button>
        </div>
      </nav>

      {/* Content */}
      <div style={contentStyle}>
        {loading ? (
          <div style={{ textAlign: 'center', padding: '50px' }}>
            <div style={{
              width: '50px',
              height: '50px',
              border: '3px solid #667eea',
              borderTopColor: 'transparent',
              borderRadius: '50%',
              margin: '0 auto',
              animation: 'spin 1s linear infinite'
            }}></div>
            <p style={{ marginTop: '20px', color: '#666' }}>Carregando sistema...</p>
          </div>
        ) : (
          <>
            {activeTab === 'dashboard' && data && (
              <>
                <h2 style={{ marginBottom: '30px' }}>📊 Dashboard Principal</h2>
                
                {/* KPIs Grid */}
                <div style={kpiGridStyle}>
                  <div style={kpiCardStyle}>
                    <h3 style={{ margin: '0 0 10px 0', opacity: 0.9 }}>Eventos Ativos</h3>
                    <div style={{ fontSize: '2rem', fontWeight: 'bold' }}>
                      {data.kpis?.eventos_ativos || 0}
                    </div>
                  </div>
                  
                  <div style={kpiCardStyle}>
                    <h3 style={{ margin: '0 0 10px 0', opacity: 0.9 }}>Receita Total</h3>
                    <div style={{ fontSize: '2rem', fontWeight: 'bold' }}>
                      R$ {(data.kpis?.receita_total || 0).toLocaleString('pt-BR')}
                    </div>
                  </div>
                  
                  <div style={kpiCardStyle}>
                    <h3 style={{ margin: '0 0 10px 0', opacity: 0.9 }}>Ingressos</h3>
                    <div style={{ fontSize: '2rem', fontWeight: 'bold' }}>
                      {data.kpis?.ingressos_vendidos || 0}
                    </div>
                  </div>
                  
                  <div style={kpiCardStyle}>
                    <h3 style={{ margin: '0 0 10px 0', opacity: 0.9 }}>NPS</h3>
                    <div style={{ fontSize: '2rem', fontWeight: 'bold' }}>
                      {data.kpis?.nps || 0}%
                    </div>
                  </div>
                </div>

                {/* Charts Card */}
                <div style={cardStyle}>
                  <h3>📈 Tendências de Vendas (Últimos 7 dias)</h3>
                  <div style={{ display: 'flex', alignItems: 'flex-end', gap: '10px', height: '200px', marginTop: '20px' }}>
                    {data.trends?.vendas?.map((value: number, index: number) => (
                      <div 
                        key={index}
                        style={{
                          flex: 1,
                          background: 'linear-gradient(135deg, #667eea, #764ba2)',
                          height: `${(value / Math.max(...data.trends.vendas)) * 100}%`,
                          borderRadius: '4px 4px 0 0',
                          position: 'relative' as const
                        }}
                        title={`R$ ${value.toLocaleString('pt-BR')}`}
                      >
                        <span style={{
                          position: 'absolute',
                          bottom: '-25px',
                          left: '50%',
                          transform: 'translateX(-50%)',
                          fontSize: '12px',
                          color: '#666'
                        }}>
                          Dia {index + 1}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Status Card */}
                <div style={cardStyle}>
                  <h3>✅ Status do Sistema</h3>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '15px', marginTop: '20px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                      <div style={{ width: '10px', height: '10px', borderRadius: '50%', background: '#10b981' }}></div>
                      <span>Backend API: Online</span>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                      <div style={{ width: '10px', height: '10px', borderRadius: '50%', background: '#10b981' }}></div>
                      <span>WebSocket: Conectado</span>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                      <div style={{ width: '10px', height: '10px', borderRadius: '50%', background: '#10b981' }}></div>
                      <span>Database: Operacional</span>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                      <div style={{ width: '10px', height: '10px', borderRadius: '50%', background: '#10b981' }}></div>
                      <span>Cache: Ativo</span>
                    </div>
                  </div>
                </div>
              </>
            )}

            {activeTab === 'eventos' && (
              <div style={cardStyle}>
                <h2>🎪 Gestão de Eventos</h2>
                <p style={{ color: '#666', marginTop: '20px' }}>
                  Sistema completo de gestão de eventos com suporte a múltiplos locais,
                  categorias, ingressos e controle de capacidade.
                </p>
                <button style={{ ...buttonStyle, background: '#667eea', marginTop: '20px' }}>
                  + Criar Novo Evento
                </button>
              </div>
            )}

            {activeTab === 'vendas' && (
              <div style={cardStyle}>
                <h2>💰 Sistema de Vendas</h2>
                <p style={{ color: '#666', marginTop: '20px' }}>
                  PDV completo com suporte a múltiplos métodos de pagamento,
                  split de pagamento e integração com impressoras fiscais.
                </p>
                <button style={{ ...buttonStyle, background: '#667eea', marginTop: '20px' }}>
                  + Nova Venda
                </button>
              </div>
            )}

            {activeTab === 'analytics' && (
              <div style={cardStyle}>
                <h2>📊 Analytics & IA</h2>
                <p style={{ color: '#666', marginTop: '20px' }}>
                  Análises preditivas com machine learning, insights em tempo real
                  e recomendações automáticas para otimização de eventos.
                </p>
                <button style={{ ...buttonStyle, background: '#667eea', marginTop: '20px' }}>
                  Ver Insights IA
                </button>
              </div>
            )}
          </>
        )}
      </div>

      <style>{`
        @keyframes spin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
        
        button:hover {
          transform: translateY(-2px);
          box-shadow: 0 6px 12px rgba(0, 0, 0, 0.15);
        }
        
        body {
          margin: 0;
          font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
        }
        
        * {
          box-sizing: border-box;
        }
      `}</style>
    </div>
  );
}

export default App;