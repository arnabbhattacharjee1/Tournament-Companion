import logging
import json
import time
from typing import Dict, Any, Optional
from backend.app.config import settings

# Setup logging
logger = logging.getLogger("tournament_companion.db_service")
logging.basicConfig(level=logging.INFO)

# In-Memory Cache Fallbacks (for local fallback mode / offline development)
_local_cache: Dict[str, str] = {}
_local_sessions: Dict[str, Dict[str, Any]] = {}
_local_rate_limits: Dict[str, list] = {}

# Initialize Firestore Client
firestore_client = None
if not settings.local_fallback_mode:
    try:
        from google.cloud import firestore
        # Initializes with settings.gcp_project_id automatically or via ADC
        firestore_client = firestore.Client(
            project=settings.gcp_project_id,
            database=settings.firestore_database
        )
        logger.info("Firestore client initialized successfully.")
    except Exception as e:
        logger.warning(f"Failed to initialize Firestore Client: {e}. Falling back to in-memory sessions.")
else:
    logger.info("Running in local fallback mode. Using in-memory sessions instead of Firestore.")

# Initialize Redis Client
redis_client = None
if not settings.local_fallback_mode:
    try:
        import redis
        # Cloud Memorystore Redis connection
        redis_client = redis.Redis(
            host=settings.redis_host,
            port=settings.redis_port,
            password=settings.redis_password,
            ssl=settings.redis_ssl,
            decode_responses=True,
            socket_timeout=2.0
        )
        # Test connection
        redis_client.ping()
        logger.info("Redis client connected successfully to Memorystore.")
    except Exception as e:
        logger.warning(f"Failed to connect to Redis: {e}. Falling back to in-memory prompt cache.")
        redis_client = None
else:
    logger.info("Running in local fallback mode. Using in-memory caching instead of Memorystore.")

class DatabaseService:
    @staticmethod
    def get_session(session_id: str) -> Dict[str, Any]:
        """Retrieve session data from Firestore or local fallback."""
        if not session_id:
            return {}

        if firestore_client:
            try:
                doc_ref = firestore_client.collection("sessions").document(session_id)
                doc = doc_ref.get()
                if doc.exists:
                    return doc.to_dict() or {}
            except Exception as e:
                logger.error(f"Error reading session from Firestore: {e}")

        # Fallback
        return _local_sessions.get(session_id, {})

    @staticmethod
    def update_session(session_id: str, data: Dict[str, Any]) -> None:
        """Update session data in Firestore or local fallback."""
        if not session_id:
            return

        if firestore_client:
            try:
                doc_ref = firestore_client.collection("sessions").document(session_id)
                doc_ref.set(data, merge=True)
                return
            except Exception as e:
                logger.error(f"Error writing session to Firestore: {e}")

        # Fallback
        if session_id not in _local_sessions:
            _local_sessions[session_id] = {}
        _local_sessions[session_id].update(data)

    @staticmethod
    def get_cached_response(cache_key: str) -> Optional[str]:
        """Fetch cached query response from Redis or local in-memory cache."""
        if redis_client:
            try:
                return redis_client.get(cache_key)
            except Exception as e:
                logger.error(f"Error reading from Redis: {e}")

        # Fallback
        return _local_cache.get(cache_key)

    @staticmethod
    def set_cached_response(cache_key: str, val: str, ttl_seconds: int = 300) -> None:
        """Store query response in Redis or local in-memory cache."""
        if redis_client:
            try:
                redis_client.set(cache_key, val, ex=ttl_seconds)
                return
            except Exception as e:
                logger.error(f"Error writing to Redis: {e}")

        # Fallback
        _local_cache[cache_key] = val
        # Implement a basic expiry simulation on read is possible, but for simplicity:
        logger.debug(f"Saved response locally for key {cache_key}")

    @staticmethod
    def check_rate_limit(client_ip: str, limit: int = 20, window_seconds: int = 60) -> bool:
        """
        Check rate limit for client IP.
        Returns True if request is allowed, False if throttled.
        """
        current_time = time.time()
        
        if redis_client:
            try:
                key = f"rate_limit:{client_ip}"
                # Multi-transaction for atomic check
                pipe = redis_client.pipeline()
                pipe.zremrangebyscore(key, 0, current_time - window_seconds)
                pipe.zcard(key)
                pipe.zadd(key, {str(current_time): current_time})
                pipe.expire(key, window_seconds + 5)
                results = pipe.execute()
                
                request_count = results[1]
                if request_count >= limit:
                    # Over limit
                    return False
                return True
            except Exception as e:
                logger.error(f"Error executing rate limit on Redis: {e}. Falling back to local check.")

        # In-Memory fallback rate limiting
        if client_ip not in _local_rate_limits:
            _local_rate_limits[client_ip] = []
        
        # Filter older timestamps
        _local_rate_limits[client_ip] = [t for t in _local_rate_limits[client_ip] if t > current_time - window_seconds]
        
        if len(_local_rate_limits[client_ip]) >= limit:
            return False
            
        _local_rate_limits[client_ip].append(current_time)
        return True
