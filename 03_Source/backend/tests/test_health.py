"""Unit test untuk endpoint GET /api/health."""

import pytest
from fastapi.testclient import TestClient
from app.main import app


def test_health_check_endpoint():
    """Memastikan endpoint /api/health mengembalikan status 200 dan format JSON yang benar."""
    client = TestClient(app)
    response = client.get("/api/health")
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "ok"
    assert "model_loaded" in data
    assert "llm_available" in data
    assert data["version"] == "0.1.0"
