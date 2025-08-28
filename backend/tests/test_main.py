"""
MEEP 3.0 SUPREMO - Backend Test Suite
Comprehensive testing for FastAPI application and all modules
"""

import pytest
import asyncio
from fastapi.testclient import TestClient
from unittest.mock import Mock, patch, AsyncMock
import json
from datetime import datetime, timedelta

from app.main import app
from app.core.config import settings
from app.core.database import get_db
from app.ai.engine import AIEngine
from app.mqtt.client import MQTTClient


# Test client setup
client = TestClient(app)

# Mock database for testing
@pytest.fixture
def mock_db():
    """Mock database session for testing"""
    db_mock = Mock()
    return db_mock


@pytest.fixture
def override_get_db(mock_db):
    """Override database dependency"""
    def _override_get_db():
        return mock_db
    
    app.dependency_overrides[get_db] = _override_get_db
    yield
    app.dependency_overrides.clear()


class TestMainApplication:
    """Test main application functionality"""

    def test_root_endpoint(self):
        """Test root endpoint returns correct information"""
        response = client.get("/")
        assert response.status_code == 200
        
        data = response.json()
        assert data["name"] == "MEEP 3.0 SUPREMO"
        assert data["version"] == "3.0.0"
        assert data["status"] == "operational"
        assert "features" in data
        assert "Performance 10x Superior" in data["features"]

    def test_health_endpoint(self):
        """Test health check endpoint"""
        response = client.get("/api/v1/health")
        assert response.status_code == 200
        
        data = response.json()
        assert "status" in data
        assert "timestamp" in data
        assert data["status"] in ["healthy", "unhealthy"]

    def test_metrics_endpoint(self):
        """Test Prometheus metrics endpoint"""
        response = client.get("/metrics")
        assert response.status_code == 200
        assert "text/plain" in response.headers["content-type"]

    def test_cors_headers(self):
        """Test CORS headers are properly set"""
        response = client.options("/api/v1/health")
        assert "access-control-allow-origin" in response.headers

    def test_404_handling(self):
        """Test 404 error handling"""
        response = client.get("/nonexistent-endpoint")
        assert response.status_code == 404


class TestAuthentication:
    """Test authentication and authorization"""

    def test_login_valid_credentials(self):
        """Test login with valid credentials"""
        login_data = {
            "email": "admin@meep30supremo.com",
            "password": "admin123456"
        }
        
        response = client.post("/api/v1/auth/login", json=login_data)
        assert response.status_code == 200
        
        data = response.json()
        assert "access_token" in data
        assert "refresh_token" in data
        assert data["token_type"] == "bearer"

    def test_login_invalid_credentials(self):
        """Test login with invalid credentials"""
        login_data = {
            "email": "invalid@email.com",
            "password": "wrongpassword"
        }
        
        response = client.post("/api/v1/auth/login", json=login_data)
        assert response.status_code == 401
        assert "Invalid credentials" in response.json()["detail"]

    def test_protected_endpoint_without_token(self):
        """Test accessing protected endpoint without token"""
        response = client.get("/api/v1/auth/profile")
        assert response.status_code == 401

    def test_protected_endpoint_with_token(self):
        """Test accessing protected endpoint with valid token"""
        # First login to get token
        login_data = {
            "email": "admin@meep30supremo.com", 
            "password": "admin123456"
        }
        login_response = client.post("/api/v1/auth/login", json=login_data)
        token = login_response.json()["access_token"]
        
        # Use token to access protected endpoint
        headers = {"Authorization": f"Bearer {token}"}
        response = client.get("/api/v1/auth/profile", headers=headers)
        assert response.status_code == 200
        
        data = response.json()
        assert "id" in data
        assert "email" in data

    def test_token_refresh(self):
        """Test token refresh functionality"""
        # Get refresh token
        login_data = {
            "email": "admin@meep30supremo.com",
            "password": "admin123456"
        }
        login_response = client.post("/api/v1/auth/login", json=login_data)
        refresh_token = login_response.json()["refresh_token"]
        
        # Refresh token
        refresh_data = {"refresh_token": refresh_token}
        response = client.post("/api/v1/auth/refresh", json=refresh_data)
        assert response.status_code == 200
        
        data = response.json()
        assert "access_token" in data


class TestEventsAPI:
    """Test events management API"""

    def get_auth_headers(self):
        """Helper to get authentication headers"""
        login_data = {
            "email": "admin@meep30supremo.com",
            "password": "admin123456"
        }
        response = client.post("/api/v1/auth/login", json=login_data)
        token = response.json()["access_token"]
        return {"Authorization": f"Bearer {token}"}

    def test_create_event(self):
        """Test creating a new event"""
        headers = self.get_auth_headers()
        event_data = {
            "name": "Test Event",
            "description": "Test event description",
            "date": "2024-12-31T23:59:59",
            "capacity": 1000,
            "location": "Test Venue",
            "ticket_price": 50.00
        }
        
        response = client.post("/api/v1/events", json=event_data, headers=headers)
        assert response.status_code == 201
        
        data = response.json()
        assert data["name"] == "Test Event"
        assert data["capacity"] == 1000
        assert "id" in data

    def test_get_events(self):
        """Test retrieving events list"""
        headers = self.get_auth_headers()
        response = client.get("/api/v1/events", headers=headers)
        assert response.status_code == 200
        
        data = response.json()
        assert isinstance(data, list)

    def test_get_event_by_id(self):
        """Test retrieving specific event"""
        headers = self.get_auth_headers()
        
        # First create an event
        event_data = {
            "name": "Specific Event",
            "date": "2024-12-31T23:59:59",
            "capacity": 500
        }
        create_response = client.post("/api/v1/events", json=event_data, headers=headers)
        event_id = create_response.json()["id"]
        
        # Then retrieve it
        response = client.get(f"/api/v1/events/{event_id}", headers=headers)
        assert response.status_code == 200
        
        data = response.json()
        assert data["id"] == event_id
        assert data["name"] == "Specific Event"

    def test_update_event(self):
        """Test updating an event"""
        headers = self.get_auth_headers()
        
        # Create event
        event_data = {
            "name": "Original Event",
            "date": "2024-12-31T23:59:59", 
            "capacity": 500
        }
        create_response = client.post("/api/v1/events", json=event_data, headers=headers)
        event_id = create_response.json()["id"]
        
        # Update event
        update_data = {
            "name": "Updated Event",
            "capacity": 750
        }
        response = client.put(f"/api/v1/events/{event_id}", json=update_data, headers=headers)
        assert response.status_code == 200
        
        data = response.json()
        assert data["name"] == "Updated Event"
        assert data["capacity"] == 750

    def test_delete_event(self):
        """Test deleting an event"""
        headers = self.get_auth_headers()
        
        # Create event
        event_data = {
            "name": "Event to Delete",
            "date": "2024-12-31T23:59:59",
            "capacity": 300
        }
        create_response = client.post("/api/v1/events", json=event_data, headers=headers)
        event_id = create_response.json()["id"]
        
        # Delete event
        response = client.delete(f"/api/v1/events/{event_id}", headers=headers)
        assert response.status_code == 204
        
        # Verify deletion
        get_response = client.get(f"/api/v1/events/{event_id}", headers=headers)
        assert get_response.status_code == 404


class TestSalesAPI:
    """Test sales management API"""

    def get_auth_headers(self):
        """Helper to get authentication headers"""
        login_data = {
            "email": "admin@meep30supremo.com",
            "password": "admin123456"
        }
        response = client.post("/api/v1/auth/login", json=login_data)
        token = response.json()["access_token"]
        return {"Authorization": f"Bearer {token}"}

    def test_create_sale(self):
        """Test creating a new sale"""
        headers = self.get_auth_headers()
        sale_data = {
            "event_id": "test-event-123",
            "customer_email": "customer@test.com",
            "items": [
                {
                    "name": "Event Ticket",
                    "quantity": 2,
                    "price": 50.00
                }
            ],
            "payment_method": "credit_card",
            "total_amount": 100.00
        }
        
        response = client.post("/api/v1/sales", json=sale_data, headers=headers)
        assert response.status_code == 201
        
        data = response.json()
        assert data["total_amount"] == 100.00
        assert data["status"] == "completed"
        assert "id" in data

    def test_get_sales(self):
        """Test retrieving sales list"""
        headers = self.get_auth_headers()
        response = client.get("/api/v1/sales", headers=headers)
        assert response.status_code == 200
        
        data = response.json()
        assert isinstance(data, list)

    def test_refund_sale(self):
        """Test refunding a sale"""
        headers = self.get_auth_headers()
        
        # Create a sale first
        sale_data = {
            "event_id": "test-event-123",
            "customer_email": "refund@test.com",
            "items": [{"name": "Ticket", "quantity": 1, "price": 25.00}],
            "payment_method": "credit_card",
            "total_amount": 25.00
        }
        create_response = client.post("/api/v1/sales", json=sale_data, headers=headers)
        sale_id = create_response.json()["id"]
        
        # Refund the sale
        refund_data = {
            "reason": "Customer request",
            "amount": 25.00
        }
        response = client.post(f"/api/v1/sales/{sale_id}/refund", json=refund_data, headers=headers)
        assert response.status_code == 200
        
        data = response.json()
        assert data["status"] == "refunded"


class TestCashlessAPI:
    """Test cashless system API"""

    def get_auth_headers(self):
        """Helper to get authentication headers"""
        login_data = {
            "email": "admin@meep30supremo.com",
            "password": "admin123456"
        }
        response = client.post("/api/v1/auth/login", json=login_data)
        token = response.json()["access_token"]
        return {"Authorization": f"Bearer {token}"}

    def test_check_balance(self):
        """Test checking card balance"""
        headers = self.get_auth_headers()
        card_id = "CARD123456789"
        
        response = client.get(f"/api/v1/cashless/balance/{card_id}", headers=headers)
        assert response.status_code == 200
        
        data = response.json()
        assert "balance" in data
        assert "card_id" in data

    def test_topup_card(self):
        """Test topping up a card"""
        headers = self.get_auth_headers()
        topup_data = {
            "card_id": "CARD123456789",
            "amount": 50.00,
            "payment_method": "credit_card"
        }
        
        response = client.post("/api/v1/cashless/topup", json=topup_data, headers=headers)
        assert response.status_code == 200
        
        data = response.json()
        assert data["status"] == "success"
        assert data["new_balance"] >= topup_data["amount"]

    def test_cashless_transaction(self):
        """Test cashless transaction"""
        headers = self.get_auth_headers()
        transaction_data = {
            "card_id": "CARD123456789",
            "merchant_id": "MERCHANT001",
            "amount": 15.50,
            "description": "Food purchase"
        }
        
        response = client.post("/api/v1/cashless/transaction", json=transaction_data, headers=headers)
        assert response.status_code == 200
        
        data = response.json()
        assert data["status"] in ["approved", "declined"]


class TestAnalyticsAPI:
    """Test analytics and reporting API"""

    def get_auth_headers(self):
        """Helper to get authentication headers"""
        login_data = {
            "email": "admin@meep30supremo.com",
            "password": "admin123456"
        }
        response = client.post("/api/v1/auth/login", json=login_data)
        token = response.json()["access_token"]
        return {"Authorization": f"Bearer {token}"}

    def test_dashboard_analytics(self):
        """Test dashboard analytics endpoint"""
        headers = self.get_auth_headers()
        response = client.get("/api/v1/analytics/dashboard", headers=headers)
        assert response.status_code == 200
        
        data = response.json()
        assert "metrics" in data
        assert "trends" in data
        assert "charts" in data

    def test_sales_analytics(self):
        """Test sales analytics"""
        headers = self.get_auth_headers()
        params = {"period": "week"}
        
        response = client.get("/api/v1/analytics/sales", params=params, headers=headers)
        assert response.status_code == 200
        
        data = response.json()
        assert "revenue" in data
        assert "transactions" in data

    def test_export_analytics(self):
        """Test analytics export"""
        headers = self.get_auth_headers()
        params = {"type": "csv", "period": "month"}
        
        response = client.get("/api/v1/analytics/export/sales", params=params, headers=headers)
        assert response.status_code == 200
        assert "csv" in response.headers.get("content-type", "").lower()


class TestAIEngine:
    """Test AI engine functionality"""

    @pytest.fixture
    def ai_engine(self):
        """Create AI engine instance for testing"""
        engine = AIEngine()
        return engine

    @pytest.mark.asyncio
    async def test_predict_sales(self, ai_engine):
        """Test sales prediction"""
        event_data = {
            "id": "event-123",
            "capacity": 1000,
            "ticket_price": 50.00,
            "marketing_spend": 5000.00,
            "days_until_event": 30
        }
        
        with patch.object(ai_engine, '_get_openai_response') as mock_openai:
            mock_openai.return_value = json.dumps({
                "prediction": 750.0,
                "confidence": 0.85,
                "factors": ["High marketing spend", "Good historical performance"]
            })
            
            result = await ai_engine.predict_sales(event_data, days_ahead=7)
            
            assert result.prediction > 0
            assert 0 <= result.confidence <= 1
            assert len(result.factors) > 0

    @pytest.mark.asyncio
    async def test_detect_fraud(self, ai_engine):
        """Test fraud detection"""
        transaction_data = {
            "amount": 1500.00,  # High amount
            "merchant_id": "MERCHANT001",
            "card_id": "CARD123",
            "location": "Suspicious Location"
        }
        
        result = await ai_engine.detect_transaction_fraud(transaction_data)
        
        assert "is_fraud" in result
        assert "risk_score" in result
        assert "reasons" in result
        assert isinstance(result["is_fraud"], bool)

    @pytest.mark.asyncio
    async def test_optimize_pricing(self, ai_engine):
        """Test pricing optimization"""
        event_data = {
            "id": "event-123",
            "ticket_price": 50.00,
            "capacity": 1000,
            "competitor_prices": [45.00, 55.00, 60.00]
        }
        
        market_data = {
            "demand_level": "high",
            "season": "peak",
            "local_events": 2
        }
        
        with patch.object(ai_engine, '_get_openai_response') as mock_openai:
            mock_openai.return_value = json.dumps({
                "recommended_price": 55.00,
                "confidence_score": 0.9,
                "reasoning": "Market conditions support price increase"
            })
            
            result = await ai_engine.optimize_event_pricing(event_data, market_data)
            
            assert result.optimized_value > 0
            assert result.confidence > 0


class TestMQTTClient:
    """Test MQTT client functionality"""

    @pytest.fixture
    def mqtt_client(self):
        """Create MQTT client instance for testing"""
        client = MQTTClient()
        return client

    @pytest.mark.asyncio
    async def test_mqtt_connection(self, mqtt_client):
        """Test MQTT connection"""
        with patch('aiomqtt.Client') as mock_client:
            mock_instance = AsyncMock()
            mock_client.return_value = mock_instance
            
            await mqtt_client.connect()
            
            assert mock_client.called

    @pytest.mark.asyncio
    async def test_publish_message(self, mqtt_client):
        """Test publishing MQTT message"""
        mqtt_client.client = AsyncMock()
        mqtt_client.is_connected = True
        
        topic = "meep/test/message"
        payload = {"test": "data"}
        
        result = await mqtt_client.publish(topic, payload)
        assert result is True

    @pytest.mark.asyncio
    async def test_device_command(self, mqtt_client):
        """Test publishing device command"""
        mqtt_client.client = AsyncMock()
        mqtt_client.is_connected = True
        
        device_id = "DEVICE001"
        command = "restart"
        params = {"delay": 5}
        
        result = await mqtt_client.publish_device_command(device_id, command, params)
        assert result is True


class TestPerformance:
    """Test application performance"""

    def test_response_time(self):
        """Test API response time"""
        import time
        
        start_time = time.time()
        response = client.get("/api/v1/health")
        end_time = time.time()
        
        response_time = (end_time - start_time) * 1000  # Convert to ms
        assert response_time < 100  # Should respond within 100ms
        assert response.status_code == 200

    def test_concurrent_requests(self):
        """Test handling concurrent requests"""
        import concurrent.futures
        import threading
        
        def make_request():
            response = client.get("/api/v1/health")
            return response.status_code
        
        # Make 10 concurrent requests
        with concurrent.futures.ThreadPoolExecutor(max_workers=10) as executor:
            futures = [executor.submit(make_request) for _ in range(10)]
            results = [future.result() for future in futures]
        
        # All requests should succeed
        assert all(status == 200 for status in results)

    def test_memory_usage(self):
        """Test memory usage doesn't grow excessively"""
        import gc
        import sys
        
        # Force garbage collection
        gc.collect()
        initial_objects = len(gc.get_objects())
        
        # Make multiple requests
        for _ in range(100):
            response = client.get("/api/v1/health")
            assert response.status_code == 200
        
        # Force garbage collection again
        gc.collect()
        final_objects = len(gc.get_objects())
        
        # Object count shouldn't grow too much
        growth_ratio = final_objects / initial_objects
        assert growth_ratio < 1.1  # Less than 10% growth


class TestSecurity:
    """Test security features"""

    def test_sql_injection_protection(self):
        """Test SQL injection protection"""
        headers = {"Authorization": "Bearer fake-token"}
        
        # Try SQL injection in query parameter
        malicious_query = "'; DROP TABLE users; --"
        response = client.get(f"/api/v1/events?search={malicious_query}", headers=headers)
        
        # Should not crash the application
        assert response.status_code in [200, 401, 422]  # Valid HTTP status

    def test_xss_protection(self):
        """Test XSS protection"""
        headers = {"Authorization": "Bearer fake-token"}
        
        malicious_data = {
            "name": "<script>alert('xss')</script>",
            "description": "<img src=x onerror=alert('xss')>"
        }
        
        response = client.post("/api/v1/events", json=malicious_data, headers=headers)
        
        # Should handle malicious input safely
        assert response.status_code in [201, 400, 401, 422]

    def test_rate_limiting(self):
        """Test rate limiting"""
        # This would require actual rate limiting middleware
        # Placeholder for rate limiting tests
        pass

    def test_input_validation(self):
        """Test input validation"""
        headers = {"Authorization": "Bearer fake-token"}
        
        # Invalid email format
        invalid_data = {
            "email": "not-an-email",
            "password": "123"  # Too short
        }
        
        response = client.post("/api/v1/auth/register", json=invalid_data, headers=headers)
        assert response.status_code == 422  # Validation error


# Fixtures and utilities
@pytest.fixture(scope="session")
def event_loop():
    """Create an instance of the default event loop for the test session."""
    loop = asyncio.get_event_loop_policy().new_event_loop()
    yield loop
    loop.close()


# Run tests with coverage
if __name__ == "__main__":
    pytest.main([
        "--cov=app",
        "--cov-report=html",
        "--cov-report=term-missing",
        "--verbose",
        __file__
    ])