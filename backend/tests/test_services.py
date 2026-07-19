import pytest
from backend.app.services.navigation_service import NavigationService
from backend.app.services.transit_service import TransitService
from backend.app.services.vertex_service import VertexAIService

def test_navigation_alias_resolution():
    # Build a sample node list from MetLife mock stadium
    from backend.app.services.maps_service import MOCK_STADIUMS
    nodes = MOCK_STADIUMS["metlife"]["accessibility_nodes"]

    assert NavigationService._resolve_node_id("Gate A", nodes) == "GATE_A"
    assert NavigationService._resolve_node_id("wheelchair restroom", nodes) == "RESTROOM_ACC_1"
    assert NavigationService._resolve_node_id("medical station", nodes) == "FIRST_AID"

def test_navigation_dijkstra_routing():
    # Test standard pathfinding
    path, waypoints, cost = NavigationService.find_shortest_path("GATE_A", "SEC_102", accessibility_mode=False)
    assert path[0] == "GATE_A"
    assert path[-1] == "SEC_102"
    assert len(path) > 1
    assert cost > 0

    # Test accessibility pathfinding
    path_acc, _, cost_acc = NavigationService.find_shortest_path("GATE_A", "SEC_102", accessibility_mode=True)
    assert path_acc[0] == "GATE_A"
    assert path_acc[-1] == "SEC_102"
    # An accessible path must only traverse accessible nodes
    from backend.app.services.maps_service import MOCK_STADIUMS
    nodes = MOCK_STADIUMS["metlife"]["accessibility_nodes"]
    for node in path_acc:
        assert nodes[node]["accessible"] is True

def test_transit_crowd_flow():
    # Egress metrics pre-match end (e.g. 70 mins)
    egress_early = TransitService.get_live_egress_metrics(match_minute=70)
    assert egress_early["crowd_level_status"] == "Low"
    assert egress_early["congestion_factor"] == 1.0

    # Egress metrics post-match (e.g. 95 mins)
    egress_peak = TransitService.get_live_egress_metrics(match_minute=95)
    assert egress_peak["crowd_level_status"] == "Severe"
    assert egress_peak["congestion_factor"] == 3.0
    assert egress_peak["recommended_gate"] == "GATE_C"

@pytest.mark.anyio
async def test_vertex_translation_fallback():
    translation = await VertexAIService.translate_text("where is the nearest restroom?", "en", "es")
    assert "baño" in translation.lower() or "translated" in translation.lower()
