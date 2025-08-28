"""
MEEP 3.0 SUPREMO - Configuration Settings
Centralized configuration management with environment variables
"""

import os
import secrets
from typing import List, Optional, Any, Dict
from functools import lru_cache

from pydantic_settings import BaseSettings
from pydantic import PostgresDsn, RedisDsn, validator
from pydantic.networks import AnyHttpUrl


class Settings(BaseSettings):
    """Application settings with environment variable support"""
    
    # Application
    PROJECT_NAME: str = "MEEP 3.0 SUPREMO"
    VERSION: str = "3.0.0"
    API_V1_STR: str = "/api/v1"
    DEBUG: bool = False
    ENVIRONMENT: str = "development"  # development, staging, production
    
    # Security
    SECRET_KEY: str = secrets.token_urlsafe(32)
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60 * 24 * 8  # 8 days
    REFRESH_TOKEN_EXPIRE_MINUTES: int = 60 * 24 * 30  # 30 days
    ALGORITHM: str = "HS256"
    
    # CORS
    ALLOWED_ORIGINS: List[str] = [
        "http://localhost:3000",
        "http://127.0.0.1:3000",
        "https://meep30supremo.com",
        "https://app.meep30supremo.com"
    ]
    ALLOWED_HOSTS: List[str] = ["*"]
    
    # Database
    DATABASE_URL: Optional[str] = None
    POSTGRES_SERVER: str = "localhost"
    POSTGRES_USER: str = "meep_user"
    POSTGRES_PASSWORD: str = "meep_password"
    POSTGRES_DB: str = "meep30supremo"
    POSTGRES_PORT: int = 5432
    DATABASE_POOL_SIZE: int = 20
    DATABASE_MAX_OVERFLOW: int = 30
    
    @validator("DATABASE_URL", pre=True)
    def assemble_db_connection(cls, v: Optional[str], values: Dict[str, Any]) -> Any:
        if isinstance(v, str):
            return v
        return PostgresDsn.build(
            scheme="postgresql",
            user=values.get("POSTGRES_USER"),
            password=values.get("POSTGRES_PASSWORD"),
            host=values.get("POSTGRES_SERVER"),
            port=str(values.get("POSTGRES_PORT")),
            path=f"/{values.get('POSTGRES_DB') or ''}",
        )
    
    # Redis
    REDIS_URL: Optional[str] = None
    REDIS_HOST: str = "localhost"
    REDIS_PORT: int = 6379
    REDIS_DB: int = 0
    REDIS_PASSWORD: Optional[str] = None
    REDIS_POOL_SIZE: int = 20
    CACHE_TTL: int = 3600  # 1 hour
    
    @validator("REDIS_URL", pre=True)
    def assemble_redis_connection(cls, v: Optional[str], values: Dict[str, Any]) -> Any:
        if isinstance(v, str):
            return v
        
        password = values.get("REDIS_PASSWORD")
        password_part = f":{password}@" if password else ""
        
        return f"redis://{password_part}{values.get('REDIS_HOST')}:{values.get('REDIS_PORT')}/{values.get('REDIS_DB')}"
    
    # MQTT
    MQTT_BROKER: str = "localhost"
    MQTT_PORT: int = 1883
    MQTT_USERNAME: Optional[str] = None
    MQTT_PASSWORD: Optional[str] = None
    MQTT_CLIENT_ID: str = "meep30supremo"
    MQTT_KEEPALIVE: int = 60
    MQTT_QOS: int = 1
    
    # AI/OpenAI
    OPENAI_API_KEY: Optional[str] = None
    OPENAI_MODEL: str = "gpt-4"
    OPENAI_MAX_TOKENS: int = 2000
    OPENAI_TEMPERATURE: float = 0.7
    AI_ENABLED: bool = False
    
    @validator("AI_ENABLED", pre=True)
    def validate_ai_config(cls, v: bool, values: Dict[str, Any]) -> bool:
        openai_key = values.get("OPENAI_API_KEY")
        return v and openai_key is not None
    
    # Email (SMTP)
    SMTP_TLS: bool = True
    SMTP_PORT: Optional[int] = None
    SMTP_HOST: Optional[str] = None
    SMTP_USER: Optional[str] = None
    SMTP_PASSWORD: Optional[str] = None
    EMAILS_FROM_EMAIL: Optional[str] = None
    EMAILS_FROM_NAME: Optional[str] = None
    EMAIL_TEMPLATES_DIR: str = "app/email-templates"
    
    # File Upload
    UPLOAD_DIR: str = "uploads"
    MAX_FILE_SIZE: int = 10 * 1024 * 1024  # 10MB
    ALLOWED_FILE_TYPES: List[str] = [
        ".jpg", ".jpeg", ".png", ".gif", ".pdf", 
        ".doc", ".docx", ".xls", ".xlsx", ".csv"
    ]
    
    # Logging
    LOG_LEVEL: str = "INFO"
    LOG_FORMAT: str = "json"  # json or standard
    LOG_FILE: Optional[str] = None
    
    # Performance
    WORKER_CONNECTIONS: int = 1000
    WORKER_TIMEOUT: int = 300
    KEEPALIVE_TIMEOUT: int = 5
    
    # Rate Limiting
    RATE_LIMIT_ENABLED: bool = True
    RATE_LIMIT_CALLS: int = 100
    RATE_LIMIT_PERIOD: int = 60  # seconds
    
    # Monitoring
    SENTRY_DSN: Optional[str] = None
    PROMETHEUS_ENABLED: bool = True
    HEALTH_CHECK_INTERVAL: int = 30  # seconds
    
    # External APIs
    PAYMENT_GATEWAY_URL: Optional[str] = None
    PAYMENT_GATEWAY_KEY: Optional[str] = None
    SMS_API_URL: Optional[str] = None
    SMS_API_KEY: Optional[str] = None
    
    # Business Logic
    DEFAULT_CURRENCY: str = "BRL"
    DEFAULT_TIMEZONE: str = "America/Sao_Paulo"
    DEFAULT_LANGUAGE: str = "pt-BR"
    
    # Features Flags
    FEATURE_AI_ANALYTICS: bool = True
    FEATURE_REAL_TIME_NOTIFICATIONS: bool = True
    FEATURE_ADVANCED_REPORTING: bool = True
    FEATURE_MOBILE_APP: bool = True
    
    # Testing
    TEST_DATABASE_URL: Optional[str] = None
    TEST_USER_EMAIL: str = "test@meep30supremo.com"
    TEST_USER_PASSWORD: str = "test123456"

    class Config:
        env_file = ".env"
        env_file_encoding = "utf-8"
        case_sensitive = True


# Create settings instance
@lru_cache()
def get_settings() -> Settings:
    """Get cached settings instance"""
    return Settings()


# Global settings
settings = get_settings()

# Environment-specific configuration
def configure_for_environment():
    """Configure application based on environment"""
    
    if settings.ENVIRONMENT == "production":
        # Production settings
        settings.DEBUG = False
        settings.LOG_LEVEL = "WARNING"
        settings.RATE_LIMIT_CALLS = 1000
        settings.DATABASE_POOL_SIZE = 50
        settings.REDIS_POOL_SIZE = 50
        
    elif settings.ENVIRONMENT == "staging":
        # Staging settings
        settings.DEBUG = False
        settings.LOG_LEVEL = "INFO"
        settings.RATE_LIMIT_CALLS = 500
        settings.DATABASE_POOL_SIZE = 20
        
    else:
        # Development settings
        settings.DEBUG = True
        settings.LOG_LEVEL = "DEBUG"
        settings.RATE_LIMIT_CALLS = 1000
        settings.RATE_LIMIT_ENABLED = False

# Apply environment configuration
configure_for_environment()

# Validation functions
def validate_required_settings():
    """Validate that all required settings are present"""
    required_settings = []
    
    # Check database
    if not settings.DATABASE_URL:
        required_settings.append("DATABASE_URL or POSTGRES_* variables")
    
    # Check Redis (optional but recommended)
    if not settings.REDIS_URL:
        print("⚠️  Redis not configured - caching will be disabled")
    
    # Check AI features
    if settings.FEATURE_AI_ANALYTICS and not settings.OPENAI_API_KEY:
        print("⚠️  OpenAI API key not configured - AI features will be disabled")
        settings.FEATURE_AI_ANALYTICS = False
        settings.AI_ENABLED = False
    
    if required_settings:
        raise ValueError(f"Missing required settings: {', '.join(required_settings)}")

# Validate on import
if not os.getenv("SKIP_VALIDATION"):
    validate_required_settings()

# Export commonly used settings
DATABASE_URL = settings.DATABASE_URL
REDIS_URL = settings.REDIS_URL
SECRET_KEY = settings.SECRET_KEY
DEBUG = settings.DEBUG
ENVIRONMENT = settings.ENVIRONMENT

print(f"🚀 MEEP 3.0 SUPREMO - Configuration loaded for {ENVIRONMENT} environment")
if DEBUG:
    print("🔧 Debug mode enabled")
if settings.AI_ENABLED:
    print("🤖 AI features enabled")
if settings.PROMETHEUS_ENABLED:
    print("📊 Prometheus metrics enabled")