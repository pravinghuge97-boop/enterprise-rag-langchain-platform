import asyncio
from datetime import datetime
from typing import Optional

from services.job_manager import JobManager
from utils.db import db_get_slack_workspaces

# Import router endpoints as functions to reuse existing logic
from routers.connectors import (
    SlackSyncAllRequest,
    SlackSyncRequest,
    SlackBuildThreadsRequest,
    SlackDownloadFilesRequest,
    SlackExtractFilesRequest,
    SlackSemanticChunkingRequest,
    SlackGenerateEmbeddingsRequest,
    sync_slack_messages_endpoint,
    build_slack_threads_endpoint,
    download_slack_files_endpoint,
    extract_slack_files_endpoint,
    semantic_chunking_endpoint,
    generate_slack_embeddings_endpoint,
)


async def perform_full_sync(project_id: str, user_id: str, job_id: Optional[str] = None):
    """Perform the full Slack sync pipeline for a given project and user.
    Reuses existing router functions but calls them directly with constructed request objects.
    """
    jid = job_id or f"slack-sync-{int(datetime.now().timestamp())}-{project_id}"
    try:
        JobManager.publish_progress(jid, "status", {"step": "start", "project_id": project_id})

        # Step 1 & 2: Incremental raw message sync
        await sync_slack_messages_endpoint(SlackSyncRequest(project_id=project_id), current_user={"id": user_id})
        JobManager.publish_progress(jid, "status", {"step": "synced_messages"})

        # Step 3: Thread builder
        await build_slack_threads_endpoint(SlackBuildThreadsRequest(project_id=project_id), current_user={"id": user_id})
        JobManager.publish_progress(jid, "status", {"step": "built_threads"})

        # Step 4: File downloader
        await download_slack_files_endpoint(SlackDownloadFilesRequest(project_id=project_id), current_user={"id": user_id})
        JobManager.publish_progress(jid, "status", {"step": "downloaded_files"})

        # Step 5: File extractor
        await extract_slack_files_endpoint(SlackExtractFilesRequest(project_id=project_id), current_user={"id": user_id})
        JobManager.publish_progress(jid, "status", {"step": "extracted_files"})

        # Step 6: Semantic chunking
        await semantic_chunking_endpoint(SlackSemanticChunkingRequest(project_id=project_id), current_user={"id": user_id})
        JobManager.publish_progress(jid, "status", {"step": "chunked"})

        # Step 7: Embeddings generation
        await generate_slack_embeddings_endpoint(SlackGenerateEmbeddingsRequest(project_id=project_id), current_user={"id": user_id})
        JobManager.publish_progress(jid, "status", {"step": "embeddings_generated"})

        JobManager.publish_progress(jid, "status", {"step": "complete"})
    except Exception as e:
        JobManager.publish_progress(jid, "error", {"error": str(e)})
        raise


async def sync_all_workspaces(periodic: bool = False):
    """Sync all saved slack workspaces by reading DB and launching tasks for each."""
    workspaces = db_get_slack_workspaces()
    tasks = []
    for w in workspaces:
        proj = w.get("project_id") or "default-project"
        user_id = w.get("user_id")
        job_id = f"slack-sync-{proj}-{int(datetime.now().timestamp())}"
        JobManager.start_task(job_id, perform_full_sync, proj, user_id, job_id)
        tasks.append(job_id)
    return tasks
