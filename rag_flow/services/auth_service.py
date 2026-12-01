"""
auth_service.py — User authentication backed by SQLite.

Tokens are now persisted in the `sessions` table so they survive
server restarts. Passwords are hashed with SHA-256.
"""

import hashlib
import os
import uuid
from datetime import datetime
from typing import Dict, Optional

from utils.db import (
    db_create_user,
    db_create_session,
    db_delete_session,
    db_get_connector_token,
    db_get_user_by_email,
    db_get_user_by_id,
    db_get_user_by_username,
    db_get_user_id_by_token,
    init_db,
)

ADMIN_USERNAME = os.getenv("ADMIN_USERNAME", "admin").strip() or "admin"
ADMIN_EMAIL = os.getenv("ADMIN_EMAIL", "admin@example.com").strip() or "admin@example.com"
ADMIN_PASSWORD = os.getenv("ADMIN_PASSWORD")


# ── password ───────────────────────────────────────────────────────────────────

def hash_password(password: str) -> str:
    return hashlib.sha256(password.encode("utf-8")).hexdigest()


def verify_password(password: str, hashed: str) -> bool:
    return hash_password(password) == hashed


# ── bootstrap ──────────────────────────────────────────────────────────────────

def init_users() -> None:
    """Ensure the DB is initialized and the admin user exists."""
    init_db()
    if not ADMIN_PASSWORD or not ADMIN_PASSWORD.strip():
        print("[Auth] ADMIN_PASSWORD is not set. Skipping auto-created admin user. Set ADMIN_PASSWORD in your .env before first launch.")
        return
    if db_get_user_by_username(ADMIN_USERNAME) is None:
        admin_user = {
            "id": "user-admin",
            "username": ADMIN_USERNAME,
            "email": ADMIN_EMAIL,
            "password": hash_password(ADMIN_PASSWORD),
            "role": "admin",
            "created_at": datetime.now().isoformat(),
        }
        db_create_user(admin_user)


# ── CRUD ───────────────────────────────────────────────────────────────────────

def get_user_by_id(user_id: str) -> Optional[Dict]:
    return db_get_user_by_id(user_id)


def get_user_by_email(email: str) -> Optional[Dict]:
    return db_get_user_by_email(email)


def get_user_by_username(username: str) -> Optional[Dict]:
    return db_get_user_by_username(username)


def create_user(email: str, password: str, role: str = "user") -> Dict:
    normalized_email = email.strip().lower()
    if db_get_user_by_email(normalized_email):
        raise ValueError("A user with this email already exists.")

    user_id = f"user-{int(datetime.now().timestamp())}"
    username = normalized_email.split("@")[0]
    new_user = {
        "id": user_id,
        "username": username,
        "email": normalized_email,
        "password": hash_password(password),
        "role": role,
        "created_at": datetime.now().isoformat(),
    }
    db_create_user(new_user)
    return new_user


def authenticate(identifier: str, password: str) -> Dict:
    identifier = identifier.strip()
    user = None
    if identifier.lower() == ADMIN_USERNAME:
        user = db_get_user_by_username(ADMIN_USERNAME)
    if user is None:
        user = db_get_user_by_username(identifier) or db_get_user_by_email(identifier)
    if not user or not verify_password(password, user.get("password", "")):
        raise ValueError("Invalid credentials")
    return user


# ── tokens ─────────────────────────────────────────────────────────────────────

def generate_token(user_id: str) -> str:
    token = str(uuid.uuid4())
    db_create_session(token, user_id, datetime.now().isoformat())
    return token


def get_user_by_token(token: str) -> Optional[Dict]:
    user_id = db_get_user_id_by_token(token)
    if not user_id:
        return None
    return db_get_user_by_id(user_id)


def revoke_token(token: str) -> None:
    db_delete_session(token)


# ── public shape ───────────────────────────────────────────────────────────────

def public_user(user: Dict) -> Dict:
    return {
        "id": user["id"],
        "username": user.get("username"),
        "email": user.get("email"),
        "role": user.get("role", "user"),
        # Support both DB column name and legacy key
        "createdAt": user.get("createdAt") or user.get("created_at"),
    }
