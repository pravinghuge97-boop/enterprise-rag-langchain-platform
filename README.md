# Enterprise RAG LangChain Platform

**Open-source, self-hosted Retrieval-Augmented Generation (RAG) Knowledge Base Platform** built with **FastAPI**, **React**, **LangChain**, and **ChromaDB** — featuring **Hybrid Search (Vector + BM25 + Cross-Encoder Reranking)**, **Multi-LLM Support** (**100% Free Local Ollama**, Groq, OpenAI, Anthropic Claude, Google Gemini), **Google Drive & Slack Connectors**, **Role-Based Access Control (RBAC)**, and **one-command Docker deployment**.

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![Python 3.11+](https://img.shields.io/badge/Python-3.11%2B-3776AB?logo=python&logoColor=white)](https://www.python.org/)
[![FastAPI](https://img.shields.io/badge/FastAPI-Backend-009688?logo=fastapi&logoColor=white)](https://fastapi.tiangolo.com/)
[![React 18](https://img.shields.io/badge/React-18%20%2B%20Vite-61DAFB?logo=react&logoColor=black)](https://react.dev/)
[![LangChain](https://img.shields.io/badge/LangChain-RAG%20Engine-1C3C3C)](https://www.langchain.com/)
[![ChromaDB](https://img.shields.io/badge/Vector%20DB-ChromaDB-FF6F00)](https://www.trychroma.com/)
[![Docker](https://img.shields.io/badge/Docker-Ready-2496ED?logo=docker&logoColor=white)](docker-compose.yml)
[![PRs Welcome](https://img.shields.io/badge/PRs-Welcome-brightgreen.svg)](CONTRIBUTING.md)

---

## Live Walkthrough & Screenshots

![Enterprise RAG Platform Walkthrough](docs/media/app-walkthrough.gif)

| Dashboard & Analytics | RAG Chat with Sources |
| :---: | :---: |
| ![Dashboard](docs/media/03-dashboard.png) | ![RAG Chat](docs/media/10-rag-chat.png) |

| Pipeline Builder | Collections & Connectors |
| :---: | :---: |
| ![Pipeline Builder](docs/media/08-pipeline-builder.png) | ![Collections](docs/media/04-collections.png) |

---

## Why Use This Platform?

Download, clone, and run a production-ready AI knowledge base in minutes — **100% free and open source**. Run completely offline and private with **Ollama**, or plug in cloud APIs (**Groq, OpenAI, Claude, Gemini**) whenever you need them.

### Key Features

| Category | Capabilities |
| :--- | :--- |
| **Hybrid RAG Retrieval** | Combines ChromaDB dense vector search + BM25 keyword search (`EnsembleRetriever`) + local `cross-encoder/ms-marco-MiniLM-L-6-v2` reranking for high-accuracy answers. |
| **Multi-LLM Support** | Switch models seamlessly in the UI: **Local Ollama** (Llama 3.2, DeepSeek R1, Qwen 2.5, Mistral — 100% free & offline), **Groq**, **OpenAI** (GPT-4o / Mini), **Anthropic Claude** (3.5 Sonnet / Haiku), and **Google Gemini** (1.5 / 2.0). |
| **Multi-Format Ingestion** | Upload and index **PDF, DOCX, TXT, Excel (XLSX/XLS), PowerPoint (PPTX)**, and more into organized Collections. |
| **Enterprise Connectors** | Built-in OAuth integrations for **Google Drive** and **Slack**, including a background scheduler for periodic Slack channel syncing. |
| **Zero-Config Local Storage** | Self-contained **SQLite** database + persistent local **ChromaDB** vector store — no external database server required. |
| **Modern Full-Stack UI** | Responsive **React + Vite + Tailwind CSS** interface with Chat sessions, Pipeline builder, Collections manager, Analytics dashboard, Notifications, and Admin User Management (JWT + RBAC). |
| **Docker Ready** | Launch backend + frontend together with a single `docker compose up --build` command. |

---

## Demo Walkthrough Video

![Enterprise RAG Platform Walkthrough](docs/media/app-walkthrough.gif)

> **Full HD Walkthrough Video (1440×900 MP4):** [Watch / Download `docs/media/app-walkthrough.mp4`](docs/media/app-walkthrough.mp4)

<details>
<summary>HTML5 Video Player (supported in local Markdown previews & browsers)</summary>

<video src="docs/media/app-walkthrough.mp4" controls width="100%" poster="docs/media/03-dashboard.png">
  Your browser does not support embedded video. <a href="docs/media/app-walkthrough.mp4">Download the walkthrough video (MP4)</a>.
</video>

</details>

---

## Screenshots

### Authentication (Login & Sign Up)
| Login | Sign Up |
| :---: | :---: |
| ![Login Screen](docs/media/01-login.png) | ![Sign Up Screen](docs/media/02-signup.png) |

### Dashboard & Usage Analytics
| Dashboard Overview | Per-User Usage Analytics |
| :---: | :---: |
| ![Dashboard Overview](docs/media/03-dashboard.png) | ![Per-User Usage Analytics](docs/media/03b-dashboard-analytics.png) |

### Collections, Document Viewer & Connectors
| Collections Grid | Collection Detail & Files |
| :---: | :---: |
| ![Collections Grid](docs/media/04-collections.png) | ![Collection Detail](docs/media/05-collection-detail.png) |

| Document Content Preview | Connect External Source |
| :---: | :---: |
| ![File Content Viewer](docs/media/06-file-viewer.png) | ![Connect Source Modal](docs/media/07-connect-source.png) |

### RAG Pipeline Builder & Live SSE Execution
| Pipeline Configuration | Live SSE Execution & Telemetry |
| :---: | :---: |
| ![Pipeline Builder](docs/media/08-pipeline-builder.png) | ![Pipeline Execution](docs/media/09-pipeline-execution.png) |

### Grounded RAG Chat & Admin User Management
| RAG Chat with Source Citations | Admin User Management (RBAC) |
| :---: | :---: |
| ![RAG Chat with Citations](docs/media/10-rag-chat.png) | ![Admin User Management](docs/media/11-admin-users.png) |

### Mobile Responsive View
<p align="center">
  <img src="docs/media/12-mobile-dashboard.png" alt="Mobile Responsive Dashboard" width="320" />
</p>

---

## Architecture Overview

```mermaid
flowchart LR
    U[User Browser] --> FE[React + Vite Frontend]
    FE -->|REST API / JWT| BE[FastAPI Backend]
    BE --> SQL[(SQLite App DB)]
    BE --> RET[Hybrid Retriever: Vector + BM25]
    RET --> CH[(ChromaDB Vector Store)]
    RET --> RR[Cross-Encoder Reranker]
    RR --> LLM[Multi-LLM Router: Ollama / Groq / OpenAI / Claude / Gemini]
    CONN[Google Drive & Slack Connectors] --> BE
```

See [architecture.md](architecture.md) for full technical details.

---

## Quick Start

### Option 1: Docker Compose (Recommended — Fastest Setup)

**Prerequisites:** [Docker](https://www.docker.com/) & Docker Compose.

```bash
# 1. Clone the repository
git clone https://github.com/pravinghuge97-boop/enterprise-rag-langchain-platform.git
cd enterprise-rag-langchain-platform

# 2. Create your environment file
cp .env.example .env
# (Windows PowerShell: Copy-Item .env.example .env)

# 3. Edit .env and add at least one LLM API key (e.g., GROQ_API_KEY, OPENAI_API_KEY)
#    OR leave keys blank to use free local Ollama!

# 4. Build and start the entire platform
docker compose up --build
```

- **Frontend UI:** http://localhost
- **Backend API & Swagger Docs:** http://localhost:8000/docs

---

### Option 2: Local Development Setup

**Prerequisites:** Python 3.11+, Node.js 22.12+, npm (and optionally [uv](https://docs.astral.sh/uv/) or [Ollama](https://ollama.com/)).

#### 1. Clone & Configure Environment

```bash
git clone https://github.com/pravinghuge97-boop/enterprise-rag-langchain-platform.git
cd enterprise-rag-langchain-platform
cp .env.example .env
cp .env.example rag_flow/.env
```

Edit `.env` (and `rag_flow/.env`) to configure your preferred LLM keys and admin credentials.

#### 2. Start the FastAPI Backend

```bash
cd rag_flow

# Create and activate virtual environment
python -m venv .venv
# Windows:
.venv\Scripts\activate
# macOS / Linux:
source .venv/bin/activate

# Install Python dependencies
pip install -r requirements.txt

# Run the API server
uvicorn app:app --reload --host 0.0.0.0 --port 8000
```

#### 3. Start the React Frontend

Open a new terminal:

```bash
cd frontend
npm install
npm run dev
```

- **Frontend UI:** http://localhost:5173
- **Backend API Docs:** http://localhost:8000/docs

---

## Environment Variables

Copy `.env.example` to `.env` and fill in what you need:

| Variable | Description | Required? |
| :--- | :--- | :--- |
| `OLLAMA_BASE_URL` | Local Ollama URL (default `http://localhost:11434`) | Optional (Free/Offline) |
| `GROQ_API_KEY` | Groq API key for ultra-fast reasoning inference | Optional* |
| `OPENAI_API_KEY` | OpenAI API key (GPT-4o, GPT-4o-mini) | Optional* |
| `ANTHROPIC_API_KEY` | Anthropic API key (Claude 3.5 Sonnet/Haiku) | Optional* |
| `GEMINI_API_KEY` | Google Gemini API key (Gemini 1.5 / 2.0) | Optional* |
| `ENCRYPTION_KEY` | 32-byte hex key for encrypting stored connector tokens | Recommended |
| `ADMIN_USERNAME` / `ADMIN_EMAIL` / `ADMIN_PASSWORD` | Initial admin account credentials | Recommended |
| `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` | OAuth credentials for Google Drive connector | Optional |
| `SLACK_CLIENT_ID` / `SLACK_CLIENT_SECRET` | OAuth credentials for Slack connector | Optional |
| `DB_PATH` / `VECTOR_DB_PATH` | Local paths for SQLite (`./data/app.db`) and ChromaDB (`./data/vector_store`) | Default provided |

*\*Configure at least one cloud LLM API key **or** run local Ollama.*

## Security Notice

Commit `bf974a91cf1ab6d803a5de4416f5c7ab13a16a7c` contains malicious code and
must not be checked out, built, or deployed. See [SECURITY-REVIEW.md](SECURITY-REVIEW.md)
for findings and cleanup status. If that commit was run on a development or
build machine, rebuild the machine from a known-clean image and rotate its
available credentials from a separate clean device; removing the source code
does not clean an affected machine.

---

## How to Use

1. **Sign Up / Log In** to the dashboard.
2. **Create a Collection** and upload PDF, DOCX, TXT, Excel, or PowerPoint files (or connect Google Drive / Slack).
3. **Create a RAG Pipeline** — link your collection, choose your embedding and LLM model, and run indexing.
4. **Start Chatting** — ask questions grounded in your uploaded knowledge base with hybrid search + reranking.

---

## Need Free Help or Want to Hire Me?

Built and maintained by **Pravin Ghuge**.

- **Need Free Help?** Stuck with installation, Docker, Ollama, or setting up a RAG pipeline? Open a [GitHub Issue](../../issues) or email me directly — I'm happy to help the community for free!
- **Hire Me / Custom AI Development:** Need a custom Enterprise RAG system, LangChain / AI Agent workflow, FastAPI + React full-stack product, or cloud deployment for your business? Let's work together!

[![Email Pravin Ghuge](https://img.shields.io/badge/Email-pravinghuge97%40gmail.com-D14836?style=for-the-badge&logo=gmail&logoColor=white)](mailto:pravinghuge97@gmail.com)
[![GitHub Profile](https://img.shields.io/badge/GitHub-pravinghuge97--boop-181717?style=for-the-badge&logo=github&logoColor=white)](https://github.com/pravinghuge97-boop)

> **Direct Email:** [pravinghuge97@gmail.com](mailto:pravinghuge97@gmail.com) | **GitHub:** [@pravinghuge97-boop](https://github.com/pravinghuge97-boop) — available for **free community help**, **freelance projects**, and **AI/RAG consulting**.

---

## Contributing

Contributions, bug reports, and feature ideas are welcome!

- Please read [CONTRIBUTING.md](CONTRIBUTING.md) before submitting a Pull Request.
- All contributions go through **Fork → Feature Branch → Pull Request**.
- To protect code quality and security, **only the repository maintainer (`Pravin Ghuge`) can approve, reject, or merge Pull Requests** into `main`.

---

## License

This project is licensed under the **MIT License** — free to download, use, modify, and self-host. See [LICENSE](LICENSE) for full details.

---

If this project helped you, please consider giving it a **Star** on GitHub!
