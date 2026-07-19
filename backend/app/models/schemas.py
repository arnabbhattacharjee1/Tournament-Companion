from pydantic import BaseModel, Field
from typing import List, Optional

class TranslationRequest(BaseModel):
    text: str = Field(..., description="The source text to translate", min_length=1)
    source_language: str = Field(..., description="Language code of source, e.g. 'es'")
    target_language: str = Field(..., description="Language code of target, e.g. 'en'")
    session_id: Optional[str] = Field(None, description="Optional session identifier for dialog state tracking")

class TranslationResponse(BaseModel):
    translated_text: str = Field(..., description="The translated output text")
    source_language: str
    target_language: str
    cached: bool = Field(default=False, description="True if response was served from cache")

class Waypoint(BaseModel):
    node_id: str = Field(..., description="ID matching elements in stadium_map.svg")
    label: str = Field(..., description="Readable label of this checkpoint")
    x: float = Field(..., description="X coordinate of node")
    y: float = Field(..., description="Y coordinate of node")

class NavigationRequest(BaseModel):
    query: str = Field(..., description="Conversational location query, e.g. 'Where is the nearest wheelchair ramp from Gate A?'")
    current_location: str = Field(..., description="Starting point or section ID")
    accessibility_mode: bool = Field(default=False, description="Set True to prioritize wheelchair-accessible routes")
    session_id: Optional[str] = None

class NavigationResponse(BaseModel):
    instructions: List[str] = Field(..., description="Step-by-step descriptive instructions")
    path_nodes: List[str] = Field(..., description="List of SVG element IDs representing the path")
    waypoints: List[Waypoint] = Field(..., description="Geographical waypoint details along the route")
    accessible_route: bool = Field(..., description="Indicates if the returned path is optimized for accessibility")
    duration_estimate_minutes: int = Field(..., description="Estimated travel time in minutes")
    resolved_by_genai: bool = Field(..., description="True if query parsed and resolved via Vertex AI")

class RouteOption(BaseModel):
    transit_type: str = Field(..., description="Type of transit: Train, Bus, Rideshare, Walk")
    route_name: str = Field(..., description="Identifier for line or service")
    wait_time_minutes: int = Field(..., description="Current estimate of wait time")
    duration_minutes: int = Field(..., description="Duration of travel to destination")
    crowd_density: str = Field(..., description="Crowd density description: Low, Moderate, Heavy, Overloaded")
    status: str = Field(..., description="Active, Delayed, Suspended")

class TransitRequest(BaseModel):
    destination: str = Field(..., description="Travel destination, e.g. 'Downtown Hotel District' or 'Airport'")
    accessibility_mode: bool = Field(default=False, description="Set True to request accessible transit routes only")
    session_id: Optional[str] = None

class TransitResponse(BaseModel):
    recommended_gate: str = Field(..., description="Optimized exit gate from the stadium to avoid crowds")
    crowd_level_status: str = Field(..., description="Live egress crowd level: Low, Moderate, High, Severe")
    routes: List[RouteOption] = Field(..., description="List of active transit route options")
    egress_strategy_summary: str = Field(..., description="AI-generated post-match exit recommendations in markdown format")
    cached: bool = Field(default=False)

class LogisticsRequest(BaseModel):
    query: str = Field(..., description="Logistics question, emergency status report, or custom contingency lookup")
    current_location: str = Field(..., description="Current section or zone of reporter")
    session_id: Optional[str] = None

class LogisticsResponse(BaseModel):
    response_md: str = Field(..., description="Detailed instructions, protocols, or safety procedures in markdown")
    urgency_level: str = Field(..., description="Low, Medium, High, Emergency")
    action_required: bool = Field(..., description="True if action is requested immediately")
