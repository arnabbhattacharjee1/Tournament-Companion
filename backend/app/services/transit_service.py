import logging
import time
from typing import Dict, Any, List
from backend.app.services.maps_service import GoogleMapsService
from backend.app.models.schemas import RouteOption

logger = logging.getLogger("tournament_companion.transit_service")

class TransitService:
    @staticmethod
    def get_live_egress_metrics(match_minute: int = 95) -> Dict[str, Any]:
        """
        Simulates and calculates current egress crowd levels and bottlenecks
        based on match completion duration.
        """
        # Egress congestion peaks around match end (90' + 15' post-match)
        if match_minute < 80:
            crowd_level = "Low"
            congestion_factor = 1.0
            gate_status = {
                "GATE_A": "Clear",
                "GATE_B": "Clear",
                "GATE_C": "Clear",
                "GATE_D": "Clear"
            }
        elif match_minute < 90:
            crowd_level = "Moderate"
            congestion_factor = 1.5
            gate_status = {
                "GATE_A": "Moderate",
                "GATE_B": "Clear",
                "GATE_C": "Clear",
                "GATE_D": "Moderate"
            }
        elif match_minute < 105: # Peak egress window (0-15m post match)
            crowd_level = "Severe"
            congestion_factor = 3.0
            gate_status = {
                "GATE_A": "Congested (Bottleneck)",
                "GATE_B": "Moderate",
                "GATE_C": "Clear (Accessible Recommended)",
                "GATE_D": "Congested"
            }
        else: # Post peak (30m+ post match)
            crowd_level = "High"
            congestion_factor = 2.0
            gate_status = {
                "GATE_A": "Moderate",
                "GATE_B": "Clear",
                "GATE_C": "Clear",
                "GATE_D": "Clear"
            }

        # Recommend exit based on status
        recommended_gate = "GATE_C" if crowd_level == "Severe" else "GATE_B"

        return {
            "crowd_level_status": crowd_level,
            "congestion_factor": congestion_factor,
            "gate_status": gate_status,
            "recommended_gate": recommended_gate,
            "updated_at": time.time()
        }

    @staticmethod
    async def get_transit_options(
        destination: str,
        accessibility_mode: bool = False,
        match_minute: int = 95
    ) -> Dict[str, Any]:
        """
        Combines live Google Maps Routes with simulated crowd metrics to return
        an optimal exit strategy.
        """
        egress = TransitService.get_live_egress_metrics(match_minute)
        
        # Query maps routes (mock or live)
        routes_data = await GoogleMapsService.get_transit_routes(
            origin_lat_lng="40.8135,-74.0743", # MetLife Stadium center coords
            destination_lat_lng=destination,
            accessibility_mode=accessibility_mode
        )

        routes: List[RouteOption] = []
        for r in routes_data:
            # Adjust wait time and duration dynamically using the crowd congestion factor
            base_wait = r["wait_time_minutes"]
            adjusted_wait = int(base_wait * egress["congestion_factor"])
            
            # Rideshare suffers worst during congestion, rail is most resilient
            if r["transit_type"].lower() == "rideshare":
                adjusted_wait = int(base_wait * (egress["congestion_factor"] ** 2))
                r["status"] = "Delayed" if egress["congestion_factor"] > 1.5 else "Active"
            elif r["transit_type"].lower() == "train":
                adjusted_wait = int(base_wait * (1.1 if egress["congestion_factor"] > 2.0 else 1.0))
                
            routes.append(RouteOption(
                transit_type=r["transit_type"],
                route_name=r["route_name"],
                wait_time_minutes=adjusted_wait,
                duration_minutes=r["duration_minutes"],
                crowd_density=egress["crowd_level_status"] if r["transit_type"].lower() == "rideshare" or egress["congestion_factor"] > 2.0 else r["crowd_density"],
                status=r["status"]
            ))

        # Sort routes to recommend shortest total travel time (wait + duration)
        routes.sort(key=lambda x: (x.wait_time_minutes + x.duration_minutes))

        return {
            "recommended_gate": egress["recommended_gate"],
            "crowd_level_status": egress["crowd_level_status"],
            "routes": routes
        }
