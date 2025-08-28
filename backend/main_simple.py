"""
MEEP 3.0 SUPREMO - Backend Simplificado FastAPI
Sistema de Gestão de Eventos Enterprise
"""

from fastapi import FastAPI, WebSocket, WebSocketDisconnect, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from datetime import datetime, timedelta
import random
import json
from typing import List, Dict, Any
import asyncio

# Criar aplicação FastAPI
app = FastAPI(
    title="MEEP 3.0 SUPREMO API",
    description="Sistema de Gestão de Eventos Next-Gen",
    version="3.0.0",
    docs_url="/docs",
    redoc_url="/redoc"
)

# Configurar CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Store WebSocket connections
active_connections: List[WebSocket] = []

# Dados mockados em memória
eventos_db = [
    {
        "id": 1,
        "nome": "Rock in Rio 2024",
        "data": "2024-09-15",
        "local": "Parque Olímpico",
        "capacidade": 100000,
        "vendidos": 85000,
        "receita": 42500000,
        "status": "ativo"
    },
    {
        "id": 2,
        "nome": "Lollapalooza Brasil",
        "data": "2024-03-22",
        "local": "Autódromo de Interlagos",
        "capacidade": 80000,
        "vendidos": 78000,
        "receita": 31200000,
        "status": "ativo"
    },
    {
        "id": 3,
        "nome": "Tomorrowland Brasil",
        "data": "2024-10-12",
        "local": "Parque Maeda",
        "capacidade": 60000,
        "vendidos": 45000,
        "receita": 22500000,
        "status": "planejado"
    }
]

vendas_db = []
for i in range(100):
    vendas_db.append({
        "id": i + 1,
        "evento_id": random.choice([1, 2, 3]),
        "data": datetime.now() - timedelta(days=random.randint(0, 30)),
        "valor": random.uniform(100, 500),
        "quantidade": random.randint(1, 5),
        "status": random.choice(["confirmado", "pendente", "cancelado"]),
        "cliente": f"Cliente {i + 1}",
        "metodo_pagamento": random.choice(["pix", "credito", "debito", "boleto"])
    })

# Rotas principais

@app.get("/")
async def root():
    return {
        "name": "MEEP 3.0 SUPREMO",
        "version": "3.0.0",
        "status": "online",
        "timestamp": datetime.now().isoformat()
    }

@app.get("/api/health")
async def health():
    return {
        "status": "healthy",
        "uptime": "100%",
        "response_time": "5ms",
        "database": "connected",
        "cache": "connected"
    }

@app.get("/api/dashboard/kpis")
async def dashboard_kpis():
    """Retorna KPIs para o dashboard"""
    total_vendas = sum(v["valor"] for v in vendas_db if v["status"] == "confirmado")
    total_ingressos = sum(v["quantidade"] for v in vendas_db if v["status"] == "confirmado")
    
    return {
        "kpis": {
            "eventos_ativos": len([e for e in eventos_db if e["status"] == "ativo"]),
            "receita_total": total_vendas,
            "ingressos_vendidos": total_ingressos,
            "taxa_ocupacao": 85.5,
            "ticket_medio": total_vendas / total_ingressos if total_ingressos > 0 else 0,
            "nps": 92,
            "crescimento_mensal": 23.5,
            "participantes_esperados": sum(e["vendidos"] for e in eventos_db)
        },
        "trends": {
            "vendas": [random.randint(10000, 50000) for _ in range(7)],
            "publico": [random.randint(1000, 5000) for _ in range(7)],
            "receita": [random.randint(100000, 500000) for _ in range(7)]
        }
    }

@app.get("/api/events")
async def get_events():
    """Lista todos os eventos"""
    return {"events": eventos_db}

@app.get("/api/events/{event_id}")
async def get_event(event_id: int):
    """Busca evento por ID"""
    event = next((e for e in eventos_db if e["id"] == event_id), None)
    if not event:
        raise HTTPException(status_code=404, detail="Evento não encontrado")
    return event

@app.post("/api/events")
async def create_event(event: Dict[str, Any]):
    """Cria novo evento"""
    new_event = {
        "id": len(eventos_db) + 1,
        **event,
        "status": "planejado",
        "vendidos": 0,
        "receita": 0
    }
    eventos_db.append(new_event)
    
    # Broadcast para WebSocket
    await broadcast_update({"type": "event_created", "data": new_event})
    
    return new_event

@app.get("/api/sales")
async def get_sales(limit: int = 100):
    """Lista vendas recentes"""
    return {"sales": vendas_db[:limit]}

@app.post("/api/sales")
async def create_sale(sale: Dict[str, Any]):
    """Registra nova venda"""
    new_sale = {
        "id": len(vendas_db) + 1,
        "data": datetime.now().isoformat(),
        **sale,
        "status": "pendente"
    }
    vendas_db.append(new_sale)
    
    # Broadcast para WebSocket
    await broadcast_update({"type": "sale_created", "data": new_sale})
    
    return new_sale

@app.get("/api/analytics/sales")
async def sales_analytics():
    """Analytics de vendas"""
    return {
        "total": len(vendas_db),
        "confirmed": len([v for v in vendas_db if v["status"] == "confirmado"]),
        "revenue": sum(v["valor"] for v in vendas_db if v["status"] == "confirmado"),
        "average_ticket": sum(v["valor"] for v in vendas_db) / len(vendas_db) if vendas_db else 0,
        "by_payment": {
            "pix": len([v for v in vendas_db if v["metodo_pagamento"] == "pix"]),
            "credito": len([v for v in vendas_db if v["metodo_pagamento"] == "credito"]),
            "debito": len([v for v in vendas_db if v["metodo_pagamento"] == "debito"]),
            "boleto": len([v for v in vendas_db if v["metodo_pagamento"] == "boleto"])
        },
        "hourly": [random.randint(10, 100) for _ in range(24)],
        "daily": [random.randint(100, 1000) for _ in range(30)]
    }

@app.get("/api/ai/insights")
async def ai_insights():
    """Insights de IA (mockado)"""
    return {
        "predictions": {
            "next_month_sales": random.randint(50000, 150000),
            "best_event_date": "2024-12-15",
            "optimal_ticket_price": 250.00,
            "demand_forecast": "high",
            "confidence": 0.85
        },
        "recommendations": [
            "Aumentar preço dos ingressos VIP em 15%",
            "Criar promoção para vendas antecipadas",
            "Focar marketing em público 25-35 anos",
            "Adicionar mais pontos de venda de bebidas",
            "Implementar sistema de cashless para pagamentos"
        ],
        "anomalies": [
            "Pico incomum de vendas às 3h da manhã",
            "Taxa de cancelamento 2x maior que a média",
            "Concentração de vendas em região específica"
        ]
    }

# WebSocket para real-time updates
@app.websocket("/ws")
async def websocket_endpoint(websocket: WebSocket):
    await websocket.accept()
    active_connections.append(websocket)
    
    try:
        # Enviar mensagem inicial
        await websocket.send_json({
            "type": "connection",
            "message": "Conectado ao MEEP 3.0 WebSocket",
            "timestamp": datetime.now().isoformat()
        })
        
        # Manter conexão viva
        while True:
            # Aguardar mensagens do cliente
            data = await websocket.receive_text()
            
            # Echo back
            await websocket.send_json({
                "type": "echo",
                "data": data,
                "timestamp": datetime.now().isoformat()
            })
            
    except WebSocketDisconnect:
        active_connections.remove(websocket)
    except Exception as e:
        print(f"WebSocket error: {e}")
        if websocket in active_connections:
            active_connections.remove(websocket)

async def broadcast_update(message: Dict[str, Any]):
    """Broadcast updates para todos os clientes conectados"""
    for connection in active_connections:
        try:
            await connection.send_json(message)
        except:
            pass

# Simular updates em tempo real
async def generate_realtime_updates():
    """Gera updates simulados para demonstração"""
    while True:
        await asyncio.sleep(10)  # A cada 10 segundos
        
        # Simular nova venda
        if random.random() > 0.5:
            fake_sale = {
                "type": "new_sale",
                "data": {
                    "id": random.randint(1000, 9999),
                    "valor": random.uniform(100, 500),
                    "evento": random.choice(["Rock in Rio", "Lollapalooza", "Tomorrowland"]),
                    "timestamp": datetime.now().isoformat()
                }
            }
            await broadcast_update(fake_sale)

@app.on_event("startup")
async def startup_event():
    """Inicialização do sistema"""
    print("=" * 60)
    print("  MEEP 3.0 SUPREMO - BACKEND INICIADO COM SUCESSO!")
    print("=" * 60)
    print("  API Docs: http://localhost:8000/docs")
    print("  WebSocket: ws://localhost:8000/ws")
    print("  Health: http://localhost:8000/api/health")
    print("=" * 60)
    
    # Iniciar gerador de updates
    asyncio.create_task(generate_realtime_updates())

@app.on_event("shutdown")
async def shutdown_event():
    """Desligamento do sistema"""
    print("Sistema MEEP 3.0 desligando...")

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)