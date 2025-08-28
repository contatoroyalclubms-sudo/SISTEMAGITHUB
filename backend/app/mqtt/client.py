"""
MEEP 3.0 SUPREMO - MQTT Client
High-performance MQTT client for IoT device communication
"""

import asyncio
import json
import logging
from datetime import datetime
from typing import Dict, Any, Callable, Optional, List
from dataclasses import dataclass

import aiomqtt
from paho.mqtt import client as mqtt

from app.core.config import settings
from app.core.cache import get_redis_client

logger = logging.getLogger(__name__)


@dataclass
class MQTTMessage:
    """MQTT message structure"""
    topic: str
    payload: Dict[str, Any]
    qos: int
    timestamp: datetime
    client_id: str
    message_id: str


@dataclass
class DeviceStatus:
    """Device status structure"""
    device_id: str
    device_type: str
    status: str  # online, offline, error
    last_seen: datetime
    battery_level: Optional[float]
    signal_strength: Optional[float]
    location: Optional[Dict[str, float]]
    metadata: Dict[str, Any]


class MQTTClient:
    """Asynchronous MQTT client for MEEP 3.0 SUPREMO"""
    
    def __init__(self):
        self.client = None
        self.is_connected = False
        self.message_handlers = {}
        self.device_registry = {}
        self.connection_retry_count = 0
        self.max_retries = 5
        
    async def connect(self):
        """Connect to MQTT broker"""
        try:
            logger.info(f"🔌 Connecting to MQTT broker: {settings.MQTT_BROKER}:{settings.MQTT_PORT}")
            
            self.client = aiomqtt.Client(
                hostname=settings.MQTT_BROKER,
                port=settings.MQTT_PORT,
                username=settings.MQTT_USERNAME,
                password=settings.MQTT_PASSWORD,
                client_id=settings.MQTT_CLIENT_ID,
                keepalive=settings.MQTT_KEEPALIVE,
                clean_session=True
            )
            
            await self.client.__aenter__()
            self.is_connected = True
            self.connection_retry_count = 0
            
            # Subscribe to system topics
            await self._subscribe_to_system_topics()
            
            # Start message processing loop
            asyncio.create_task(self._message_loop())
            
            # Start device monitoring
            asyncio.create_task(self._device_monitoring_loop())
            
            logger.info("✅ MQTT client connected successfully")
            
        except Exception as e:
            logger.error(f"❌ MQTT connection failed: {str(e)}")
            self.is_connected = False
            
            # Retry connection
            if self.connection_retry_count < self.max_retries:
                self.connection_retry_count += 1
                retry_delay = min(30, 5 * self.connection_retry_count)
                logger.info(f"🔄 Retrying MQTT connection in {retry_delay}s (attempt {self.connection_retry_count}/{self.max_retries})")
                await asyncio.sleep(retry_delay)
                await self.connect()
    
    async def disconnect(self):
        """Disconnect from MQTT broker"""
        try:
            if self.client and self.is_connected:
                logger.info("🔌 Disconnecting from MQTT broker...")
                await self.client.__aexit__(None, None, None)
                self.is_connected = False
                logger.info("👋 MQTT client disconnected")
        except Exception as e:
            logger.error(f"❌ MQTT disconnect error: {str(e)}")
    
    async def _subscribe_to_system_topics(self):
        """Subscribe to system-wide MQTT topics"""
        try:
            system_topics = [
                "meep/devices/+/status",          # Device status updates
                "meep/pos/+/transaction",         # POS transactions
                "meep/printers/+/status",         # Printer status
                "meep/printers/+/job",           # Print jobs
                "meep/cashless/+/transaction",    # Cashless transactions
                "meep/cashless/+/topup",         # Card top-ups
                "meep/checkin/+/scan",           # Check-in scans
                "meep/sensors/+/data",           # Sensor data
                "meep/security/+/alert",         # Security alerts
                "meep/system/heartbeat",         # System heartbeat
                "meep/system/broadcast",         # System broadcasts
            ]
            
            for topic in system_topics:
                await self.client.subscribe(topic, qos=settings.MQTT_QOS)
                logger.debug(f"📡 Subscribed to topic: {topic}")
                
            logger.info(f"✅ Subscribed to {len(system_topics)} system topics")
            
        except Exception as e:
            logger.error(f"❌ Failed to subscribe to system topics: {str(e)}")
    
    async def _message_loop(self):
        """Main message processing loop"""
        logger.info("🔄 Starting MQTT message processing loop")
        
        try:
            async with self.client.messages() as messages:
                async for message in messages:
                    await self._handle_message(message)
                    
        except Exception as e:
            logger.error(f"❌ MQTT message loop error: {str(e)}")
            
            # Reconnect if disconnected
            if not self.is_connected:
                await self.connect()
    
    async def _handle_message(self, message):
        """Handle incoming MQTT message"""
        try:
            # Parse message
            topic = str(message.topic)
            
            try:
                payload = json.loads(message.payload.decode())
            except json.JSONDecodeError:
                payload = {"raw_data": message.payload.decode()}
            
            mqtt_message = MQTTMessage(
                topic=topic,
                payload=payload,
                qos=message.qos,
                timestamp=datetime.utcnow(),
                client_id=settings.MQTT_CLIENT_ID,
                message_id=f"msg_{int(datetime.utcnow().timestamp() * 1000000)}"
            )
            
            # Route message to appropriate handler
            await self._route_message(mqtt_message)
            
            # Cache recent messages
            await self._cache_message(mqtt_message)
            
        except Exception as e:
            logger.error(f"❌ Error handling MQTT message: {str(e)}")
    
    async def _route_message(self, message: MQTTMessage):
        """Route message to appropriate handler based on topic"""
        try:
            topic_parts = message.topic.split('/')
            
            if len(topic_parts) < 2:
                return
            
            category = topic_parts[1]  # devices, pos, printers, etc.
            
            # Device status updates
            if category == "devices" and len(topic_parts) >= 4 and topic_parts[3] == "status":
                await self._handle_device_status(message)
            
            # POS transactions
            elif category == "pos" and len(topic_parts) >= 4 and topic_parts[3] == "transaction":
                await self._handle_pos_transaction(message)
            
            # Printer status and jobs
            elif category == "printers":
                if len(topic_parts) >= 4:
                    if topic_parts[3] == "status":
                        await self._handle_printer_status(message)
                    elif topic_parts[3] == "job":
                        await self._handle_print_job(message)
            
            # Cashless transactions
            elif category == "cashless":
                if len(topic_parts) >= 4:
                    if topic_parts[3] == "transaction":
                        await self._handle_cashless_transaction(message)
                    elif topic_parts[3] == "topup":
                        await self._handle_cashless_topup(message)
            
            # Check-in scans
            elif category == "checkin" and len(topic_parts) >= 4 and topic_parts[3] == "scan":
                await self._handle_checkin_scan(message)
            
            # Sensor data
            elif category == "sensors" and len(topic_parts) >= 4 and topic_parts[3] == "data":
                await self._handle_sensor_data(message)
            
            # Security alerts
            elif category == "security" and len(topic_parts) >= 4 and topic_parts[3] == "alert":
                await self._handle_security_alert(message)
            
            # System messages
            elif category == "system":
                if len(topic_parts) >= 3:
                    if topic_parts[2] == "heartbeat":
                        await self._handle_system_heartbeat(message)
                    elif topic_parts[2] == "broadcast":
                        await self._handle_system_broadcast(message)
            
            # Custom handlers
            for topic_pattern, handler in self.message_handlers.items():
                if self._topic_matches(message.topic, topic_pattern):
                    await handler(message)
                    
        except Exception as e:
            logger.error(f"❌ Error routing MQTT message: {str(e)}")
    
    # Message Handlers
    async def _handle_device_status(self, message: MQTTMessage):
        """Handle device status updates"""
        try:
            topic_parts = message.topic.split('/')
            device_id = topic_parts[2]
            
            payload = message.payload
            
            device_status = DeviceStatus(
                device_id=device_id,
                device_type=payload.get('device_type', 'unknown'),
                status=payload.get('status', 'unknown'),
                last_seen=message.timestamp,
                battery_level=payload.get('battery_level'),
                signal_strength=payload.get('signal_strength'),
                location=payload.get('location'),
                metadata=payload.get('metadata', {})
            )
            
            # Update device registry
            self.device_registry[device_id] = device_status
            
            # Notify WebSocket clients
            await self._notify_websocket_clients('device_status', {
                'device_id': device_id,
                'status': device_status.status,
                'timestamp': message.timestamp.isoformat()
            })
            
            logger.debug(f"📱 Device status update: {device_id} -> {device_status.status}")
            
        except Exception as e:
            logger.error(f"❌ Error handling device status: {str(e)}")
    
    async def _handle_pos_transaction(self, message: MQTTMessage):
        """Handle POS transaction messages"""
        try:
            topic_parts = message.topic.split('/')
            pos_id = topic_parts[2]
            
            transaction_data = message.payload
            
            # Add metadata
            transaction_data.update({
                'pos_id': pos_id,
                'timestamp': message.timestamp.isoformat(),
                'source': 'mqtt'
            })
            
            # Notify WebSocket clients
            await self._notify_websocket_clients('pos_transaction', transaction_data)
            
            # Process transaction (could trigger AI fraud detection)
            asyncio.create_task(self._process_pos_transaction(transaction_data))
            
            logger.info(f"💳 POS transaction: {pos_id} - ${transaction_data.get('amount', 0)}")
            
        except Exception as e:
            logger.error(f"❌ Error handling POS transaction: {str(e)}")
    
    async def _handle_printer_status(self, message: MQTTMessage):
        """Handle printer status updates"""
        try:
            topic_parts = message.topic.split('/')
            printer_id = topic_parts[2]
            
            status_data = message.payload
            status_data.update({
                'printer_id': printer_id,
                'timestamp': message.timestamp.isoformat()
            })
            
            # Notify WebSocket clients
            await self._notify_websocket_clients('printer_status', status_data)
            
            logger.debug(f"🖨️ Printer status: {printer_id} -> {status_data.get('status', 'unknown')}")
            
        except Exception as e:
            logger.error(f"❌ Error handling printer status: {str(e)}")
    
    async def _handle_print_job(self, message: MQTTMessage):
        """Handle print job messages"""
        try:
            topic_parts = message.topic.split('/')
            printer_id = topic_parts[2]
            
            job_data = message.payload
            job_data.update({
                'printer_id': printer_id,
                'timestamp': message.timestamp.isoformat()
            })
            
            # Notify WebSocket clients
            await self._notify_websocket_clients('print_job', job_data)
            
            logger.info(f"📄 Print job: {printer_id} - {job_data.get('job_id', 'unknown')}")
            
        except Exception as e:
            logger.error(f"❌ Error handling print job: {str(e)}")
    
    async def _handle_cashless_transaction(self, message: MQTTMessage):
        """Handle cashless transaction messages"""
        try:
            topic_parts = message.topic.split('/')
            device_id = topic_parts[2]
            
            transaction_data = message.payload
            transaction_data.update({
                'device_id': device_id,
                'timestamp': message.timestamp.isoformat(),
                'source': 'mqtt'
            })
            
            # Notify WebSocket clients
            await self._notify_websocket_clients('cashless_transaction', transaction_data)
            
            logger.info(f"💰 Cashless transaction: {device_id} - ${transaction_data.get('amount', 0)}")
            
        except Exception as e:
            logger.error(f"❌ Error handling cashless transaction: {str(e)}")
    
    async def _handle_cashless_topup(self, message: MQTTMessage):
        """Handle cashless card top-up messages"""
        try:
            topic_parts = message.topic.split('/')
            device_id = topic_parts[2]
            
            topup_data = message.payload
            topup_data.update({
                'device_id': device_id,
                'timestamp': message.timestamp.isoformat()
            })
            
            # Notify WebSocket clients
            await self._notify_websocket_clients('cashless_topup', topup_data)
            
            logger.info(f"💳 Card top-up: {device_id} - ${topup_data.get('amount', 0)}")
            
        except Exception as e:
            logger.error(f"❌ Error handling cashless top-up: {str(e)}")
    
    async def _handle_checkin_scan(self, message: MQTTMessage):
        """Handle check-in scan messages"""
        try:
            topic_parts = message.topic.split('/')
            scanner_id = topic_parts[2]
            
            scan_data = message.payload
            scan_data.update({
                'scanner_id': scanner_id,
                'timestamp': message.timestamp.isoformat()
            })
            
            # Notify WebSocket clients
            await self._notify_websocket_clients('checkin_scan', scan_data)
            
            logger.info(f"🎫 Check-in scan: {scanner_id} - {scan_data.get('ticket_id', 'unknown')}")
            
        except Exception as e:
            logger.error(f"❌ Error handling check-in scan: {str(e)}")
    
    async def _handle_sensor_data(self, message: MQTTMessage):
        """Handle sensor data messages"""
        try:
            topic_parts = message.topic.split('/')
            sensor_id = topic_parts[2]
            
            sensor_data = message.payload
            sensor_data.update({
                'sensor_id': sensor_id,
                'timestamp': message.timestamp.isoformat()
            })
            
            # Process sensor data (could trigger alerts)
            asyncio.create_task(self._process_sensor_data(sensor_data))
            
            logger.debug(f"🌡️ Sensor data: {sensor_id} - {sensor_data.get('type', 'unknown')}")
            
        except Exception as e:
            logger.error(f"❌ Error handling sensor data: {str(e)}")
    
    async def _handle_security_alert(self, message: MQTTMessage):
        """Handle security alert messages"""
        try:
            topic_parts = message.topic.split('/')
            device_id = topic_parts[2]
            
            alert_data = message.payload
            alert_data.update({
                'device_id': device_id,
                'timestamp': message.timestamp.isoformat(),
                'severity': alert_data.get('severity', 'medium')
            })
            
            # Notify WebSocket clients with high priority
            await self._notify_websocket_clients('security_alert', alert_data, priority='high')
            
            logger.warning(f"🚨 Security alert: {device_id} - {alert_data.get('type', 'unknown')}")
            
        except Exception as e:
            logger.error(f"❌ Error handling security alert: {str(e)}")
    
    async def _handle_system_heartbeat(self, message: MQTTMessage):
        """Handle system heartbeat messages"""
        try:
            heartbeat_data = message.payload
            heartbeat_data['timestamp'] = message.timestamp.isoformat()
            
            # Update system status
            await self._update_system_status(heartbeat_data)
            
            logger.debug("💓 System heartbeat received")
            
        except Exception as e:
            logger.error(f"❌ Error handling system heartbeat: {str(e)}")
    
    async def _handle_system_broadcast(self, message: MQTTMessage):
        """Handle system broadcast messages"""
        try:
            broadcast_data = message.payload
            broadcast_data['timestamp'] = message.timestamp.isoformat()
            
            # Notify all WebSocket clients
            await self._notify_websocket_clients('system_broadcast', broadcast_data, broadcast=True)
            
            logger.info(f"📢 System broadcast: {broadcast_data.get('message', 'No message')}")
            
        except Exception as e:
            logger.error(f"❌ Error handling system broadcast: {str(e)}")
    
    # Publishing Methods
    async def publish(self, topic: str, payload: Dict[str, Any], qos: int = None):
        """Publish message to MQTT topic"""
        try:
            if not self.is_connected:
                logger.warning(f"⚠️ Cannot publish to {topic} - MQTT not connected")
                return False
            
            qos = qos or settings.MQTT_QOS
            message_json = json.dumps(payload, default=str)
            
            await self.client.publish(topic, message_json, qos=qos)
            
            logger.debug(f"📤 Published to {topic}: {len(message_json)} bytes")
            return True
            
        except Exception as e:
            logger.error(f"❌ Failed to publish to {topic}: {str(e)}")
            return False
    
    async def publish_device_command(self, device_id: str, command: str, params: Dict[str, Any] = None):
        """Publish command to specific device"""
        topic = f"meep/devices/{device_id}/command"
        payload = {
            'command': command,
            'params': params or {},
            'timestamp': datetime.utcnow().isoformat(),
            'sender': settings.MQTT_CLIENT_ID
        }
        
        return await self.publish(topic, payload)
    
    async def publish_printer_job(self, printer_id: str, job_data: Dict[str, Any]):
        """Publish print job to specific printer"""
        topic = f"meep/printers/{printer_id}/job"
        payload = {
            'job_id': job_data.get('job_id'),
            'content': job_data.get('content'),
            'format': job_data.get('format', 'text'),
            'priority': job_data.get('priority', 'normal'),
            'timestamp': datetime.utcnow().isoformat()
        }
        
        return await self.publish(topic, payload)
    
    async def publish_system_broadcast(self, message: str, level: str = "info"):
        """Publish system-wide broadcast message"""
        topic = "meep/system/broadcast"
        payload = {
            'message': message,
            'level': level,
            'timestamp': datetime.utcnow().isoformat(),
            'sender': settings.MQTT_CLIENT_ID
        }
        
        return await self.publish(topic, payload)
    
    # Utility Methods
    async def _device_monitoring_loop(self):
        """Monitor device health and connectivity"""
        logger.info("🔄 Starting device monitoring loop")
        
        while self.is_connected:
            try:
                current_time = datetime.utcnow()
                offline_devices = []
                
                # Check for offline devices
                for device_id, device_status in self.device_registry.items():
                    time_since_last_seen = (current_time - device_status.last_seen).total_seconds()
                    
                    if time_since_last_seen > 300:  # 5 minutes
                        if device_status.status != 'offline':
                            device_status.status = 'offline'
                            offline_devices.append(device_id)
                
                # Notify about offline devices
                if offline_devices:
                    await self._notify_websocket_clients('devices_offline', {
                        'device_ids': offline_devices,
                        'timestamp': current_time.isoformat()
                    })
                    
                    logger.warning(f"⚠️ Devices went offline: {', '.join(offline_devices)}")
                
                # Sleep before next check
                await asyncio.sleep(60)  # Check every minute
                
            except Exception as e:
                logger.error(f"❌ Device monitoring error: {str(e)}")
                await asyncio.sleep(60)
    
    async def _cache_message(self, message: MQTTMessage):
        """Cache recent MQTT messages"""
        try:
            redis = await get_redis_client()
            if not redis:
                return
            
            # Cache message for 1 hour
            cache_key = f"mqtt:messages:{message.topic.replace('/', ':')}"
            message_data = {
                'payload': message.payload,
                'timestamp': message.timestamp.isoformat(),
                'qos': message.qos
            }
            
            await redis.lpush(cache_key, json.dumps(message_data, default=str))
            await redis.ltrim(cache_key, 0, 100)  # Keep last 100 messages
            await redis.expire(cache_key, 3600)  # 1 hour TTL
            
        except Exception as e:
            logger.error(f"❌ Failed to cache MQTT message: {str(e)}")
    
    async def _notify_websocket_clients(self, event_type: str, data: Dict[str, Any], 
                                      priority: str = 'normal', broadcast: bool = False):
        """Notify WebSocket clients about MQTT events"""
        try:
            # Import here to avoid circular imports
            from app.main import app
            
            if hasattr(app.state, 'websocket_manager'):
                websocket_manager = app.state.websocket_manager
                
                message = {
                    'type': event_type,
                    'data': data,
                    'priority': priority,
                    'timestamp': datetime.utcnow().isoformat()
                }
                
                if broadcast:
                    await websocket_manager.broadcast(message)
                else:
                    await websocket_manager.send_to_group('mqtt_subscribers', message)
                    
        except Exception as e:
            logger.error(f"❌ Failed to notify WebSocket clients: {str(e)}")
    
    async def _process_pos_transaction(self, transaction_data: Dict[str, Any]):
        """Process POS transaction (fraud detection, etc.)"""
        try:
            # Import here to avoid circular imports
            from app.main import app
            
            if hasattr(app.state, 'ai_engine'):
                ai_engine = app.state.ai_engine
                
                # Run fraud detection
                fraud_result = await ai_engine.detect_transaction_fraud(transaction_data)
                
                if fraud_result['is_fraud']:
                    # Notify about potential fraud
                    await self._notify_websocket_clients('fraud_alert', {
                        'transaction_id': transaction_data.get('transaction_id'),
                        'risk_score': fraud_result['risk_score'],
                        'reasons': fraud_result['reasons']
                    }, priority='high')
                    
        except Exception as e:
            logger.error(f"❌ Failed to process POS transaction: {str(e)}")
    
    async def _process_sensor_data(self, sensor_data: Dict[str, Any]):
        """Process sensor data and trigger alerts if needed"""
        try:
            sensor_type = sensor_data.get('type')
            value = sensor_data.get('value')
            
            # Define thresholds
            thresholds = {
                'temperature': {'min': 10, 'max': 40},
                'humidity': {'min': 20, 'max': 80},
                'noise': {'max': 85},
                'air_quality': {'min': 50}
            }
            
            if sensor_type in thresholds:
                threshold = thresholds[sensor_type]
                alert_needed = False
                alert_type = 'warning'
                
                if 'min' in threshold and value < threshold['min']:
                    alert_needed = True
                    alert_type = 'low_value'
                elif 'max' in threshold and value > threshold['max']:
                    alert_needed = True
                    alert_type = 'high_value'
                
                if alert_needed:
                    await self._notify_websocket_clients('sensor_alert', {
                        'sensor_id': sensor_data.get('sensor_id'),
                        'type': sensor_type,
                        'value': value,
                        'alert_type': alert_type,
                        'threshold': threshold
                    }, priority='medium')
                    
        except Exception as e:
            logger.error(f"❌ Failed to process sensor data: {str(e)}")
    
    async def _update_system_status(self, heartbeat_data: Dict[str, Any]):
        """Update system status from heartbeat"""
        try:
            redis = await get_redis_client()
            if redis:
                await redis.setex(
                    'system:heartbeat', 
                    300,  # 5 minutes TTL
                    json.dumps(heartbeat_data, default=str)
                )
                
        except Exception as e:
            logger.error(f"❌ Failed to update system status: {str(e)}")
    
    def _topic_matches(self, topic: str, pattern: str) -> bool:
        """Check if topic matches pattern (supports wildcards)"""
        topic_parts = topic.split('/')
        pattern_parts = pattern.split('/')
        
        if len(topic_parts) != len(pattern_parts):
            return False
        
        for topic_part, pattern_part in zip(topic_parts, pattern_parts):
            if pattern_part == '+':
                continue  # Single level wildcard
            elif pattern_part == '#':
                return True  # Multi level wildcard
            elif topic_part != pattern_part:
                return False
        
        return True
    
    # Public API
    def add_message_handler(self, topic_pattern: str, handler: Callable):
        """Add custom message handler for specific topic pattern"""
        self.message_handlers[topic_pattern] = handler
        logger.info(f"📡 Added message handler for pattern: {topic_pattern}")
    
    def remove_message_handler(self, topic_pattern: str):
        """Remove message handler"""
        if topic_pattern in self.message_handlers:
            del self.message_handlers[topic_pattern]
            logger.info(f"📡 Removed message handler for pattern: {topic_pattern}")
    
    def get_device_status(self, device_id: str) -> Optional[DeviceStatus]:
        """Get current status of a device"""
        return self.device_registry.get(device_id)
    
    def get_all_devices(self) -> Dict[str, DeviceStatus]:
        """Get status of all registered devices"""
        return self.device_registry.copy()
    
    async def get_recent_messages(self, topic_pattern: str, limit: int = 10) -> List[Dict[str, Any]]:
        """Get recent messages for a topic pattern"""
        try:
            redis = await get_redis_client()
            if not redis:
                return []
            
            cache_key = f"mqtt:messages:{topic_pattern.replace('/', ':')}"
            messages = await redis.lrange(cache_key, 0, limit - 1)
            
            return [json.loads(msg) for msg in messages]
            
        except Exception as e:
            logger.error(f"❌ Failed to get recent messages: {str(e)}")
            return []


# Global MQTT client instance
mqtt_client = MQTTClient()