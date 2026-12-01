import os
import sys
import pytest
from fastapi.testclient import TestClient

# Add rag_flow to sys.path
sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "rag_flow")))

from app import app
from services.auth_service import authenticate, create_user, generate_token
from services.llm_service import get_llm_instance, generate_answer
from services.embedding_service import EmbeddingService
from utils.db import init_db

@pytest.fixture(scope="session", autouse=True)
def setup_database():
    init_db()

client = TestClient(app)

# ── 1. Authentication Unit Tests ──────────────────────────────────────────────
def test_admin_auth():
    """Verify admin login succeeds and token generation works."""
    user = authenticate("admin", "admin123")
    assert user is not None
    assert user["username"] == "admin"
    token = generate_token(user["id"])
    assert token is not None and len(token) > 0

def test_invalid_auth():
    """Verify invalid password throws error."""
    with pytest.raises(ValueError, match="Invalid credentials"):
        authenticate("admin", "wrongpassword")

# ── 2. Groq LLM Unit Tests ────────────────────────────────────────────────────
def test_groq_llm_generation():
    """Verify Groq LLM instance successfully generates responses."""
    llm = get_llm_instance("groq/gpt-oss-120b")
    assert llm is not None
    response = llm.invoke("Reply with exactly the word SUCCESS.")
    assert "SUCCESS" in response.content.upper()

def test_rag_generate_answer_with_context():
    """Verify RAG answer generation correctly cites source documents."""
    mock_retrieved_docs = [{
        "document": "The secret code for project Pegasus is ALPHA-7799.",
        "metadata": {"source_filename": "pegasus_spec.pdf"},
        "similarity_score": 0.98
    }]
    result = generate_answer(
        query="What is the secret code for project Pegasus?",
        retrieved_docs=mock_retrieved_docs,
        llm_model="groq/gpt-oss-120b"
    )
    assert "ALPHA-7799" in result["answer"]
    assert len(result["sources"]) == 1
    assert result["sources"][0]["file"] == "pegasus_spec.pdf"
    assert result["sources"][0]["score"] == 0.98

# ── 3. Embedding Service Unit Tests ──────────────────────────────────────────
def test_embedding_service():
    """Verify embedding service produces valid vector embeddings."""
    embedder = EmbeddingService(model_name="all-MiniLM-L6-v2")
    vector = embedder.get_embedding("Enterprise RAG platform testing")
    assert isinstance(vector, list)
    assert len(vector) == 384
    assert isinstance(vector[0], float)

# ── 4. API Endpoints Unit Tests ──────────────────────────────────────────────
def test_api_health_check():
    """Verify API root or health check is responsive."""
    res = client.get("/docs")
    assert res.status_code == 200

def test_api_login():
    """Verify /api/auth/login endpoint returns user and token."""
    res = client.post("/api/auth/login", json={"identifier": "admin", "password": "admin123"})
    assert res.status_code == 200
    data = res.json()
    assert "token" in data
    assert data["user"]["username"] == "admin"

def test_api_collections_list():
    """Verify /api/collections endpoint works with auth token."""
    login_res = client.post("/api/auth/login", json={"identifier": "admin", "password": "admin123"})
    token = login_res.json()["token"]
    res = client.get("/api/collections", headers={"Authorization": f"Bearer {token}"})
    assert res.status_code == 200
    assert isinstance(res.json(), list)
