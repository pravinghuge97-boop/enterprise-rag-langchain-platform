import os
import uuid
from datetime import datetime
from typing import List
from fastapi import APIRouter, UploadFile, File, HTTPException, Depends
from pydantic import BaseModel

from schemas.api_schemas import CollectionCreate, CollectionUpdate, UrlUpload, CollectionShareRequest
from routers.auth import get_current_user
from utils.db import (
    db_list_collections,
    db_get_collection,
    db_create_collection,
    db_update_collection,
    db_delete_collection,
    db_delete_collection_shares_for_col,
    db_add_file_to_collection,
    db_get_file,
    db_delete_file,
    db_move_file,
    db_remove_file_from_folders,
    db_get_collection_shares,
    db_get_user_collection_shares,
    db_get_collection_share,
    db_upsert_collection_share,
    db_delete_collection_share,
    db_get_user_by_id,
    db_create_notification,
    db_get_file_by_drive_id,
    db_update_file,
)
from utils.file_utils import UPLOADS_DIR

router = APIRouter()


def check_collection_permission(col_id: str, user_id: str, required_permission: str = None):
    col = db_get_collection(col_id)
    if not col:
        return None, "Collection not found"

    if col["userId"] == user_id:
        return col, None

    share = db_get_collection_share(col_id, user_id)
    if not share:
        return None, "Access denied"

    if required_permission == "edit" and share["permission"] != "edit":
        return None, "Access denied: Edit permission required"

    return col, None


@router.get("")
async def list_collections(current_user=Depends(get_current_user)):
    if current_user.get("role") == "admin":
        return db_list_collections()
    return db_list_collections(user_id=current_user["id"])


@router.post("")
async def create_collection(data: CollectionCreate, current_user=Depends(get_current_user)):
    col_id = f"col-{int(datetime.now().timestamp())}"
    new_col = {
        "id": col_id,
        "name": data.name,
        "description": data.description,
        "type": "mixed",
        "createdAt": datetime.now().strftime("%Y-%m-%d"),
        "userId": current_user["id"],
    }
    db_create_collection(new_col)
    return db_get_collection(col_id)


@router.get("/shared-with-me")
async def get_shared_collections(current_user=Depends(get_current_user)):
    shares = db_get_user_collection_shares(current_user["id"])
    result = []
    for s in shares:
        col = db_get_collection(s["col_id"])
        if col:
            sharer = db_get_user_by_id(s["shared_by"])
            sharer_name = sharer["username"] if sharer else "Unknown User"
            result.append({
                **col,
                "shared_by_name": sharer_name,
                "permission": s["permission"],
                "shared_date": s["created_at"],
            })
    return result


@router.get("/{col_id}")
async def get_collection(col_id: str, current_user=Depends(get_current_user)):
    if current_user.get("role") == "admin":
        col = db_get_collection(col_id)
        if not col:
            raise HTTPException(status_code=404, detail="Collection not found")
        return col

    col, err = check_collection_permission(col_id, current_user["id"])
    if err:
        raise HTTPException(
            status_code=403 if "Access denied" in err else 404, detail=err
        )
    return col


@router.put("/{col_id}")
async def update_collection(col_id: str, data: CollectionUpdate, current_user=Depends(get_current_user)):
    if current_user.get("role") == "admin":
        col = db_get_collection(col_id)
        if not col:
            raise HTTPException(status_code=404, detail="Collection not found")
    else:
        _, err = check_collection_permission(col_id, current_user["id"], required_permission="edit")
        if err:
            raise HTTPException(
                status_code=403 if "Access denied" in err else 404, detail=err
            )

    db_update_collection(col_id, name=data.name, description=data.description)
    return db_get_collection(col_id)


@router.delete("/{col_id}")
async def delete_collection(col_id: str, current_user=Depends(get_current_user)):
    col = db_get_collection(col_id)
    if not col:
        raise HTTPException(status_code=404, detail="Collection not found")

    if current_user.get("role") != "admin" and col.get("userId") != current_user["id"]:
        raise HTTPException(status_code=403, detail="Only the owner can delete this collection")

    db_delete_collection(col_id)    # cascade removes files, folders, shares

    # Delete from ChromaDB
    try:
        import chromadb
        client = chromadb.PersistentClient(path=os.path.join("data", "vector_store"))
        client.delete_collection(name=col_id)
    except Exception as e:
        print(f"Error deleting collection {col_id} from ChromaDB: {e}")

    return {"success": True}


@router.delete("/{col_id}/files/{file_id}")
async def delete_file(col_id: str, file_id: str, current_user=Depends(get_current_user)):
    if current_user.get("role") == "admin":
        col = db_get_collection(col_id)
        if not col:
            raise HTTPException(status_code=404, detail="Collection not found")
    else:
        _, err = check_collection_permission(col_id, current_user["id"], required_permission="edit")
        if err:
            raise HTTPException(
                status_code=403 if "Access denied" in err else 404, detail=err
            )

    file_obj = db_get_file(col_id, file_id)
    if not file_obj:
        raise HTTPException(status_code=404, detail="File not found")

    db_delete_file(file_id)
    db_remove_file_from_folders(col_id, file_id)

    # Remove physical file
    if file_obj.get("type") != "url" and os.path.exists(file_obj.get("path", "")):
        try:
            os.remove(file_obj["path"])
        except Exception as e:
            print(f"Error removing physical file: {e}")

    # Remove from ChromaDB
    try:
        import chromadb
        client = chromadb.PersistentClient(path=os.path.join("data", "vector_store"))
        collection = client.get_collection(name=col_id)
        collection.delete(where={"source_filename": file_obj["name"]})
    except Exception as e:
        print(f"Error deleting file from ChromaDB: {e}")

    return {"success": True}


@router.get("/{col_id}/files/{file_id}/content")
async def get_file_content(col_id: str, file_id: str, current_user=Depends(get_current_user)):
    if current_user.get("role") == "admin":
        col = db_get_collection(col_id)
        if not col:
            raise HTTPException(status_code=404, detail="Collection not found")
    else:
        col, err = check_collection_permission(col_id, current_user["id"])
        if err:
            raise HTTPException(
                status_code=403 if "Access denied" in err else 404, detail=err
            )

    from urllib.parse import unquote
    clean_file_id = unquote(file_id)
    file_obj = db_get_file(col_id, file_id) or db_get_file(col_id, clean_file_id)
    if not file_obj:
        raise HTTPException(status_code=404, detail="File not found")

    content = ""
    file_type = file_obj.get("type", "txt")
    file_path = file_obj.get("path", "")

    if file_type == "url":
        from services.loader_service import process_url
        try:
            docs = process_url(file_path)
            content = "\n\n".join(d.page_content for d in docs)
        except Exception as e:
            content = f"URL Source: {file_path} (Error previewing content: {e})"
    elif os.path.exists(file_path):
        try:
            if file_type in ["txt", "video"]:
                if file_type == "video":
                    base_name, _ = os.path.splitext(file_path)
                    txt_path = f"{base_name}_transcript.txt"
                    if not os.path.exists(txt_path):
                        txt_path = f"{base_name}.txt"
                    if os.path.exists(txt_path):
                        with open(txt_path, "r", encoding="utf-8", errors="replace") as f:
                            content = f.read()
                    else:
                        content = f"[Video file: {file_obj['name']}. Transcript file not found.]"
                else:
                    with open(file_path, "r", encoding="utf-8", errors="replace") as f:
                        content = f.read()
            elif file_type == "pdf":
                from services.loader_service import process_pdf
                docs = process_pdf(file_path)
                content = "\n\n".join(d.page_content for d in docs)
            elif file_type in ["docx", "doc"]:
                from services.loader_service import process_docx, process_doc
                docs = process_docx(file_path) if file_type == "docx" else process_doc(file_path)
                content = "\n\n".join(d.page_content for d in docs)
            elif file_type in ["excel", "csv"]:
                from services.loader_service import process_excel, process_csv
                docs = process_excel(file_path) if file_type == "excel" else process_csv(file_path)
                content = "\n\n".join(d.page_content for d in docs)
            else:
                with open(file_path, "r", encoding="utf-8", errors="replace") as f:
                    content = f.read()
        except Exception as e:
            content = f"Error reading file content: {str(e)}"
    else:
        content = "File content unavailable on disk."

    return {
        "success": True,
        "file": file_obj,
        "content": content
    }


@router.post("/{col_id}/upload")

async def upload_files(
    col_id: str,
    files: List[UploadFile] = File(...),
    current_user=Depends(get_current_user),
):
    if current_user.get("role") != "admin":
        _, err = check_collection_permission(col_id, current_user["id"], required_permission="edit")
        if err:
            raise HTTPException(
                status_code=403 if "Access denied" in err else 404, detail=err
            )

    col = db_get_collection(col_id)
    if not col:
        raise HTTPException(status_code=404, detail="Collection not found")

    col_dir = os.path.join(UPLOADS_DIR, col_id)
    os.makedirs(col_dir, exist_ok=True)

    uploaded = []

    for file in files:
        path = os.path.join(col_dir, file.filename)

        with open(path, "wb") as f:
            f.write(await file.read())

        size_kb = os.path.getsize(path) / 1024
        ext = os.path.splitext(file.filename)[1].lower()

        type_map = {
            ".pdf": "pdf", ".txt": "txt", ".xlsx": "excel", ".xls": "excel",
            ".csv": "csv", ".docx": "docx", ".doc": "doc",
            ".mp4": "video", ".avi": "video", ".mov": "video", ".mkv": "video",
            ".webm": "video", ".flv": "video", ".wmv": "video", ".m4v": "video",
        }
        if ext not in type_map:
            raise HTTPException(status_code=400, detail=f"Unsupported file type: {ext}")

        file_type = type_map[ext]
        size_str = f"{size_kb:.1f} KB" if size_kb < 1024 else f"{(size_kb/1024):.1f} MB"

        file_obj = {
            "id": f"f-{int(datetime.now().timestamp())}-{file.filename}",
            "name": file.filename,
            "type": file_type,
            "size": size_str,
            "path": path,
            "chunks": max(1, int(size_kb)),
            "status": "done" if file_type == "video" else "pending",
        }

        db_add_file_to_collection(col_id, file_obj)
        uploaded.append(file_obj)

        if file_type == "video":
            try:
                from utils.video_transcriber import transcribe_video_to_text
                res = transcribe_video_to_text(path)
                txt_path = res["txt_file_path"]
                txt_filename = res["txt_filename"]
                txt_size_kb = os.path.getsize(txt_path) / 1024

                txt_file_obj = {
                    "id": f"f-{int(datetime.now().timestamp())}-{txt_filename}",
                    "name": txt_filename,
                    "type": "txt",
                    "size": f"{txt_size_kb:.1f} KB",
                    "path": txt_path,
                    "chunks": max(1, int(txt_size_kb)),
                    "status": "done",
                }
                db_add_file_to_collection(col_id, txt_file_obj)
                uploaded.append(txt_file_obj)
            except Exception as ve:
                print(f"[Collections] Video transcription error: {ve}")

    # Auto-index uploaded files (including video transcripts and text files) into ChromaDB vector store
    try:
        from services.loader_service import process_pdf, process_txt, process_video, process_excel, process_csv, process_doc, process_docx
        from services.splitter_service import split_documents
        from services.embedding_service import EmbeddingService
        from services.vector_service import get_vector_store

        auto_docs = []
        for file_item in uploaded:
            ftype = file_item.get("type")
            fpath = file_item.get("path")
            if not fpath or not os.path.exists(fpath):
                continue
            try:
                if ftype == "pdf":
                    auto_docs.extend(process_pdf(fpath))
                elif ftype == "txt":
                    auto_docs.extend(process_txt(fpath))
                elif ftype == "video":
                    auto_docs.extend(process_video(fpath))
                elif ftype == "excel":
                    auto_docs.extend(process_excel(fpath))
                elif ftype == "csv":
                    auto_docs.extend(process_csv(fpath))
                elif ftype == "doc":
                    auto_docs.extend(process_doc(fpath))
                elif ftype == "docx":
                    auto_docs.extend(process_docx(fpath))
            except Exception as fe:
                print(f"[AutoIndex] Error reading file {fpath}: {fe}")

        if auto_docs:
            chunks = split_documents(auto_docs, chunk_size=1000, chunk_overlap=200)
            texts = [c.page_content if hasattr(c, 'page_content') else str(c) for c in chunks]
            emb_service = EmbeddingService(model_name="all-MiniLM-L6-v2")
            embeddings = emb_service.generate_embeddings(texts)
            vs = get_vector_store(col_id)
            vs.add_documents(chunks, embeddings)
            for file_item in uploaded:
                db_update_file(file_item["id"], {"status": "done"})
    except Exception as ie:
        print(f"[AutoIndex] Auto indexing failed for collection {col_id}: {ie}")

    return {"success": True, "files": uploaded}




@router.post("/{col_id}/upload-url")
async def upload_url(col_id: str, data: UrlUpload, current_user=Depends(get_current_user)):
    if current_user.get("role") != "admin":
        _, err = check_collection_permission(col_id, current_user["id"], required_permission="edit")
        if err:
            raise HTTPException(
                status_code=403 if "Access denied" in err else 404, detail=err
            )

    col = db_get_collection(col_id)
    if not col:
        raise HTTPException(status_code=404, detail="Collection not found")

    file_obj = {
        "id": f"f-{int(datetime.now().timestamp())}-url",
        "name": data.url,
        "type": "url",
        "size": "~Web",
        "path": data.url,
        "chunks": 4,
    }
    db_add_file_to_collection(col_id, file_obj)
    return {"success": True, "file": file_obj}


@router.post("/{col_id}/share")
async def share_collection(
    col_id: str, data: CollectionShareRequest, current_user=Depends(get_current_user)
):
    col = db_get_collection(col_id)
    if not col:
        raise HTTPException(status_code=404, detail="Collection not found")

    if col["userId"] != current_user["id"]:
        raise HTTPException(status_code=403, detail="Only the owner can share this collection")

    for user_id in data.user_ids:
        if user_id == current_user["id"]:
            continue

        db_upsert_collection_share({
            "id": str(uuid.uuid4()),
            "col_id": col_id,
            "shared_by": current_user["id"],
            "shared_with": user_id,
            "permission": data.permission,
            "created_at": datetime.now().isoformat(),
        })

        col_title = col.get("name") or "a collection"
        db_create_notification({
            "id": str(uuid.uuid4()),
            "user_id": user_id,
            "message": f"{current_user['username']} shared a collection with you: {col_title}",
            "link": f"/collections/{col_id}",
            "created_at": datetime.now().isoformat(),
        })

    return {"success": True}


@router.delete("/{col_id}/share/{user_id}")
async def revoke_collection_share(col_id: str, user_id: str, current_user=Depends(get_current_user)):
    col = db_get_collection(col_id)
    if not col or col["userId"] != current_user["id"]:
        raise HTTPException(status_code=403, detail="Not authorized")

    db_delete_collection_share(col_id, user_id)
    return {"success": True}


# ── Move file between collections ──────────────────────────────────────────────
class MoveFileRequest(BaseModel):
    target_collection_id: str


@router.post("/{col_id}/files/{file_id}/move")
async def move_file(
    col_id: str,
    file_id: str,
    data: MoveFileRequest,
    current_user=Depends(get_current_user),
):
    """Move a file from one collection to another."""
    # Verify source collection access
    if current_user.get("role") == "admin":
        src_col = db_get_collection(col_id)
        if not src_col:
            raise HTTPException(status_code=404, detail="Source collection not found")
    else:
        src_col, err = check_collection_permission(col_id, current_user["id"], required_permission="edit")
        if err:
            raise HTTPException(status_code=403 if "Access denied" in err else 404, detail=err)

    # Verify target collection access
    if current_user.get("role") == "admin":
        tgt_col = db_get_collection(data.target_collection_id)
        if not tgt_col:
            raise HTTPException(status_code=404, detail="Target collection not found")
    else:
        tgt_col, err = check_collection_permission(
            data.target_collection_id, current_user["id"], required_permission="edit"
        )
        if err:
            raise HTTPException(status_code=403 if "Access denied" in err else 404, detail=err)

    if col_id == data.target_collection_id:
        raise HTTPException(status_code=400, detail="Source and target collections are the same")

    # Get the file
    file_obj = db_get_file(col_id, file_id)
    if not file_obj:
        raise HTTPException(status_code=404, detail="File not found")

    # Remove from source folders
    db_remove_file_from_folders(col_id, file_id)

    # Move the DB record
    moved = db_move_file(file_id, data.target_collection_id)
    if not moved:
        raise HTTPException(status_code=500, detail="Failed to move file")

    return {"success": True, "file_id": file_id, "target_collection_id": data.target_collection_id}
