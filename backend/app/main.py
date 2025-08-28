"""
MEEP 3.0 SUPREMO - FastAPI Backend
Sistema de Gestão de Eventos Empresarial de Nova Geração
"""

import os
import sys
import asyncio
import logging
from contextlib import asynccontextmanager
from datetime import datetime
from typing import Dict, Any

import uvicorn
from fastapi import FastAPI, Request, Response
from fastapi.middleware.cors import CORSMiddleware
from fastapi.middleware.gzip import GZipMiddleware
from fastapi.middleware.trustedhost import TrustedHostMiddleware
from fastapi.responses import JSONResponse
from fastapi.staticfiles import StaticFiles
# from prometheus_client import Counter, Histogram, generate_latest, CONTENT_TYPE_LATEST

from app.core.config import settings
from app.core.database import init_db, close_db
from app.core.security import setup_security
from app.core.cache import init_redis, close_redis
from app.core.logging import setup_logging
from app.core.exceptions import setup_exception_handlers
from app.websocket.manager import WebSocketManager
from app.mqtt.client import MQTTClient
from app.ai.engine import AIEngine

# Import routers
from app.api.v1.auth import router as auth_router
from app.api.v1.events import router as events_router
from app.api.v1.sales import router as sales_router
from app.api.v1.printing import router as printing_router
from app.api.v1.cashless import router as cashless_router
from app.api.v1.comandas import router as comandas_router
from app.api.v1.analytics import router as analytics_router
from app.api.v1.users import router as users_router
from app.api.v1.health import router as health_router

# Prometheus metrics
# REQUEST_COUNT = Counter('meep_http_requests_total', 'Total HTTP requests', ['method', 'endpoint', 'status'])
# REQUEST_DURATION = Histogram('meep_http_request_duration_seconds', 'HTTP request duration')

# Global instances
websocket_manager = WebSocketManager()
mqtt_client = MQTTClient()
ai_engine = AIEngine()

@asynccontextmanager
async def lifespan(app: FastAPI):
    """Application lifespan events"""
    
    # Startup
    logger = logging.getLogger(__name__)
    logger.info("🚀 MEEP 3.0 SUPREMO - Sistema inicializando...")
    
    try:
        # Initialize database
        logger.info("📊 Inicializando banco de dados...")
        await init_db()
        
        # Initialize Redis cache
        logger.info("⚡ Conectando ao Redis...")
        await init_redis()
        
        # Initialize WebSocket manager
        logger.info("🔌 Inicializando WebSocket manager...")
        await websocket_manager.initialize()
        
        # Initialize MQTT client
        logger.info("📡 Conectando ao servidor MQTT...")
        await mqtt_client.connect()
        
        # Initialize AI Engine
        logger.info("🤖 Inicializando AI Engine...")
        await ai_engine.initialize()
        
        # Store instances in app state
        app.state.websocket_manager = websocket_manager
        app.state.mqtt_client = mqtt_client
        app.state.ai_engine = ai_engine
        
        logger.info("✅ MEEP 3.0 SUPREMO - Sistema inicializado com sucesso!")
        
    except Exception as e:
        logger.error(f"❌ Erro na inicialização: {str(e)}")
        sys.exit(1)
    
    yield
    
    # Shutdown
    logger.info("🔄 MEEP 3.0 SUPREMO - Sistema finalizando...")
    
    try:
        # Close AI Engine
        await ai_engine.close()
        
        # Disconnect MQTT client
        await mqtt_client.disconnect()
        
        # Close WebSocket connections
        await websocket_manager.close_all()
        
        # Close Redis connection
        await close_redis()
        
        # Close database connections
        await close_db()
        
        logger.info("👋 MEEP 3.0 SUPREMO - Sistema finalizado!")
        
    except Exception as e:
        logger.error(f"❌ Erro na finalização: {str(e)}")

# Create FastAPI app
app = FastAPI(
    title="MEEP 3.0 SUPREMO API",
    description="""
    ## 🚀 Sistema de Gestão de Eventos Empresarial de Nova Geração
    
    ### Características Principais:
    - **Performance 10x Superior** ao MEEP original
    - **IA Integrada** para insights em tempo real
    - **Comunicação MQTT** para dispositivos IoT
    - **WebSockets** para atualizações em tempo real
    - **Cache Redis** para máxima performance
    - **Documentação Interativa** com OpenAPI 3.0
    
    ### Módulos Disponíveis:
    - 🎪 **Eventos** - Gestão completa de eventos
    - 💳 **Vendas** - Sistema POS integrado
    - 🖨️ **Impressão** - Gateway de impressão distribuído
    - 💰 **Cashless** - Sistema de pagamentos sem contato
    - 📋 **Comandas** - Gestão de pedidos e consumo
    - 📊 **Analytics** - Relatórios e métricas em tempo real
    
    ### Tecnologias:
    - FastAPI + Python 3.11+
    - PostgreSQL + Redis
    - MQTT + WebSockets
    - OpenAI GPT-4 Integration
    - Prometheus Metrics
    """,
    version="3.0.0",
    contact={
        "name": "MEEP 3.0 SUPREMO Team",
        "url": "https://meep30supremo.com",
        "email": "suporte@meep30supremo.com"
    },
    license_info={
        "name": "MIT License",
        "url": "https://opensource.org/licenses/MIT"
    },
    docs_url="/docs" if settings.DEBUG else None,
    redoc_url="/redoc" if settings.DEBUG else None,
    openapi_url="/openapi.json" if settings.DEBUG else None,
    lifespan=lifespan
)

# Setup logging
setup_logging()
logger = logging.getLogger(__name__)

# Setup security
setup_security(app)

# Setup exception handlers
setup_exception_handlers(app)

# Middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.ALLOWED_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
    expose_headers=["X-Request-ID", "X-Response-Time"]
)

app.add_middleware(GZipMiddleware, minimum_size=1000)

if settings.ENVIRONMENT == "production":
    app.add_middleware(
        TrustedHostMiddleware,
        allowed_hosts=settings.ALLOWED_HOSTS
    )

@app.middleware("http")
async def metrics_middleware(request: Request, call_next):
    """Prometheus metrics middleware"""
    start_time = datetime.now()
    
    # Add request ID
    request_id = request.headers.get("X-Request-ID", f"req_{int(start_time.timestamp() * 1000000)}")
    
    response = await call_next(request)
    
    # Calculate response time
    duration = (datetime.now() - start_time).total_seconds()
    
    # Record metrics
    REQUEST_COUNT.labels(
        method=request.method,
        endpoint=request.url.path,
        status=response.status_code
    ).inc()
    
    REQUEST_DURATION.observe(duration)
    
    # Add response headers
    response.headers["X-Request-ID"] = request_id
    response.headers["X-Response-Time"] = f"{duration:.4f}s"
    
    return response

@app.middleware("http")
async def logging_middleware(request: Request, call_next):
    """Request logging middleware"""
    start_time = datetime.now()
    request_id = request.headers.get("X-Request-ID", "unknown")
    
    # Log request
    logger.info(
        f"🌐 {request.method} {request.url.path} - "
        f"Client: {request.client.host if request.client else 'unknown'} - "
        f"Request ID: {request_id}"
    )
    
    response = await call_next(request)
    
    # Log response
    duration = (datetime.now() - start_time).total_seconds()
    logger.info(
        f"📤 {response.status_code} - "
        f"Duration: {duration:.4f}s - "
        f"Request ID: {request_id}"
    )
    
    return response

# Root endpoint
@app.get("/", tags=["System"])
async def root():
    """Sistema de Gestão de Eventos - MEEP 3.0 SUPREMO"""
    return {
        "name": "MEEP 3.0 SUPREMO",
        "version": "3.0.0",
        "description": "Sistema de Gestão de Eventos Empresarial de Nova Geração",
        "status": "operational",
        "timestamp": datetime.utcnow().isoformat(),
        "features": [
            "Performance 10x Superior",
            "IA Integrada",
            "Comunicação MQTT",
            "WebSockets Real-time",
            "Cache Redis",
            "Analytics Avançados"
        ],
        "docs_url": "/docs" if settings.DEBUG else None,
        "health_check": "/health"
    }

# Metrics endpoint
@app.get("/metrics", tags=["System"])
async def metrics():
    """Prometheus metrics endpoint"""
    return Response(generate_latest(), media_type=CONTENT_TYPE_LATEST)

# API Routes
api_v1_prefix = "/api/v1"

app.include_router(health_router, prefix=api_v1_prefix, tags=["Health"])
app.include_router(auth_router, prefix=api_v1_prefix, tags=["Authentication"])
app.include_router(events_router, prefix=api_v1_prefix, tags=["Events"])
app.include_router(sales_router, prefix=api_v1_prefix, tags=["Sales"])
app.include_router(printing_router, prefix=api_v1_prefix, tags=["Printing"])
app.include_router(cashless_router, prefix=api_v1_prefix, tags=["Cashless"])
app.include_router(comandas_router, prefix=api_v1_prefix, tags=["Comandas"])
app.include_router(analytics_router, prefix=api_v1_prefix, tags=["Analytics"])
app.include_router(users_router, prefix=api_v1_prefix, tags=["Users"])

# WebSocket endpoint
@app.websocket("/ws/{client_id}")
async def websocket_endpoint(websocket, client_id: str):
    """WebSocket connection endpoint"""
    await websocket_manager.connect(websocket, client_id)

# Static files (if needed)
if os.path.exists("static"):
    app.mount("/static", StaticFiles(directory="static"), name="static")

# Development server
if __name__ == "__main__":
    uvicorn.run(
        "app.main:app",
        host="0.0.0.0",
        port=8000,
        reload=settings.DEBUG,
        log_level="info",
        access_log=True,
        use_colors=True,
        loop="uvloop" if sys.platform != "win32" else "asyncio"
    )