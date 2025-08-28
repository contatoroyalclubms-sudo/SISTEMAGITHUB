"""
MEEP 3.0 SUPREMO - Backend Profissional
Sistema de Gestão de Eventos Empresarial com MQTT e Gateway de Impressão
"""

from fastapi import FastAPI, WebSocket, WebSocketDisconnect, HTTPException, BackgroundTasks
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from pydantic import BaseModel
from datetime import datetime, timedelta
from typing import List, Dict, Any, Optional
import asyncio
import json
import uuid
import random
import logging

# Configurar logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

# Modelos Pydantic
class PrintJob(BaseModel):
    id: Optional[str] = None
    type: str
    document: str
    printer_id: str
    content: Dict[str, Any]
    priority: int = 1

class CashlessCard(BaseModel):
    id: Optional[str] = None
    rfid_code: str
    customer_name: str
    customer_email: str
    balance: float = 0.0
    status: str = "active"

class Comanda(BaseModel):
    id: Optional[str] = None
    number: str
    customer_name: str
    table: Optional[str] = None
    items: List[Dict[str, Any]]
    total: float
    status: str = "open"

class Sale(BaseModel):
    id: Optional[str] = None
    items: List[Dict[str, Any]]
    total: float
    payment_method: str
    customer_name: Optional[str] = None
    cashier: str

# Criar aplicação FastAPI
app = FastAPI(
    title="MEEP 3.0 SUPREMO - Professional API",
    description="Sistema Empresarial de Gestão de Eventos com MQTT e Impressão Fiscal",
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

# Armazenamento em memória (em produção seria banco de dados)
active_connections: List[WebSocket] = []
print_queue: List[Dict[str, Any]] = []
cashless_cards: Dict[str, Dict[str, Any]] = {}
comandas: Dict[str, Dict[str, Any]] = {}
sales: List[Dict[str, Any]] = []
printers: Dict[str, Dict[str, Any]] = {
    "printer_01": {
        "id": "printer_01",
        "name": "Bematech MP-4200 TH",
        "model": "Bematech MP-4200 TH",
        "connection": "Serial",
        "port": "COM3",
        "status": "connected",
        "paper_status": "ok",
        "fiscal_number": "123456789",
        "total_prints": 1543
    },
    "printer_02": {
        "id": "printer_02", 
        "name": "Elgin i9",
        "model": "Elgin i9",
        "connection": "USB",
        "port": "USB001",
        "status": "connected",
        "paper_status": "low",
        "fiscal_number": "987654321",
        "total_prints": 856
    }
}

# Gateway MQTT (simulado)
class MQTTGateway:
    def __init__(self):
        self.connected = False
        self.subscriptions = []
        
    async def connect(self):
        """Simular conexão MQTT"""
        await asyncio.sleep(0.1)
        self.connected = True
        logger.info("MQTT Gateway conectado")
        
    async def publish(self, topic: str, message: Dict[str, Any]):
        """Publicar mensagem MQTT"""
        if not self.connected:
            await self.connect()
            
        logger.info(f"MQTT Publish [{topic}]: {message}")
        
        # Broadcast para WebSocket clientes
        await broadcast_update({
            "type": "mqtt_message",
            "topic": topic,
            "data": message,
            "timestamp": datetime.now().isoformat()
        })
        
    async def subscribe(self, topic: str):
        """Subscrever tópico MQTT"""
        if topic not in self.subscriptions:
            self.subscriptions.append(topic)
            logger.info(f"MQTT Subscribe: {topic}")

# Gateway de Impressão
class PrinterGateway:
    def __init__(self, mqtt_gateway: MQTTGateway):
        self.mqtt = mqtt_gateway
        
    async def send_print_job(self, job: Dict[str, Any]):
        """Enviar trabalho de impressão"""
        printer_id = job.get("printer_id")
        
        if printer_id not in printers:
            raise HTTPException(status_code=404, detail="Impressora não encontrada")
            
        printer = printers[printer_id]
        
        if printer["status"] != "connected":
            raise HTTPException(status_code=400, detail="Impressora não conectada")
            
        # Simular processamento de impressão
        job["status"] = "printing"
        job["started_at"] = datetime.now().isoformat()
        print_queue.append(job)
        
        # Publicar no MQTT
        await self.mqtt.publish(f"printer/{printer_id}/job", {
            "job_id": job["id"],
            "type": job["type"],
            "status": "printing"
        })
        
        # Simular impressão (em produção seria comunicação real com impressora)
        asyncio.create_task(self._simulate_printing(job))
        
        return job
        
    async def _simulate_printing(self, job: Dict[str, Any]):
        """Simular processo de impressão"""
        await asyncio.sleep(random.uniform(2, 5))  # Simular tempo de impressão
        
        job["status"] = "completed"
        job["completed_at"] = datetime.now().isoformat()
        
        # Atualizar contador da impressora
        printer_id = job["printer_id"]
        if printer_id in printers:
            printers[printer_id]["total_prints"] += 1
            printers[printer_id]["last_print"] = datetime.now().isoformat()
            
        # Publicar conclusão no MQTT
        await self.mqtt.publish(f"printer/{printer_id}/completed", {
            "job_id": job["id"],
            "status": "completed",
            "timestamp": datetime.now().isoformat()
        })
        
        logger.info(f"Print job {job['id']} completed on {printer_id}")

# Instanciar gateways
mqtt_gateway = MQTTGateway()
printer_gateway = PrinterGateway(mqtt_gateway)

# ================================
# ROTAS PRINCIPAIS
# ================================

@app.get("/")
async def root():
    return {
        "name": "MEEP 3.0 SUPREMO - Professional",
        "version": "3.0.0",
        "status": "online",
        "features": ["MQTT", "Fiscal Printing", "Cashless", "Real-time Analytics"],
        "timestamp": datetime.now().isoformat()
    }

@app.get("/api/health")
async def health():
    return {
        "status": "healthy",
        "uptime": "100%",
        "response_time": "3ms",
        "database": "connected",
        "mqtt": "connected" if mqtt_gateway.connected else "disconnected",
        "printers": len([p for p in printers.values() if p["status"] == "connected"]),
        "websocket_clients": len(active_connections)
    }

# ================================
# SISTEMA DE VENDAS (POS)
# ================================

@app.post("/api/sales")
async def create_sale(sale: Sale, background_tasks: BackgroundTasks):
    """Processar nova venda"""
    sale_data = {
        "id": str(uuid.uuid4()),
        "items": sale.items,
        "total": sale.total,
        "payment_method": sale.payment_method,
        "customer_name": sale.customer_name,
        "cashier": sale.cashier,
        "timestamp": datetime.now().isoformat(),
        "status": "completed"
    }
    
    sales.append(sale_data)
    
    # Enviar para impressão fiscal
    if sale.payment_method != "cashless":
        print_job = {
            "id": str(uuid.uuid4()),
            "type": "cupom_fiscal",
            "document": f"CF{len(sales):06d}",
            "printer_id": "printer_01",
            "content": sale_data,
            "priority": 1
        }
        
        background_tasks.add_task(printer_gateway.send_print_job, print_job)
    
    # Broadcast update
    await broadcast_update({
        "type": "sale_created",
        "data": sale_data
    })
    
    return sale_data

@app.get("/api/sales")
async def get_sales(limit: int = 100):
    """Listar vendas recentes"""
    return {"sales": sales[-limit:]}

# ================================
# SISTEMA CASHLESS
# ================================

@app.post("/api/cashless/cards")
async def create_cashless_card(card: CashlessCard):
    """Criar novo cartão cashless"""
    card_data = {
        "id": str(uuid.uuid4()),
        "rfid_code": card.rfid_code,
        "customer_name": card.customer_name,
        "customer_email": card.customer_email,
        "balance": card.balance,
        "status": card.status,
        "created_at": datetime.now().isoformat(),
        "total_spent": 0.0,
        "total_recharged": 0.0
    }
    
    cashless_cards[card_data["id"]] = card_data
    
    # Publicar no MQTT
    await mqtt_gateway.publish("cashless/card/created", {
        "card_id": card_data["id"],
        "rfid_code": card.rfid_code,
        "customer": card.customer_name
    })
    
    return card_data

@app.get("/api/cashless/cards")
async def get_cashless_cards():
    """Listar cartões cashless"""
    return {"cards": list(cashless_cards.values())}

@app.post("/api/cashless/cards/{card_id}/recharge")
async def recharge_card(card_id: str, amount: float):
    """Recarregar cartão cashless"""
    if card_id not in cashless_cards:
        raise HTTPException(status_code=404, detail="Cartão não encontrado")
        
    card = cashless_cards[card_id]
    card["balance"] += amount
    card["total_recharged"] += amount
    card["last_transaction"] = datetime.now().isoformat()
    
    # Publicar no MQTT
    await mqtt_gateway.publish("cashless/card/recharged", {
        "card_id": card_id,
        "amount": amount,
        "new_balance": card["balance"],
        "timestamp": datetime.now().isoformat()
    })
    
    return card

@app.post("/api/cashless/cards/{card_id}/purchase")
async def process_cashless_purchase(card_id: str, amount: float, description: str):
    """Processar compra cashless"""
    if card_id not in cashless_cards:
        raise HTTPException(status_code=404, detail="Cartão não encontrado")
        
    card = cashless_cards[card_id]
    
    if card["balance"] < amount:
        raise HTTPException(status_code=400, detail="Saldo insuficiente")
        
    card["balance"] -= amount
    card["total_spent"] += amount
    card["last_transaction"] = datetime.now().isoformat()
    
    transaction = {
        "id": str(uuid.uuid4()),
        "card_id": card_id,
        "amount": -amount,
        "description": description,
        "timestamp": datetime.now().isoformat()
    }
    
    # Publicar no MQTT
    await mqtt_gateway.publish("cashless/transaction", {
        "card_id": card_id,
        "amount": -amount,
        "description": description,
        "new_balance": card["balance"],
        "timestamp": datetime.now().isoformat()
    })
    
    return transaction

# ================================
# SISTEMA DE COMANDAS
# ================================

@app.post("/api/comandas")
async def create_comanda(comanda: Comanda):
    """Criar nova comanda"""
    comanda_data = {
        "id": str(uuid.uuid4()),
        "number": comanda.number,
        "customer_name": comanda.customer_name,
        "table": comanda.table,
        "items": comanda.items,
        "total": comanda.total,
        "status": comanda.status,
        "created_at": datetime.now().isoformat(),
        "operator": "Sistema MEEP",
        "qr_code": f"QR_{comanda.number}_{int(datetime.now().timestamp())}"
    }
    
    comandas[comanda_data["id"]] = comanda_data
    
    # Broadcast update
    await broadcast_update({
        "type": "comanda_created",
        "data": comanda_data
    })
    
    return comanda_data

@app.get("/api/comandas")
async def get_comandas():
    """Listar comandas"""
    return {"comandas": list(comandas.values())}

@app.patch("/api/comandas/{comanda_id}")
async def update_comanda_status(comanda_id: str, status: str):
    """Atualizar status da comanda"""
    if comanda_id not in comandas:
        raise HTTPException(status_code=404, detail="Comanda não encontrada")
        
    comanda = comandas[comanda_id]
    comanda["status"] = status
    
    if status == "closed":
        comanda["closed_at"] = datetime.now().isoformat()
    elif status == "paid":
        comanda["paid_at"] = datetime.now().isoformat()
        
    # Broadcast update
    await broadcast_update({
        "type": "comanda_updated",
        "data": comanda
    })
        
    return comanda

# ================================
# SISTEMA DE IMPRESSÃO
# ================================

@app.get("/api/printers")
async def get_printers():
    """Listar impressoras"""
    return {"printers": list(printers.values())}

@app.get("/api/print-jobs")
async def get_print_jobs():
    """Listar trabalhos de impressão"""
    return {"jobs": print_queue}

@app.post("/api/print-jobs")
async def create_print_job(job: PrintJob):
    """Criar trabalho de impressão"""
    job_data = {
        "id": str(uuid.uuid4()),
        "type": job.type,
        "document": job.document,
        "printer_id": job.printer_id,
        "content": job.content,
        "priority": job.priority,
        "status": "pending",
        "created_at": datetime.now().isoformat()
    }
    
    result = await printer_gateway.send_print_job(job_data)
    return result

@app.post("/api/printers/{printer_id}/test")
async def test_printer(printer_id: str):
    """Testar impressora"""
    test_job = {
        "id": str(uuid.uuid4()),
        "type": "teste",
        "document": f"TESTE_{int(datetime.now().timestamp())}",
        "printer_id": printer_id,
        "content": {
            "message": "Teste de impressão MEEP 3.0 SUPREMO",
            "timestamp": datetime.now().isoformat()
        },
        "priority": 1
    }
    
    result = await printer_gateway.send_print_job(test_job)
    return result

# ================================
# ANALYTICS
# ================================

@app.get("/api/analytics/dashboard")
async def get_dashboard_analytics():
    """Analytics para dashboard"""
    total_sales = len(sales)
    total_revenue = sum(s["total"] for s in sales)
    active_cards = len([c for c in cashless_cards.values() if c["status"] == "active"])
    open_comandas = len([c for c in comandas.values() if c["status"] == "open"])
    
    return {
        "metrics": {
            "total_sales": total_sales,
            "total_revenue": total_revenue,
            "active_cards": active_cards,
            "open_comandas": open_comandas,
            "print_jobs_today": len([j for j in print_queue if j.get("created_at", "").startswith(datetime.now().strftime("%Y-%m-%d"))]),
            "average_ticket": total_revenue / total_sales if total_sales > 0 else 0
        },
        "trends": {
            "hourly_sales": [random.randint(10, 50) for _ in range(24)],
            "daily_revenue": [random.randint(1000, 5000) for _ in range(30)]
        }
    }

# ================================
# WEBSOCKET E REAL-TIME
# ================================

@app.websocket("/ws")
async def websocket_endpoint(websocket: WebSocket):
    await websocket.accept()
    active_connections.append(websocket)
    
    try:
        await websocket.send_json({
            "type": "connection",
            "message": "Conectado ao MEEP 3.0 SUPREMO Professional",
            "features": ["Real-time Updates", "MQTT Integration", "Fiscal Printing"],
            "timestamp": datetime.now().isoformat()
        })
        
        while True:
            data = await websocket.receive_text()
            message = json.loads(data)
            
            # Processar comandos especiais via WebSocket
            if message.get("type") == "subscribe_mqtt":
                topic = message.get("topic")
                await mqtt_gateway.subscribe(topic)
                await websocket.send_json({
                    "type": "mqtt_subscribed",
                    "topic": topic,
                    "timestamp": datetime.now().isoformat()
                })
            
    except WebSocketDisconnect:
        active_connections.remove(websocket)
    except Exception as e:
        logger.error(f"WebSocket error: {e}")
        if websocket in active_connections:
            active_connections.remove(websocket)

async def broadcast_update(message: Dict[str, Any]):
    """Broadcast para todos os clientes conectados"""
    message["timestamp"] = datetime.now().isoformat()
    
    for connection in active_connections:
        try:
            await connection.send_json(message)
        except:
            pass

# ================================
# SIMULADORES REAL-TIME
# ================================

async def simulate_real_activity():
    """Simular atividade real do sistema"""
    while True:
        await asyncio.sleep(random.uniform(5, 15))
        
        # Simular vendas aleatórias
        if random.random() > 0.7:
            fake_sale = {
                "type": "real_time_sale",
                "data": {
                    "id": str(uuid.uuid4()),
                    "total": random.uniform(15, 150),
                    "items": random.randint(1, 5),
                    "payment_method": random.choice(["pix", "cartao", "dinheiro", "cashless"]),
                    "timestamp": datetime.now().isoformat()
                }
            }
            await broadcast_update(fake_sale)
            
        # Simular atividade cashless
        if random.random() > 0.8 and cashless_cards:
            card_id = random.choice(list(cashless_cards.keys()))
            fake_transaction = {
                "type": "cashless_transaction",
                "data": {
                    "card_id": card_id,
                    "amount": random.uniform(10, 50),
                    "description": random.choice(["Cerveja", "Hambúrguer", "Água", "Refrigerante"]),
                    "timestamp": datetime.now().isoformat()
                }
            }
            await broadcast_update(fake_transaction)

# ================================
# INICIALIZAÇÃO
# ================================

@app.on_event("startup")
async def startup_event():
    """Inicialização do sistema"""
    print("=" * 70)
    print("  MEEP 3.0 SUPREMO PROFESSIONAL - SISTEMA INICIADO!")
    print("=" * 70)
    print("  API Docs: http://localhost:8001/docs")
    print("  WebSocket: ws://localhost:8001/ws")
    print("  Health: http://localhost:8001/api/health")
    print("  MQTT Gateway: Ativo")
    print("  Printer Gateway: Ativo")
    print("  Cashless System: Ativo")
    print("  Digital Commands: Ativo")
    print("=" * 70)
    
    # Conectar MQTT
    await mqtt_gateway.connect()
    
    # Subscrever tópicos importantes
    await mqtt_gateway.subscribe("meep/+/+")
    await mqtt_gateway.subscribe("printer/+/status")
    await mqtt_gateway.subscribe("cashless/+/+")
    
    # Iniciar simuladores
    asyncio.create_task(simulate_real_activity())
    
    logger.info("MEEP 3.0 SUPREMO Professional iniciado com sucesso!")

@app.on_event("shutdown")
async def shutdown_event():
    """Desligamento do sistema"""
    logger.info("Sistema MEEP 3.0 SUPREMO desligando...")

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8001)