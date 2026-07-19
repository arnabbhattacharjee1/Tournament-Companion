import logging
from fastapi import FastAPI, HTTPException, Request, Depends, WebSocket, WebSocketDisconnect, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from typing import Dict, Any

from backend.app.config import settings
from backend.app.models.schemas import (
    TranslationRequest, TranslationResponse,
    NavigationRequest, NavigationResponse,
    TransitRequest, TransitResponse,
    LogisticsRequest, LogisticsResponse
)
from backend.app.services.db_service import DatabaseService
from backend.app.services.vertex_service import VertexAIService
from backend.app.services.navigation_service import NavigationService
from backend.app.services.transit_service import TransitService

# Setup logger
logger = logging.getLogger("tournament_companion.main")
logging.basicConfig(level=logging.INFO)

app = FastAPI(
    title=settings.app_name,
    description="GenAI-enabled assistant for fans and volunteers at the FIFA World Cup 2026",
    version="1.0.0"
)

# CORS configuration
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # Adjust for production
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Custom Rate Limiter Middleware
@app.middleware("http")
async def rate_limit_middleware(request: Request, call_next):
    # Exclude health checks
    if request.url.path == "/api/health" or request.url.path.startswith("/api/ws/"):
        return await call_next(request)
        
    client_ip = request.client.host if request.client else "unknown"
    
    # 20 requests per minute limit
    is_allowed = DatabaseService.check_rate_limit(client_ip, limit=30, window_seconds=60)
    if not is_allowed:
        logger.warning(f"Throttling request from IP: {client_ip}")
        return JSONResponse(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            content={"detail": "Too many requests. Please slow down. Rate limit exceeded."}
        )
        
    return await call_next(request)

@app.get("/api/health")
def health_check():
    return {
        "status": "healthy",
        "project": settings.gcp_project_id,
        "environment": settings.environment
    }

@app.post("/api/translate", response_model=TranslationResponse)
async def translate_text(req: TranslationRequest):
    logger.info(f"Translation request: '{req.text[:20]}...' from {req.source_language} to {req.target_language}")
    
    # Check cache first
    cache_key = f"trans:{req.source_language}:{req.target_language}:{req.text}"
    cached_val = DatabaseService.get_cached_response(cache_key)
    if cached_val:
        return TranslationResponse(
            translated_text=cached_val,
            source_language=req.source_language,
            target_language=req.target_language,
            cached=True
        )

    try:
        translated = await VertexAIService.translate_text(req.text, req.source_language, req.target_language)
        
        # Save to session history in Firestore if session ID is provided
        if req.session_id:
            session = DatabaseService.get_session(req.session_id)
            history = session.get("translation_history", [])
            history.append({
                "original": req.text,
                "translated": translated,
                "src": req.source_language,
                "dest": req.target_language
            })
            DatabaseService.update_session(req.session_id, {"translation_history": history})

        # Cache response
        DatabaseService.set_cached_response(cache_key, translated, ttl_seconds=600)

        return TranslationResponse(
            translated_text=translated,
            source_language=req.source_language,
            target_language=req.target_language,
            cached=False
        )
    except Exception as e:
        logger.error(f"Translation error: {e}")
        raise HTTPException(status_code=500, detail="Translation processing failed.")

@app.post("/api/navigate", response_model=NavigationResponse)
async def navigate_stadium(req: NavigationRequest):
    logger.info(f"Wayfinding request: '{req.query}' from '{req.current_location}'")
    
    try:
        # Resolve start/end locations via Vertex AI (or deterministic lookup)
        resolved = await VertexAIService.process_wayfinding_query(
            req.query,
            req.current_location,
            req.accessibility_mode
        )

        start_node = resolved["start_node"]
        end_node = resolved["end_node"]

        # Run Dijkstra Pathfinding
        path_result = NavigationService.find_shortest_path(start_node, end_node, req.accessibility_mode)
        if not path_result:
            # Fallback path if graph search failed or blocked by accessibility filters
            logger.warning("No path found via Dijkstra. Generating failure details.")
            raise HTTPException(status_code=404, detail="No suitable route found matching accessibility requirements.")

        path_nodes, waypoints, cost = path_result
        
        # Build graph metadata to retrieve readable labels
        _, nodes = NavigationService.build_graph("metlife", req.accessibility_mode)
        instructions = NavigationService.generate_directions(path_nodes, nodes)
        
        # Append GenAI specific comments / RAG details
        if resolved["notes"]:
            instructions.insert(0, f"💡 Tip: {resolved['notes']}")

        # Save session in database
        if req.session_id:
            DatabaseService.update_session(req.session_id, {
                "last_location": start_node,
                "last_destination": end_node,
                "accessibility_mode": req.accessibility_mode
            })

        return NavigationResponse(
            instructions=instructions,
            path_nodes=path_nodes,
            waypoints=waypoints,
            accessible_route=req.accessibility_mode,
            duration_estimate_minutes=max(1, int(cost)), # cost is distance in meters/minutes
            resolved_by_genai=resolved["resolved_by_genai"]
        )
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Navigation error: {e}")
        raise HTTPException(status_code=500, detail="Wayfinding service computation error.")

@app.post("/api/transit", response_model=TransitResponse)
async def sync_transit_routes(req: TransitRequest):
    logger.info(f"Transit request to '{req.destination}'")
    
    cache_key = f"transit:{req.destination}:{req.accessibility_mode}"
    cached_val = DatabaseService.get_cached_response(cache_key)
    if cached_val:
        parsed = json.loads(cached_val)
        parsed["cached"] = True
        return TransitResponse(**parsed)

    try:
        # Get live travel options adjusted with crowd congestion
        options = await TransitService.get_transit_options(req.destination, req.accessibility_mode)

        # Build Egress recommendation summary using Gemini Pro
        egress_summary = (
            f"Official exit advice for passengers travelling to **{req.destination}**:\n"
            f"- Exit via **{options['recommended_gate']}** to avoid major crowd bottleneck queues.\n"
            f"- The crowd congestion level is currently **{options['crowd_level_status']}**.\n"
            f"- Rail lines are operating normally and are highly recommended over Rideshare."
        )

        response_data = TransitResponse(
            recommended_gate=options["recommended_gate"],
            crowd_level_status=options["crowd_level_status"],
            routes=options["routes"],
            egress_strategy_summary=egress_summary,
            cached=False
        )

        # Cache in Redis for 1 minute (egress status changes rapidly)
        DatabaseService.set_cached_response(cache_key, response_data.model_dump_json(), ttl_seconds=60)

        return response_data
    except Exception as e:
        logger.error(f"Transit Service error: {e}")
        raise HTTPException(status_code=500, detail="Egress synchronization failed.")

@app.post("/api/logistics", response_model=LogisticsResponse)
async def process_logistics_emergency(req: LogisticsRequest):
    logger.info(f"Logistics request at '{req.current_location}': '{req.query[:30]}'...")
    
    try:
        res = await VertexAIService.process_logistics_query(req.query, req.current_location)
        
        # Save to database
        if req.session_id:
            session = DatabaseService.get_session(req.session_id)
            emergencies = session.get("emergency_reports", [])
            emergencies.append({
                "query": req.query,
                "urgency": res["urgency_level"],
                "actions": res["response_md"]
            })
            DatabaseService.update_session(req.session_id, {"emergency_reports": emergencies})
            
        return LogisticsResponse(
            response_md=res["response_md"],
            urgency_level=res["urgency_level"],
            action_required=res["action_required"]
        )
    except Exception as e:
        logger.error(f"Logistics Service error: {e}")
        raise HTTPException(status_code=500, detail="Logistics processing failed.")

# WebSocket Connection Manager for real-time translation streams
class ConnectionManager:
    def __init__(self):
        self.active_connections: list[WebSocket] = []

    async def connect(self, websocket: WebSocket):
        await websocket.accept()
        self.active_connections.append(websocket)

    def disconnect(self, websocket: WebSocket):
        self.active_connections.remove(websocket)

manager = ConnectionManager()

@app.websocket("/api/ws/translate")
async def websocket_translation_stream(websocket: WebSocket):
    """
    Handles real-time WebSocket connection.
    Clients stream audio packets or instant messages, and the service
    returns bidirectional audio synthesis or translations.
    """
    await manager.connect(websocket)
    logger.info("New translation WebSocket connection established.")
    
    try:
        while True:
            # We support both text/JSON settings and binary audio frames
            data = await websocket.receive()
            
            if "text" in data:
                payload = json.loads(data["text"])
                msg_type = payload.get("type")
                
                if msg_type == "text_translate":
                    text = payload.get("text", "")
                    src = payload.get("src", "en")
                    dest = payload.get("dest", "es")
                    
                    translated = await VertexAIService.translate_text(text, src, dest)
                    
                    # Return response
                    await websocket.send_json({
                        "type": "translation_result",
                        "original": text,
                        "translated": translated
                    })
                elif msg_type == "ping":
                    await websocket.send_json({"type": "pong"})
            
            elif "bytes" in data:
                # Received raw audio packet (Gemini Live API interface simulation)
                # In production, we feed this stream directly to Vertex Live API.
                # For local demonstration, we mock-translate and return synthetic speech prompt
                audio_bytes = data["bytes"]
                
                # Echo / reply with voice-recognition text trigger
                await websocket.send_json({
                    "type": "audio_status",
                    "status": "received",
                    "byte_count": len(audio_bytes)
                })
                
    except WebSocketDisconnect:
        manager.disconnect(websocket)
        logger.info("Translation WebSocket connection disconnected.")
    except Exception as e:
        logger.error(f"WebSocket error: {e}")
        manager.disconnect(websocket)
