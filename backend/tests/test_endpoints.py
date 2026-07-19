import pytest
from fastapi.testclient import TestClient
from backend.app.main import app

client = TestClient(app)

def test_health_check():
    response = client.get("/api/health")
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "healthy"
    assert data["project"] == "tournament-companion-502915"

def test_translate_endpoint():
    payload = {
        "text": "where is the nearest restroom?",
        "source_language": "en",
        "target_language": "es"
    }
    response = client.post("/api/translate", json=payload)
    assert response.status_code == 200
    data = response.json()
    assert "translated_text" in data
    assert data["source_language"] == "en"
    assert data["target_language"] == "es"

def test_navigate_endpoint():
    payload = {
        "query": "find wheelchair ramp from Gate A",
        "current_location": "GATE_A",
        "accessibility_mode": True
    }
    response = client.post("/api/navigate", json=payload)
    assert response.status_code == 200
    data = response.json()
    assert "instructions" in data
    assert len(data["instructions"]) > 0
    assert "path_nodes" in data
    assert "waypoints" in data
    assert data["accessible_route"] is True

def test_transit_endpoint():
    payload = {
        "destination": "Downtown Hotel District",
        "accessibility_mode": False
    }
    response = client.post("/api/transit", json=payload)
    assert response.status_code == 200
    data = response.json()
    assert "recommended_gate" in data
    assert "crowd_level_status" in data
    assert "routes" in data
    assert len(data["routes"]) > 0

def test_logistics_emergency_endpoint():
    payload = {
        "query": "Volunteers reporting smoke in West Ramp 1. Provide evacuation protocols.",
        "current_location": "SEC_102"
    }
    response = client.post("/api/logistics", json=payload)
    assert response.status_code == 200
    data = response.json()
    assert "response_md" in data
    assert data["urgency_level"] == "Emergency"
    assert data["action_required"] is True
