from fastapi.testclient import TestClient
from app.main import app


def test_root_health_and_capabilities() -> None:
    with TestClient(app) as client:
        health = client.get("/health")
        assert health.status_code == 200
        assert health.json()["status"] == "ok"

        caps = client.get("/api/v1/system/capabilities")
        assert caps.status_code == 200
        data = caps.json()
        assert data["auth"] is True
        assert data["mcp"] is True
        assert data["automations"] is True


def test_auth_register_session_and_protected_routes() -> None:
    with TestClient(app) as client:
        # Protected route rejects unauthenticated requests
        unauth = client.get("/api/v1/agents")
        assert unauth.status_code == 401

        reg = client.post(
            "/api/v1/auth/register",
            json={
                "displayName": "Test User",
                "email": "testuser@example.com",
                "password": "securepassword123",
            },
        )
        assert reg.status_code in (200, 201, 409)

        login = client.post(
            "/api/v1/auth/login",
            json={
                "email": "testuser@example.com",
                "password": "securepassword123",
            },
        )
        assert login.status_code == 200
        assert login.json()["authenticated"] is True

        session = client.get("/api/v1/auth/session")
        assert session.status_code == 200
        assert session.json()["authenticated"] is True

        agents = client.get("/api/v1/agents")
        assert agents.status_code == 200
        assert isinstance(agents.json(), list)
