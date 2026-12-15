from fastapi.testclient import TestClient
from app.main import app

client = TestClient(app)


def test_health_endpoint() -> None:
    response = client.get("/api/v1/health")
    assert response.status_code == 200
    payload = response.json()
    assert payload["status"] == "ok"
    assert "environment" in payload


def test_protected_agents_requires_auth() -> None:
    response = client.get("/api/v1/agents")
    assert response.status_code == 401


def test_database_health_and_caller_contracts() -> None:
    db_res = client.get("/api/v1/health/databases")
    assert db_res.status_code == 200
    db_payload = db_res.json()
    assert "supabase" in db_payload and "mongodb" in db_payload

    cap_res = client.get("/api/v1/caller/capabilities")
    assert cap_res.status_code == 200
    assert cap_res.json()["nativeCellularInBrowser"] is False

    emg_res = client.post(
        "/api/v1/caller/webhooks/n8n",
        json={"callId": "test_emg", "phoneNumber": "911", "event": "incoming"},
    )
    assert emg_res.status_code == 200
    assert emg_res.json()["action"] == "bypass_emergency"
