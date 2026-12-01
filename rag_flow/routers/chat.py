from fastapi import APIRouter, HTTPException, Depends
from schemas.api_schemas import ChatQuery, ChatResponse, ChatSessionCreate, ChatShareRequest
from services.embedding_service import EmbeddingService
from services.vector_service import get_vector_store
from services.retriever_service import RagRetriever
from services.llm_service import generate_answer
from routers.auth import get_current_user
from utils.db import (
    db_get_collection,
    db_get_collection_share,
    db_get_chat,
    db_get_chat_owner,
    db_get_chat_share,
    db_get_user_by_id,
    db_get_user_chat_shares,
    db_insert_query_log,
    db_list_chats,
    db_upsert_chat,
    db_upsert_chat_share,
    db_delete_chat,
    db_delete_chat_share,
    db_delete_chat_shares_for_chat,
    db_ensure_chat_exists,
    db_create_notification,
)
import uuid
import time
from datetime import datetime

router = APIRouter()

embedding_service = EmbeddingService()


def check_chat_permission(chat_id: str, user_id: str, required_permission: str = None):
    chat = db_get_chat(chat_id)
    if not chat:
        return None, "Chat not found"

    if chat["userId"] == user_id:
        return chat, None

    share = db_get_chat_share(chat_id, user_id)
    if not share:
        return None, "Access denied"

    if required_permission == "edit" and share["permission"] != "edit":
        return None, "Access denied: Edit permission required"

    return chat, None


@router.post("", response_model=ChatResponse)
async def chat(query: ChatQuery, current_user=Depends(get_current_user)):
    try:
        # Check session permission if sessionId provided
        if query.sessionId:
            chat_obj, err = check_chat_permission(
                query.sessionId, current_user["id"], required_permission="edit"
            )
            if err and err != "Chat not found":
                raise HTTPException(status_code=403, detail=err)

        collection = db_get_collection(query.collectionId)
        if not collection:
            raise HTTPException(status_code=404, detail="Collection not found")

        if current_user.get("role") != "admin" and collection.get("userId") != current_user["id"]:
            share = db_get_collection_share(query.collectionId, current_user["id"])
            if not share:
                if not query.sessionId:
                    raise HTTPException(status_code=403, detail="Access denied to collection")

        vs = get_vector_store(query.collectionId)
        retriever = RagRetriever(vs, embedding_service)

        start_time = time.perf_counter()
        retrieved_docs = retriever.retrieve(query.query, query.topK, query.threshold)
        response_data = generate_answer(query.query, retrieved_docs, query.llmModel, query.toolId)
        response_time_ms = int((time.perf_counter() - start_time) * 1000)

        # Persist query log
        try:
            avg_conf = (
                sum(d.get("similarity_score", 0.0) for d in retrieved_docs) / len(retrieved_docs)
                if retrieved_docs else 0.0
            )
            db_insert_query_log({
                "id": str(uuid.uuid4()),
                "user_id": current_user["id"],
                "query": query.query,
                "timestamp": datetime.now().isoformat(),
                "confidence_score": avg_conf,
                "response_time_ms": response_time_ms,
                "llm_model": query.llmModel,
                "sources": [
                    {"file": s.get("file", "Unknown"), "score": s.get("score", 0.0)}
                    for s in response_data.get("sources", [])
                ],
            })
        except Exception as log_err:
            print(f"Failed to log query: {log_err}")

        return ChatResponse(
            answer=response_data["answer"],
            sources=response_data["sources"],
        )
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/history")
async def get_chat_history(current_user=Depends(get_current_user)):
    return db_list_chats(current_user["id"])


@router.post("/history")
async def save_chat_history(data: ChatSessionCreate, current_user=Depends(get_current_user)):
    existing = db_get_chat(data.id)

    if existing:
        if existing["userId"] != current_user["id"]:
            share = db_get_chat_share(data.id, current_user["id"])
            if not share or share["permission"] != "edit":
                raise HTTPException(status_code=403, detail="Access denied")

    chat_payload = {
        "id": data.id,
        "pipelineId": data.pipelineId,
        "name": data.name,
        "messages": [m.dict() for m in data.messages],
        "createdAt": datetime.now().isoformat(),
    }
    db_upsert_chat(chat_payload, current_user["id"])
    return {"success": True}


@router.delete("/history/{session_id}")
async def delete_chat_history(session_id: str, current_user=Depends(get_current_user)):
    chat = db_get_chat(session_id)
    if not chat:
        return {"success": True}

    if chat["userId"] != current_user["id"] and current_user.get("role") != "admin":
        raise HTTPException(status_code=403, detail="Access denied")

    db_delete_chat(session_id)          # cascade deletes messages + shares
    return {"success": True}


@router.post("/session/{session_id}/share")
async def share_chat(session_id: str, data: ChatShareRequest, current_user=Depends(get_current_user)):
    # Ensure the chat record exists
    db_ensure_chat_exists(session_id, current_user["id"])

    chat = db_get_chat(session_id)
    if chat["userId"] != current_user["id"] and current_user.get("role") != "admin":
        raise HTTPException(status_code=403, detail="Only the owner can share this chat")

    for user_id in data.user_ids:
        if user_id == current_user["id"]:
            continue

        db_upsert_chat_share({
            "id": str(uuid.uuid4()),
            "chat_id": session_id,
            "shared_by": current_user["id"],
            "shared_with": user_id,
            "permission": data.permission,
            "created_at": datetime.now().isoformat(),
        })

        # Notify if it's a new share (upsert handles existing by updating permission)
        chat_title = chat.get("name") or "a chat"
        db_create_notification({
            "id": str(uuid.uuid4()),
            "user_id": user_id,
            "message": f"{current_user['username']} shared a chat with you: {chat_title}",
            "link": f"/chat/shared/{session_id}",
            "created_at": datetime.now().isoformat(),
        })

    return {"success": True}


@router.get("/shared-with-me")
async def get_shared_chats(current_user=Depends(get_current_user)):
    shares = db_get_user_chat_shares(current_user["id"])
    result = []
    for s in shares:
        chat = db_get_chat(s["chat_id"])
        if chat:
            sharer = db_get_user_by_id(s["shared_by"])
            sharer_name = sharer["username"] if sharer else "Unknown User"
            result.append({
                "id": chat["id"],
                "name": chat["name"],
                "pipelineId": chat["pipelineId"],
                "shared_by_name": sharer_name,
                "permission": s["permission"],
                "shared_date": s["created_at"],
                "messages": chat["messages"],
            })
    return result


@router.get("/shared/{session_id}")
async def get_shared_chat(session_id: str, current_user=Depends(get_current_user)):
    chat, err = check_chat_permission(session_id, current_user["id"])
    if err:
        raise HTTPException(
            status_code=403 if "Access denied" in err else 404,
            detail=err,
        )

    permission = "edit"
    if chat["userId"] != current_user["id"]:
        share = db_get_chat_share(session_id, current_user["id"])
        permission = share["permission"] if share else "view"

    return {"chat": chat, "permission": permission}


@router.delete("/session/{session_id}/share/{user_id}")
async def revoke_share(session_id: str, user_id: str, current_user=Depends(get_current_user)):
    owner_id = db_get_chat_owner(session_id)
    if not owner_id or owner_id != current_user["id"]:
        raise HTTPException(status_code=403, detail="Not authorized")

    db_delete_chat_share(session_id, user_id)
    return {"success": True}
