"""
MEEP 3.0 SUPREMO - AI Engine
Integrated AI system for analytics, predictions, and intelligent insights
"""

import asyncio
import json
import logging
from datetime import datetime, timedelta
from typing import Dict, List, Any, Optional, Union
from dataclasses import dataclass, asdict

import openai
import numpy as np
import pandas as pd
from sklearn.ensemble import RandomForestRegressor, IsolationForest
from sklearn.preprocessing import StandardScaler
from sklearn.cluster import KMeans

from app.core.config import settings
from app.core.cache import get_redis_client

logger = logging.getLogger(__name__)


@dataclass
class PredictionResult:
    """AI prediction result structure"""
    prediction: Union[float, int, str]
    confidence: float
    factors: List[Dict[str, Any]]
    timestamp: datetime
    model_version: str
    metadata: Dict[str, Any]


@dataclass
class InsightResult:
    """AI insight result structure"""
    type: str  # trend, anomaly, opportunity, risk
    title: str
    description: str
    impact: str  # low, medium, high, critical
    recommendations: List[str]
    data: Dict[str, Any]
    confidence: float
    timestamp: datetime


@dataclass
class OptimizationResult:
    """AI optimization result structure"""
    metric: str
    current_value: float
    optimized_value: float
    improvement_percentage: float
    actions: List[Dict[str, Any]]
    timeline: str
    confidence: float


class AIEngine:
    """Intelligent AI engine for business analytics and predictions"""
    
    def __init__(self):
        self.openai_client = None
        self.models = {}
        self.scalers = {}
        self.is_initialized = False
        self.cache_ttl = 3600  # 1 hour
        
    async def initialize(self):
        """Initialize AI engine and load models"""
        try:
            if settings.AI_ENABLED and settings.OPENAI_API_KEY:
                openai.api_key = settings.OPENAI_API_KEY
                self.openai_client = openai
                logger.info("🤖 OpenAI client initialized")
            else:
                logger.warning("⚠️ AI features disabled - OpenAI API key not configured")
                return
            
            # Initialize ML models
            await self._initialize_ml_models()
            
            # Test OpenAI connection
            await self._test_openai_connection()
            
            self.is_initialized = True
            logger.info("✅ AI Engine initialized successfully")
            
        except Exception as e:
            logger.error(f"❌ AI Engine initialization failed: {str(e)}")
            self.is_initialized = False
    
    async def close(self):
        """Close AI engine and cleanup resources"""
        logger.info("🔄 AI Engine shutting down...")
        self.is_initialized = False
    
    async def _initialize_ml_models(self):
        """Initialize machine learning models"""
        try:
            # Sales prediction model
            self.models['sales_forecast'] = RandomForestRegressor(
                n_estimators=100,
                random_state=42,
                n_jobs=-1
            )
            
            # Demand prediction model
            self.models['demand_forecast'] = RandomForestRegressor(
                n_estimators=50,
                random_state=42,
                n_jobs=-1
            )
            
            # Anomaly detection model
            self.models['anomaly_detection'] = IsolationForest(
                contamination=0.1,
                random_state=42,
                n_jobs=-1
            )
            
            # Customer segmentation model
            self.models['customer_segmentation'] = KMeans(
                n_clusters=5,
                random_state=42,
                n_init=10
            )
            
            # Initialize scalers
            self.scalers['standard'] = StandardScaler()
            
            logger.info("📊 ML models initialized")
            
        except Exception as e:
            logger.error(f"❌ ML models initialization failed: {str(e)}")
    
    async def _test_openai_connection(self):
        """Test OpenAI API connection"""
        try:
            response = await asyncio.to_thread(
                self.openai_client.Completion.create,
                engine="text-davinci-003",
                prompt="Test connection",
                max_tokens=5
            )
            logger.info("🔗 OpenAI connection test successful")
        except Exception as e:
            logger.warning(f"⚠️ OpenAI connection test failed: {str(e)}")
    
    # Sales Analytics & Predictions
    async def predict_sales(self, 
                          event_data: Dict[str, Any], 
                          days_ahead: int = 7) -> PredictionResult:
        """Predict sales for upcoming days"""
        
        if not self.is_initialized:
            raise ValueError("AI Engine not initialized")
        
        cache_key = f"sales_prediction:{event_data.get('id', 'default')}:{days_ahead}"
        redis = await get_redis_client()
        
        # Check cache
        if redis:
            cached_result = await redis.get(cache_key)
            if cached_result:
                return PredictionResult(**json.loads(cached_result))
        
        try:
            # Prepare features
            features = self._extract_sales_features(event_data)
            
            # Use OpenAI for intelligent analysis
            analysis = await self._get_openai_sales_analysis(event_data, days_ahead)
            
            # ML prediction
            ml_prediction = self._ml_sales_prediction(features, days_ahead)
            
            # Combine predictions
            final_prediction = (analysis['prediction'] * 0.7 + ml_prediction * 0.3)
            
            result = PredictionResult(
                prediction=final_prediction,
                confidence=analysis['confidence'],
                factors=analysis['factors'],
                timestamp=datetime.utcnow(),
                model_version="1.0",
                metadata={
                    'days_ahead': days_ahead,
                    'event_id': event_data.get('id'),
                    'ml_prediction': ml_prediction,
                    'ai_prediction': analysis['prediction']
                }
            )
            
            # Cache result
            if redis:
                await redis.setex(
                    cache_key, 
                    self.cache_ttl, 
                    json.dumps(asdict(result), default=str)
                )
            
            return result
            
        except Exception as e:
            logger.error(f"❌ Sales prediction failed: {str(e)}")
            raise
    
    async def analyze_sales_trends(self, 
                                 sales_data: List[Dict[str, Any]], 
                                 period: str = "monthly") -> List[InsightResult]:
        """Analyze sales trends and generate insights"""
        
        if not self.is_initialized:
            return []
        
        try:
            # Prepare data for analysis
            df = pd.DataFrame(sales_data)
            
            insights = []
            
            # Trend analysis
            trend_insight = await self._analyze_sales_trend(df, period)
            if trend_insight:
                insights.append(trend_insight)
            
            # Anomaly detection
            anomalies = await self._detect_sales_anomalies(df)
            insights.extend(anomalies)
            
            # Opportunity identification
            opportunities = await self._identify_sales_opportunities(df)
            insights.extend(opportunities)
            
            return insights
            
        except Exception as e:
            logger.error(f"❌ Sales trend analysis failed: {str(e)}")
            return []
    
    # Event Analytics
    async def optimize_event_pricing(self, 
                                   event_data: Dict[str, Any], 
                                   market_data: Dict[str, Any]) -> OptimizationResult:
        """AI-powered event pricing optimization"""
        
        if not self.is_initialized:
            raise ValueError("AI Engine not initialized")
        
        try:
            # Get AI recommendations
            prompt = f"""
            Analyze this event data and recommend optimal pricing strategy:
            
            Event: {event_data}
            Market Data: {market_data}
            
            Consider factors like:
            - Historical demand patterns
            - Competitor pricing
            - Seasonal trends
            - Event capacity and costs
            - Target audience demographics
            
            Provide specific pricing recommendations with rationale.
            Format as JSON with current_price, recommended_price, reasoning, confidence_score.
            """
            
            response = await self._get_openai_response(prompt)
            analysis = json.loads(response)
            
            current_price = float(event_data.get('ticket_price', 0))
            recommended_price = float(analysis.get('recommended_price', current_price))
            
            improvement = ((recommended_price - current_price) / current_price * 100) if current_price > 0 else 0
            
            result = OptimizationResult(
                metric="ticket_pricing",
                current_value=current_price,
                optimized_value=recommended_price,
                improvement_percentage=improvement,
                actions=[
                    {
                        "action": "adjust_pricing",
                        "details": analysis.get('reasoning', ''),
                        "priority": "high" if abs(improvement) > 10 else "medium"
                    }
                ],
                timeline="immediate",
                confidence=analysis.get('confidence_score', 0.8)
            )
            
            return result
            
        except Exception as e:
            logger.error(f"❌ Event pricing optimization failed: {str(e)}")
            raise
    
    async def predict_event_attendance(self, 
                                     event_data: Dict[str, Any]) -> PredictionResult:
        """Predict event attendance based on various factors"""
        
        if not self.is_initialized:
            raise ValueError("AI Engine not initialized")
        
        try:
            # Feature extraction
            features = {
                'capacity': event_data.get('capacity', 0),
                'price': event_data.get('ticket_price', 0),
                'days_until_event': (
                    datetime.fromisoformat(event_data.get('date', datetime.now().isoformat())) - 
                    datetime.now()
                ).days,
                'marketing_budget': event_data.get('marketing_budget', 0),
                'artist_popularity': event_data.get('artist_popularity_score', 50),
                'weather_factor': 0.8,  # Would be from weather API
                'historical_attendance': event_data.get('avg_historical_attendance', 0.7)
            }
            
            # AI analysis
            prompt = f"""
            Predict event attendance based on these factors:
            {json.dumps(features, indent=2)}
            
            Consider:
            - Historical patterns
            - Market conditions
            - Competition
            - Seasonal trends
            - External factors
            
            Provide prediction as percentage of capacity, confidence score, and key factors.
            Format as JSON with predicted_attendance_percentage, confidence, key_factors.
            """
            
            response = await self._get_openai_response(prompt)
            analysis = json.loads(response)
            
            predicted_percentage = analysis.get('predicted_attendance_percentage', 75) / 100
            predicted_attendance = int(features['capacity'] * predicted_percentage)
            
            result = PredictionResult(
                prediction=predicted_attendance,
                confidence=analysis.get('confidence', 0.75),
                factors=analysis.get('key_factors', []),
                timestamp=datetime.utcnow(),
                model_version="1.0",
                metadata={
                    'predicted_percentage': predicted_percentage,
                    'capacity': features['capacity'],
                    'features_used': features
                }
            )
            
            return result
            
        except Exception as e:
            logger.error(f"❌ Attendance prediction failed: {str(e)}")
            raise
    
    # Fraud Detection
    async def detect_transaction_fraud(self, 
                                     transaction_data: Dict[str, Any]) -> Dict[str, Any]:
        """AI-powered fraud detection for transactions"""
        
        if not self.is_initialized:
            return {'is_fraud': False, 'confidence': 0.0, 'reasons': []}
        
        try:
            # Feature extraction for fraud detection
            features = {
                'amount': transaction_data.get('amount', 0),
                'time_of_day': datetime.now().hour,
                'merchant_category': transaction_data.get('category', 'unknown'),
                'user_history_score': transaction_data.get('user_score', 0.5),
                'location_risk': transaction_data.get('location_risk', 0.1),
                'device_trust': transaction_data.get('device_trust', 0.8)
            }
            
            # Rule-based checks
            fraud_indicators = []
            risk_score = 0.0
            
            # Amount checks
            if features['amount'] > 1000:  # High amount
                fraud_indicators.append("High transaction amount")
                risk_score += 0.3
                
            # Time checks
            if features['time_of_day'] < 6 or features['time_of_day'] > 23:  # Unusual hours
                fraud_indicators.append("Unusual transaction time")
                risk_score += 0.2
            
            # Location checks
            if features['location_risk'] > 0.7:
                fraud_indicators.append("High-risk location")
                risk_score += 0.4
            
            # Device checks
            if features['device_trust'] < 0.3:
                fraud_indicators.append("Untrusted device")
                risk_score += 0.3
            
            # AI analysis for complex patterns
            if risk_score > 0.3:
                ai_analysis = await self._get_ai_fraud_analysis(transaction_data, features)
                risk_score = max(risk_score, ai_analysis['risk_score'])
                fraud_indicators.extend(ai_analysis['indicators'])
            
            is_fraud = risk_score > 0.7
            
            result = {
                'is_fraud': is_fraud,
                'risk_score': min(risk_score, 1.0),
                'confidence': 0.85 if is_fraud else 0.9,
                'reasons': fraud_indicators,
                'action': 'block' if risk_score > 0.9 else 'review' if risk_score > 0.5 else 'allow',
                'timestamp': datetime.utcnow().isoformat()
            }
            
            return result
            
        except Exception as e:
            logger.error(f"❌ Fraud detection failed: {str(e)}")
            return {'is_fraud': False, 'confidence': 0.0, 'reasons': ['Analysis failed']}
    
    # Customer Analytics
    async def segment_customers(self, 
                              customer_data: List[Dict[str, Any]]) -> Dict[str, Any]:
        """AI-powered customer segmentation"""
        
        if not self.is_initialized or not customer_data:
            return {'segments': [], 'insights': []}
        
        try:
            df = pd.DataFrame(customer_data)
            
            # Feature engineering
            features = []
            for customer in customer_data:
                feature_vector = [
                    customer.get('total_spent', 0),
                    customer.get('events_attended', 0),
                    customer.get('avg_order_value', 0),
                    customer.get('days_since_last_purchase', 0),
                    customer.get('age', 30),
                    customer.get('loyalty_score', 0.5)
                ]
                features.append(feature_vector)
            
            # Normalize features
            features_normalized = self.scalers['standard'].fit_transform(features)
            
            # Perform clustering
            clusters = self.models['customer_segmentation'].fit_predict(features_normalized)
            
            # Analyze segments
            segments = []
            for i in range(self.models['customer_segmentation'].n_clusters):
                segment_customers = [customer_data[j] for j, cluster in enumerate(clusters) if cluster == i]
                
                if segment_customers:
                    segment_analysis = {
                        'segment_id': f"segment_{i}",
                        'size': len(segment_customers),
                        'characteristics': self._analyze_segment_characteristics(segment_customers),
                        'value_score': self._calculate_segment_value(segment_customers),
                        'recommendations': await self._get_segment_recommendations(segment_customers)
                    }
                    segments.append(segment_analysis)
            
            insights = await self._generate_segmentation_insights(segments)
            
            return {
                'segments': segments,
                'insights': insights,
                'total_customers': len(customer_data),
                'timestamp': datetime.utcnow().isoformat()
            }
            
        except Exception as e:
            logger.error(f"❌ Customer segmentation failed: {str(e)}")
            return {'segments': [], 'insights': []}
    
    # Helper methods
    def _extract_sales_features(self, event_data: Dict[str, Any]) -> List[float]:
        """Extract features for sales prediction"""
        return [
            event_data.get('capacity', 0),
            event_data.get('ticket_price', 0),
            event_data.get('marketing_spend', 0),
            event_data.get('days_until_event', 0),
            event_data.get('weather_score', 0.8),
            event_data.get('competitor_events', 0),
            event_data.get('historical_avg', 0)
        ]
    
    def _ml_sales_prediction(self, features: List[float], days_ahead: int) -> float:
        """Make ML-based sales prediction"""
        try:
            # Simple heuristic for demo (in production, use trained model)
            base_prediction = sum(features) * 0.1
            time_decay = max(0.5, 1 - (days_ahead * 0.05))
            return base_prediction * time_decay
        except:
            return 1000.0  # Default prediction
    
    async def _get_openai_sales_analysis(self, 
                                       event_data: Dict[str, Any], 
                                       days_ahead: int) -> Dict[str, Any]:
        """Get OpenAI-powered sales analysis"""
        try:
            prompt = f"""
            Analyze this event data and predict sales for the next {days_ahead} days:
            
            Event Data: {json.dumps(event_data, indent=2)}
            
            Consider factors like:
            - Historical performance
            - Market trends
            - Seasonality
            - Competition
            - Marketing effectiveness
            
            Provide prediction, confidence score (0-1), and key factors.
            Format as JSON with prediction, confidence, factors (list of strings).
            """
            
            response = await self._get_openai_response(prompt)
            return json.loads(response)
            
        except Exception as e:
            logger.error(f"❌ OpenAI sales analysis failed: {str(e)}")
            return {
                'prediction': 1000.0,
                'confidence': 0.5,
                'factors': ['Default prediction due to analysis error']
            }
    
    async def _get_openai_response(self, prompt: str, max_tokens: int = 1000) -> str:
        """Get response from OpenAI API"""
        try:
            response = await asyncio.to_thread(
                self.openai_client.Completion.create,
                engine=settings.OPENAI_MODEL.replace('gpt-', 'text-davinci-'),
                prompt=prompt,
                max_tokens=max_tokens,
                temperature=settings.OPENAI_TEMPERATURE,
                top_p=1,
                frequency_penalty=0,
                presence_penalty=0
            )
            
            return response.choices[0].text.strip()
            
        except Exception as e:
            logger.error(f"❌ OpenAI API call failed: {str(e)}")
            raise
    
    async def _analyze_sales_trend(self, df: pd.DataFrame, period: str) -> Optional[InsightResult]:
        """Analyze sales trend patterns"""
        try:
            if df.empty:
                return None
                
            # Calculate trend
            recent_sales = df['amount'].tail(7).mean() if len(df) >= 7 else df['amount'].mean()
            previous_sales = df['amount'].head(7).mean() if len(df) >= 14 else df['amount'].mean()
            
            trend_percentage = ((recent_sales - previous_sales) / previous_sales * 100) if previous_sales > 0 else 0
            
            if abs(trend_percentage) < 5:
                return None  # No significant trend
            
            trend_type = "positive" if trend_percentage > 0 else "negative"
            impact = "high" if abs(trend_percentage) > 20 else "medium" if abs(trend_percentage) > 10 else "low"
            
            return InsightResult(
                type="trend",
                title=f"Sales Trend - {trend_type.title()} {period.title()} Growth",
                description=f"Sales have {'increased' if trend_percentage > 0 else 'decreased'} by {abs(trend_percentage):.1f}% in recent {period}",
                impact=impact,
                recommendations=[
                    "Continue current strategy" if trend_percentage > 0 else "Investigate causes of decline",
                    "Analyze contributing factors",
                    "Consider scaling successful tactics"
                ],
                data={
                    'trend_percentage': trend_percentage,
                    'recent_average': recent_sales,
                    'previous_average': previous_sales
                },
                confidence=0.8,
                timestamp=datetime.utcnow()
            )
            
        except Exception as e:
            logger.error(f"❌ Sales trend analysis failed: {str(e)}")
            return None
    
    async def _detect_sales_anomalies(self, df: pd.DataFrame) -> List[InsightResult]:
        """Detect anomalies in sales data"""
        try:
            if len(df) < 10:
                return []
            
            # Simple anomaly detection using IQR
            Q1 = df['amount'].quantile(0.25)
            Q3 = df['amount'].quantile(0.75)
            IQR = Q3 - Q1
            
            lower_bound = Q1 - 1.5 * IQR
            upper_bound = Q3 + 1.5 * IQR
            
            anomalies = df[(df['amount'] < lower_bound) | (df['amount'] > upper_bound)]
            
            insights = []
            
            if len(anomalies) > 0:
                for _, anomaly in anomalies.iterrows():
                    anomaly_type = "high" if anomaly['amount'] > upper_bound else "low"
                    
                    insight = InsightResult(
                        type="anomaly",
                        title=f"Sales Anomaly Detected - {anomaly_type.title()} Value",
                        description=f"Unusual sales amount of {anomaly['amount']:.2f} detected",
                        impact="medium",
                        recommendations=[
                            "Investigate transaction details",
                            "Verify data accuracy",
                            "Check for system errors"
                        ],
                        data={
                            'anomaly_value': anomaly['amount'],
                            'expected_range': f"{lower_bound:.2f} - {upper_bound:.2f}",
                            'timestamp': anomaly.get('timestamp', datetime.utcnow().isoformat())
                        },
                        confidence=0.9,
                        timestamp=datetime.utcnow()
                    )
                    insights.append(insight)
            
            return insights[:5]  # Limit to 5 anomalies
            
        except Exception as e:
            logger.error(f"❌ Anomaly detection failed: {str(e)}")
            return []
    
    async def _identify_sales_opportunities(self, df: pd.DataFrame) -> List[InsightResult]:
        """Identify sales opportunities"""
        try:
            insights = []
            
            if df.empty:
                return insights
            
            # Low-performing time periods
            if 'timestamp' in df.columns:
                df['hour'] = pd.to_datetime(df['timestamp']).dt.hour
                hourly_sales = df.groupby('hour')['amount'].mean()
                
                low_hours = hourly_sales[hourly_sales < hourly_sales.mean() * 0.5]
                
                if len(low_hours) > 0:
                    insight = InsightResult(
                        type="opportunity",
                        title="Low-Performance Time Periods Identified",
                        description=f"Sales during hours {list(low_hours.index)} are significantly below average",
                        impact="medium",
                        recommendations=[
                            "Implement targeted promotions during low-performing hours",
                            "Analyze customer behavior patterns",
                            "Consider staffing adjustments"
                        ],
                        data={
                            'low_performance_hours': list(low_hours.index),
                            'average_sales': hourly_sales.mean()
                        },
                        confidence=0.7,
                        timestamp=datetime.utcnow()
                    )
                    insights.append(insight)
            
            return insights
            
        except Exception as e:
            logger.error(f"❌ Opportunity identification failed: {str(e)}")
            return []
    
    async def _get_ai_fraud_analysis(self, 
                                   transaction_data: Dict[str, Any], 
                                   features: Dict[str, Any]) -> Dict[str, Any]:
        """Get AI-powered fraud analysis"""
        try:
            prompt = f"""
            Analyze this transaction for potential fraud:
            
            Transaction: {json.dumps(transaction_data, indent=2)}
            Features: {json.dumps(features, indent=2)}
            
            Consider patterns that might indicate fraud and provide:
            - risk_score (0.0-1.0)
            - indicators (list of strings)
            - confidence (0.0-1.0)
            
            Format as JSON.
            """
            
            response = await self._get_openai_response(prompt, max_tokens=500)
            return json.loads(response)
            
        except Exception as e:
            logger.error(f"❌ AI fraud analysis failed: {str(e)}")
            return {
                'risk_score': 0.1,
                'indicators': [],
                'confidence': 0.5
            }
    
    def _analyze_segment_characteristics(self, customers: List[Dict[str, Any]]) -> Dict[str, Any]:
        """Analyze characteristics of a customer segment"""
        if not customers:
            return {}
        
        total_spent = [c.get('total_spent', 0) for c in customers]
        events_attended = [c.get('events_attended', 0) for c in customers]
        ages = [c.get('age', 30) for c in customers]
        
        return {
            'avg_total_spent': sum(total_spent) / len(total_spent),
            'avg_events_attended': sum(events_attended) / len(events_attended),
            'avg_age': sum(ages) / len(ages),
            'size': len(customers)
        }
    
    def _calculate_segment_value(self, customers: List[Dict[str, Any]]) -> float:
        """Calculate value score for a customer segment"""
        if not customers:
            return 0.0
        
        total_value = sum(c.get('total_spent', 0) for c in customers)
        avg_value = total_value / len(customers)
        
        # Normalize to 0-1 scale (assuming max customer value of 10000)
        return min(avg_value / 10000, 1.0)
    
    async def _get_segment_recommendations(self, customers: List[Dict[str, Any]]) -> List[str]:
        """Get AI recommendations for customer segment"""
        try:
            characteristics = self._analyze_segment_characteristics(customers)
            
            prompt = f"""
            Generate marketing recommendations for this customer segment:
            
            Segment Characteristics:
            - Size: {characteristics.get('size', 0)} customers
            - Average Spent: ${characteristics.get('avg_total_spent', 0):.2f}
            - Average Events Attended: {characteristics.get('avg_events_attended', 0):.1f}
            - Average Age: {characteristics.get('avg_age', 0):.0f}
            
            Provide 3-5 specific, actionable recommendations for engaging this segment.
            Format as JSON array of strings.
            """
            
            response = await self._get_openai_response(prompt, max_tokens=300)
            recommendations = json.loads(response)
            
            return recommendations if isinstance(recommendations, list) else []
            
        except Exception as e:
            logger.error(f"❌ Segment recommendations failed: {str(e)}")
            return ["Analyze segment behavior patterns", "Create targeted campaigns", "Monitor engagement metrics"]
    
    async def _generate_segmentation_insights(self, segments: List[Dict[str, Any]]) -> List[str]:
        """Generate insights from customer segmentation"""
        try:
            if not segments:
                return []
            
            insights = []
            
            # Find highest value segment
            highest_value_segment = max(segments, key=lambda s: s['value_score'])
            insights.append(f"Highest value segment has {highest_value_segment['size']} customers with value score {highest_value_segment['value_score']:.2f}")
            
            # Find largest segment
            largest_segment = max(segments, key=lambda s: s['size'])
            insights.append(f"Largest segment contains {largest_segment['size']} customers ({largest_segment['size']/sum(s['size'] for s in segments)*100:.1f}% of total)")
            
            return insights
            
        except Exception as e:
            logger.error(f"❌ Segmentation insights failed: {str(e)}")
            return []


# Global AI engine instance
ai_engine = AIEngine()