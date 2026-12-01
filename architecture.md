# Project Architecture

This project is an open-source, self-hosted Enterprise RAG Knowledge Base Platform built with a **FastAPI** backend and a **React + Vite + Tailwind CSS** frontend.

## Overview

- **Frontend:** React 18 + Vite + Tailwind CSS + Framer Motion
- **Backend:** FastAPI (Python 3.11+)
- **App Database:** SQLite (zero-config local persistence at `data/app.db`)
- **Vector Store:** ChromaDB persisted locally (`data/vector_store`)
- **Retrieval Engine:** Hybrid search combining ChromaDB dense vector search + BM25 sparse keyword search (`EnsembleRetriever`) + local SentenceTransformers cross-encoder reranking (`cross-encoder/ms-marco-MiniLM-L-6-v2`)
- **Multi-LLM Support:** Local Ollama (free/offline), Groq, OpenAI, Anthropic Claude, and Google Gemini
- **Connectors & Auth:** JWT authentication with Admin RBAC, encrypted OAuth token storage for Google Drive and Slack, plus background Slack sync scheduler
- **Deployment:** Local development or Docker / Docker Compose

## High-Level Structure

- `frontend/`: React UI for authentication, collections, pipelines, real-time chat, analytics dashboard, notifications, and admin user management
- `rag_flow/`: FastAPI API server, routers, services, schemas, utilities, and workers
- `tests/`: End-to-end backend and API tests
- `docker-compose.yml`: Full-stack container orchestration for backend + frontend
- `.env.example`: Environment variable configuration template
- `README.md`: Quick Start, features, and support documentation
- `CONTRIBUTING.md`: Contribution workflow and maintainer review policy
- `LICENSE`: MIT open-source license

## Backend Architecture

The backend lives under `rag_flow/` and is organized into:

- `app.py`: FastAPI initialization, CORS configuration, SQLite startup, router registration, and background scheduler startup
- `routers/`: HTTP endpoints for `auth`, `collections`, `pipeline`, `chat`, `analytics`, `notifications`, `connectors`, and `models`
- `services/`: Business logic for LLM routing (`llm_service.py`), hybrid retrieval & reranking (`retriever_service.py`), embeddings, document loaders/extractors, text splitters, vector storage, pipelines, Slack syncing, and job management
- `utils/`: SQLite database helpers, file utilities, and support code
- `schemas/`: Pydantic request/response schemas
- `workers/`: Background pipeline processing workers

## Data & Vector Layers

- **SQLite (`data/app.db`):** Created automatically on first run with all required tables — no external SQL database setup needed.
- **ChromaDB (`data/vector_store`):** Local persistent vector database paired with cached BM25 keyword retrievers and cross-encoder reranking for accurate document retrieval.

## Frontend Architecture

The React app communicates with FastAPI through `VITE_API_URL` (default `http://localhost:8000` in local dev, or proxied via Nginx in Docker).

- Vite dev server for fast local development; Nginx production build via `frontend/Dockerfile`
- Context providers (`AuthContext`, `AppContext`) and modular UI components under `frontend/src/`

## Security Notes

- Never commit `.env` files or API keys — keep secrets strictly in local `.env` files.
- Runtime directories (`data/`, `uploads/`, `vector_store/`, `.venv/`, `node_modules/`, `frontend/dist/`) are excluded via `.gitignore`.
