import uuid
import json
import asyncio
from fastapi import APIRouter, BackgroundTasks, HTTPException, Depends, Query
from sse_starlette.sse import EventSourceResponse
from schemas.api_schemas import PipelineRun
from services.job_manager import JobManager
from routers.auth import get_current_user
from utils.db import (
    db_list_pipelines,
    db_get_pipeline,
    db_create_pipeline,
    db_update_pipeline,
    db_delete_pipeline,
    db_get_collection,
    db_get_collection_share,
)
from routers.collections import check_collection_permission

router = APIRouter()


@router.post("/run")
async def start_pipeline(
    data: PipelineRun,
    background_tasks: BackgroundTasks,
    current_user=Depends(get_current_user),
):
    collection = db_get_collection(data.collectionId)
    if not collection:
        raise HTTPException(status_code=404, detail="Collection not found")

    if current_user.get("role") != "admin" and collection.get("userId") != current_user["id"]:
        share = db_get_collection_share(data.collectionId, current_user["id"])
        if not share or share.get("permission") != "edit":
            raise HTTPException(status_code=403, detail="Access denied")

    from datetime import datetime

    job_id = f"pipe-{int(datetime.now().timestamp())}-{uuid.uuid4().hex[:6]}"
    payload = data.model_dump()
    payload["userId"] = current_user["id"]

    db_create_pipeline({
        "id": job_id,
        "name": payload["name"],
        "collectionId": payload["collectionId"],
        "collectionName": payload.get("collectionName", ""),
        "userId": current_user["id"],
        "status": "queued",
        "embeddingModel": payload["embeddingModel"],
        "llmModel": payload["llmModel"],
        "createdAt": datetime.now().isoformat(),
    })

    JobManager.start_pipeline(job_id, payload, background_tasks)
    return {"success": True, "jobId": job_id}


@router.get("/stream/{job_id}")
async def stream_pipeline(job_id: str, token: str | None = Query(None)):
    from services.auth_service import get_user_by_token
    if not token or not get_user_by_token(token):
        raise HTTPException(status_code=401, detail="Invalid or missing stream token")

    async def event_generator():
        q = JobManager.subscribe(job_id)
        try:
            while True:
                message = await q.get()
                yield {"event": message["event"], "data": json.dumps(message["data"])}
                if message["event"] in ["complete", "error"]:
                    break
        finally:
            JobManager.unsubscribe(job_id, q)

    return EventSourceResponse(event_generator())


@router.get("")
async def get_pipelines(current_user=Depends(get_current_user)):
    if current_user.get("role") == "admin":
        return db_list_pipelines()
    return db_list_pipelines(user_id=current_user["id"])


@router.delete("/{pipeline_id}")
async def delete_pipeline(pipeline_id: str, current_user=Depends(get_current_user)):
    pipeline = db_get_pipeline(pipeline_id)
    if not pipeline:
        raise HTTPException(status_code=404, detail="Pipeline not found")
    if current_user.get("role") != "admin" and pipeline.get("userId") != current_user["id"]:
        raise HTTPException(status_code=403, detail="Access denied")

    db_delete_pipeline(pipeline_id)
    return {"success": True, "message": "Pipeline deleted"}


@router.put("/{pipeline_id}")
async def update_pipeline(pipeline_id: str, data: dict, current_user=Depends(get_current_user)):
    pipeline = db_get_pipeline(pipeline_id)
    if not pipeline:
        raise HTTPException(status_code=404, detail="Pipeline not found")

    if current_user.get("role") != "admin" and pipeline.get("userId") != current_user["id"]:
        raise HTTPException(status_code=403, detail="Access denied")

    allowed_keys = {"name", "collectionName", "status", "embeddingModel", "llmModel"}
    updates = {k: v for k, v in data.items() if k in allowed_keys}
    if not updates:
        raise HTTPException(status_code=400, detail="No valid fields to update")

    updated = db_update_pipeline(pipeline_id, updates)
    return {"success": True, "pipeline": updated}
