from fastapi import APIRouter, Depends, Header, HTTPException, status
from typing import List
import os
import shutil

from schemas.api_schemas import AuthResponse, CreateUserRequest, LoginRequest, SignupRequest, UserOut
from services.auth_service import (
    authenticate,
    create_user,
    generate_token,
    get_user_by_token,
    init_users,
    public_user,
    get_user_by_id,
)
from utils.db import (
    db_list_users,
    db_delete_user,
    db_delete_all_pipelines,
    init_db,
)
from utils.file_utils import UPLOADS_DIR

router = APIRouter()

# Ensure DB and admin user exist on import
init_users()


def get_current_user(authorization: str = Header(None)):
    if not authorization or not authorization.startswith("Bearer "):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Missing or invalid authorization token",
        )
    token = authorization.split(" ", 1)[1].strip()
    user = get_user_by_token(token)
    if not user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired token",
        )
    return user


def require_admin(current_user=Depends(get_current_user)):
    if current_user.get("role") != "admin":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Admin access required",
        )
    return current_user


@router.post("/signup", response_model=AuthResponse)
async def signup(data: SignupRequest):
    try:
        new_user = create_user(data.email, data.password)
        token = generate_token(new_user["id"])
        return {"user": public_user(new_user), "token": token}
    except ValueError as exc:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc))


@router.post("/login", response_model=AuthResponse)
async def login(data: LoginRequest):
    try:
        user = authenticate(data.identifier, data.password)
        token = generate_token(user["id"])
        return {"user": public_user(user), "token": token}
    except ValueError:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid credentials",
        )


@router.get("/me", response_model=UserOut)
async def get_me(current_user=Depends(get_current_user)):
    return public_user(current_user)


@router.get("/users", response_model=List[UserOut])
async def list_users(current_user=Depends(get_current_user)):
    users = db_list_users()
    return [public_user(u) for u in users]


@router.post("/users", response_model=UserOut, status_code=201)
async def admin_create_user(data: CreateUserRequest, current_user=Depends(require_admin)):
    allowed_roles = {"user", "admin"}
    if data.role not in allowed_roles:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Invalid role. Allowed: {', '.join(allowed_roles)}",
        )
    try:
        new_user = create_user(data.email, data.password, role=data.role)
        return public_user(new_user)
    except ValueError as exc:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc))


@router.delete("/users/{user_id}")
async def delete_user(user_id: str, current_user=Depends(require_admin)):
    if user_id == current_user["id"]:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Cannot delete currently authenticated admin",
        )
    deleted = db_delete_user(user_id)
    if not deleted:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found")
    return {"success": True}


@router.delete("/clean-all")
async def clean_all_data(current_user=Depends(require_admin)):
    # Clear pipelines from DB
    db_delete_all_pipelines()

    # Remove uploaded files
    if os.path.exists(UPLOADS_DIR):
        for item in os.listdir(UPLOADS_DIR):
            path = os.path.join(UPLOADS_DIR, item)
            if os.path.isdir(path):
                shutil.rmtree(path)
            else:
                os.remove(path)

    # Clear ChromaDB vector store
    vs_dir = os.path.join("data", "vector_store")
    if os.path.exists(vs_dir):
        for item in os.listdir(vs_dir):
            path = os.path.join(vs_dir, item)
            if os.path.isdir(path):
                shutil.rmtree(path)
            else:
                os.remove(path)

    try:
        from chromadb.api.shared_system_client import SharedSystemClient
        SharedSystemClient.clear_system_cache()
    except Exception:
        pass

    # Also clear collection and chat tables via cascade (handled by SQLite FK cascade)
    from utils.db import get_conn
    with get_conn() as conn:
        conn.execute("DELETE FROM collections")
        conn.execute("DELETE FROM chats")
        conn.execute("DELETE FROM query_logs")

    return {"success": True}
