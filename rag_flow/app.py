import os
from fastapi import FastAPI, Depends
from fastapi.middleware.cors import CORSMiddleware
from dotenv import load_dotenv

# Load environment variables BEFORE importing routers/services that read os.getenv()
load_dotenv()

from utils.db import init_db, db_dashboard_stats
from routers import collections, pipeline, chat, auth, notifications, analytics, connectors, models
from routers.auth import get_current_user

CORS_ALLOWED_ORIGINS = [
    origin.strip()
    for origin in os.getenv("CORS_ALLOWED_ORIGINS", "http://localhost:5173,http://127.0.0.1:5173").split(",")
    if origin.strip()
]

app = FastAPI(title="Enterprise RAG Platform API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=CORS_ALLOWED_ORIGINS or ["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Initialize SQLite database (creates data/app.db and all tables)
init_db()

# Include routers
app.include_router(auth.router, prefix="/api/auth", tags=["Auth"])
app.include_router(collections.router, prefix="/api/collections", tags=["Collections"])
app.include_router(pipeline.router, prefix="/api/pipeline", tags=["Pipeline"])
app.include_router(chat.router, prefix="/api/chat", tags=["Chat"])
app.include_router(notifications.router, prefix="/api/notifications", tags=["Notifications"])
app.include_router(analytics.router, prefix="/api/analytics", tags=["Analytics"])
app.include_router(connectors.router, prefix="/api/connectors", tags=["Connectors"])
app.include_router(models.router, prefix="/api/models", tags=["Models"])


@app.on_event("startup")
async def startup_event():
    import asyncio
    from services.job_manager import set_main_loop
    set_main_loop(asyncio.get_running_loop())
    # Start background scheduler for periodic Slack syncs (interval configurable via env SLACK_SYNC_INTERVAL_SECONDS)
    try:
        from services.scheduler_service import start_scheduler
        import os
        interval = int(os.getenv("SLACK_SYNC_INTERVAL_SECONDS", "300"))
        start_scheduler(asyncio.get_running_loop(), interval_seconds=interval)
    except Exception as e:
        print(f"[Startup] Scheduler start failed: {e}")


@app.get("/api/dashboard/stats")
async def get_dashboard_stats(current_user=Depends(get_current_user)):
    is_admin = current_user.get("role") == "admin"
    return db_dashboard_stats(user_id=None if is_admin else current_user["id"])
