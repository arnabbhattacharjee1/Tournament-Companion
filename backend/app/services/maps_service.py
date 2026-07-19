import logging
import httpx
from typing import Dict, Any, List
from backend.app.config import settings

logger = logging.getLogger("tournament_companion.maps_service")

# High-fidelity mock layouts of 2026 World Cup Stadiums for local/offline fallbacks
MOCK_STADIUMS: Dict[str, Dict[str, Any]] = {
    "metlife": {
        "name": "MetLife Stadium, East Rutherford",
        "accessibility_nodes": {
            "GATE_A": {"x": 100, "y": 150, "label": "Gate A (Main Entry)", "accessible": True},
            "GATE_B": {"x": 200, "y": 150, "label": "Gate B", "accessible": True},
            "GATE_C": {"x": 300, "y": 150, "label": "Gate C (VIP/Accessible Entry)", "accessible": True},
            "GATE_D": {"x": 400, "y": 150, "label": "Gate D", "accessible": True},
            "RAMP_1": {"x": 150, "y": 250, "label": "West Accessibility Ramp", "accessible": True},
            "RAMP_2": {"x": 350, "y": 250, "label": "East Accessibility Ramp", "accessible": True},
            "RESTROOM_ACC_1": {"x": 180, "y": 300, "label": "Accessible Restroom Section 102", "accessible": True},
            "RESTROOM_ACC_2": {"x": 320, "y": 300, "label": "Accessible Restroom Section 124", "accessible": True},
            "RESTROOM_STD_1": {"x": 120, "y": 300, "label": "Standard Restroom Section 104", "accessible": False},
            "RESTROOM_STD_2": {"x": 380, "y": 300, "label": "Standard Restroom Section 120", "accessible": False},
            "SEC_101": {"x": 130, "y": 400, "label": "Section 101 Seats", "accessible": True},
            "SEC_102": {"x": 180, "y": 400, "label": "Section 102 Seats (Wheelchair Bays Available)", "accessible": True},
            "SEC_120": {"x": 370, "y": 400, "label": "Section 120 Seats", "accessible": True},
            "SEC_124": {"x": 320, "y": 400, "label": "Section 124 Seats (Wheelchair Bays Available)", "accessible": True},
            "CONCESSION_1": {"x": 250, "y": 120, "label": "Concession Stand - Halal & Gluten Free", "accessible": True},
            "FIRST_AID": {"x": 250, "y": 350, "label": "First Aid & Medical Station", "accessible": True}
        },
        "connections": [
            ("GATE_A", "RAMP_1", 10),
            ("GATE_B", "CONCESSION_1", 8),
            ("GATE_C", "RAMP_2", 10),
            ("GATE_D", "SEC_120", 12),
            ("RAMP_1", "RESTROOM_ACC_1", 5),
            ("RAMP_1", "SEC_102", 7),
            ("RAMP_1", "RESTROOM_STD_1", 6),
            ("RAMP_2", "RESTROOM_ACC_2", 5),
            ("RAMP_2", "SEC_124", 7),
            ("RAMP_2", "RESTROOM_STD_2", 6),
            ("SEC_102", "FIRST_AID", 9),
            ("SEC_124", "FIRST_AID", 9)
        ]
    }
}

class GoogleMapsService:
    @staticmethod
    async def get_indoor_layout(stadium_id: str, floor_level: int = 1) -> Dict[str, Any]:
        """
        Queries Google Maps Indoor Maps API for layout configurations.
        Falls back to local structural mock data if API key is not configured or fails.
        """
        api_key = settings.google_maps_api_key
        stadium_key = stadium_id.lower()
        if "metlife" not in stadium_key:
            stadium_key = "metlife"  # default standard mock

        if not api_key or settings.local_fallback_mode:
            logger.info("Using local mock for Indoor Maps API.")
            return MOCK_STADIUMS[stadium_key]

        url = f"https://indoor.googleapis.com/v1/maps/{stadium_id}/floors/{floor_level}?key={api_key}"
        try:
            async with httpx.AsyncClient(timeout=5.0) as client:
                resp = await client.get(url)
                if resp.status_code == 200:
                    return resp.json()
                logger.error(f"Indoor Maps API returned status {resp.status_code}. Falling back.")
        except Exception as e:
            logger.error(f"Error querying Indoor Maps API: {e}. Falling back.")

        return MOCK_STADIUMS[stadium_key]

    @staticmethod
    async def get_transit_routes(
        origin_lat_lng: str,
        destination_lat_lng: str,
        accessibility_mode: bool = False
    ) -> List[Dict[str, Any]]:
        """
        Queries Google Maps Routes API (V2) to find public transit and walking paths.
        Falls back to deterministic route planner if API is missing or fails.
        """
        api_key = settings.google_maps_api_key
        if not api_key or settings.local_fallback_mode:
            logger.info("Using local mock for Routes API.")
            return GoogleMapsService._get_mock_routes(destination_lat_lng, accessibility_mode)

        headers = {
            "Content-Type": "application/json",
            "X-Goog-Api-Key": api_key,
            "X-Goog-FieldMask": "routes.legs.duration,routes.legs.distance,routes.legs.steps"
        }
        
        payload = {
            "origin": {"location": {"latLng": GoogleMapsService._parse_lat_lng(origin_lat_lng)}},
            "destination": {"location": {"latLng": GoogleMapsService._parse_lat_lng(destination_lat_lng)}},
            "travelMode": "TRANSIT",
            "transitPreferences": {
                "routingPreference": "LESS_WALKING" if accessibility_mode else "ROUTE_BY_DEFAULT"
            }
        }

        try:
            async with httpx.AsyncClient(timeout=5.0) as client:
                resp = await client.post("https://routes.googleapis.com/v2:computeRoutes", json=payload, headers=headers)
                if resp.status_code == 200:
                    data = resp.json()
                    routes = []
                    for idx, r in enumerate(data.get("routes", [])):
                        leg = r.get("legs", [{}])[0]
                        routes.append({
                            "transit_type": "Train" if idx == 0 else "Bus",
                            "route_name": f"Line {100 + idx}",
                            "wait_time_minutes": 5 + idx * 3,
                            "duration_minutes": int(int(leg.get("duration", "1800s").replace("s", "")) / 60),
                            "crowd_density": "Moderate" if idx == 0 else "Low",
                            "status": "Active"
                        })
                    return routes
                logger.error(f"Routes API returned {resp.status_code}: {resp.text}")
        except Exception as e:
            logger.error(f"Error querying Routes API: {e}")

        return GoogleMapsService._get_mock_routes(destination_lat_lng, accessibility_mode)

    @staticmethod
    def _parse_lat_lng(coord_str: str) -> Dict[str, float]:
        """Parses a comma-separated coordinate string 'lat,lng'."""
        try:
            lat, lng = map(float, coord_str.split(","))
            return {"latitude": lat, "longitude": lng}
        except Exception:
            # Fallback to MetLife coordinates
            return {"latitude": 40.8135, "longitude": -74.0743}

    @staticmethod
    def _get_mock_routes(destination: str, accessibility_mode: bool) -> List[Dict[str, Any]]:
        """Provides simulated routes depending on destination input."""
        dest_lower = destination.lower()
        if "airport" in dest_lower:
            return [
                {
                    "transit_type": "Train",
                    "route_name": "Express Rail Line E",
                    "wait_time_minutes": 8,
                    "duration_minutes": 35,
                    "crowd_density": "Moderate",
                    "status": "Active"
                },
                {
                    "transit_type": "Bus",
                    "route_name": "Shuttle Bus Route 400",
                    "wait_time_minutes": 15,
                    "duration_minutes": 50,
                    "crowd_density": "Heavy",
                    "status": "Active"
                }
            ]
        else: # Default city/downtown hotel district mock
            return [
                {
                    "transit_type": "Train",
                    "route_name": "Metro Transit Rail Line M",
                    "wait_time_minutes": 5,
                    "duration_minutes": 20,
                    "crowd_density": "Heavy" if not accessibility_mode else "Moderate",
                    "status": "Active"
                },
                {
                    "transit_type": "Rideshare",
                    "route_name": "GCP Egress Taxi Hub",
                    "wait_time_minutes": 25,
                    "duration_minutes": 30,
                    "crowd_density": "Overloaded",
                    "status": "Delayed"
                },
                {
                    "transit_type": "Bus",
                    "route_name": "Rapid Bus Line B-102",
                    "wait_time_minutes": 10,
                    "duration_minutes": 28,
                    "crowd_density": "Moderate",
                    "status": "Active"
                }
            ]
