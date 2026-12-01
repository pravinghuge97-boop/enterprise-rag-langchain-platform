import os
import pytest
import httpx
from dotenv import load_dotenv

load_dotenv()

BASE_URL = "http://localhost:8000"

@pytest.fixture(scope="session")
def auth_client():
    client = httpx.Client(base_url=BASE_URL, timeout=30.0)
    login_res = client.post("/api/auth/login", json={"identifier": "admin", "password": "admin123"})
    assert login_res.status_code == 200, f"Login failed: {login_res.text}"
    token = login_res.json()["token"]
    client.headers.update({"Authorization": f"Bearer {token}"})
    yield client
    client.close()

# ── 1. Auth Endpoint Tests ────────────────────────────────────────────────────
def test_login_success():
    with httpx.Client(base_url=BASE_URL, timeout=10.0) as client:
        res = client.post("/api/auth/login", json={"identifier": "admin", "password": "admin123"})
        assert res.status_code == 200
        data = res.json()
        assert "token" in data
        assert data["user"]["username"] == "admin"
        assert data["user"]["role"] == "admin"

def test_login_invalid_credentials():
    with httpx.Client(base_url=BASE_URL, timeout=10.0) as client:
        res = client.post("/api/auth/login", json={"identifier": "admin", "password": "wrongpassword"})
        assert res.status_code == 401

# ── 2. Collections & Ingestion Endpoints ───────────────────────────────────────
def test_list_collections(auth_client):
    res = auth_client.get("/api/collections")
    assert res.status_code == 200
    assert isinstance(res.json(), list)

def test_create_and_delete_collection(auth_client):
    create_res = auth_client.post("/api/collections", json={
        "name": "E2E Automated Test Collection",
        "description": "Created during automated unit testing"
    })
    assert create_res.status_code == 200
    col_data = create_res.json()
    assert col_data["name"] == "E2E Automated Test Collection"
    col_id = col_data["id"]

    # Delete collection
    del_res = auth_client.delete(f"/api/collections/{col_id}")
    assert del_res.status_code == 200

# ── 3. Models & Groq Catalog Endpoint ─────────────────────────────────────────
def test_models_catalog(auth_client):
    res = auth_client.get("/api/models/available")
    assert res.status_code == 200
    data = res.json()
    assert "providers" in data
    groq_provider = next((p for p in data["providers"] if p["id"] == "groq"), None)
    assert groq_provider is not None
    assert groq_provider["enabled"] is True
    model_ids = [m["id"] for m in groq_provider["models"]]
    assert any("gpt-oss" in m or "qwen" in m for m in model_ids)

# ── 4. Chat & Groq RAG Execution ──────────────────────────────────────────────
def test_chat_query_execution_with_groq(auth_client):
    # Create temporary collection
    create_res = auth_client.post("/api/collections", json={
        "name": "Chat Test Collection",
        "description": "Temp collection for testing Groq query"
    })
    assert create_res.status_code == 200
    col_id = create_res.json()["id"]

    try:
        chat_payload = {
            "collectionId": col_id,
            "query": "Briefly state what AI stands for.",
            "llmModel": "groq/gpt-oss-120b",
            "topK": 3,
            "threshold": 0.0
        }
        chat_res = auth_client.post("/api/chat", json=chat_payload)
        assert chat_res.status_code == 200
        data = chat_res.json()
        assert "answer" in data
        assert isinstance(data["answer"], str)
        assert len(data["answer"]) > 0
        assert "sources" in data
        assert isinstance(data["sources"], list)
    finally:
        # Cleanup
        auth_client.delete(f"/api/collections/{col_id}")

# ── 5. Analytics & Dashboard Endpoints ────────────────────────────────────────
def test_analytics_overview(auth_client):
    res = auth_client.get("/api/analytics")
    assert res.status_code == 200
    data = res.json()
    assert "total_queries" in data

def test_admin_users_list(auth_client):
    res = auth_client.get("/api/auth/users")
    assert res.status_code == 200
    users = res.json()
    assert any(u["username"] == "admin" for u in users)
