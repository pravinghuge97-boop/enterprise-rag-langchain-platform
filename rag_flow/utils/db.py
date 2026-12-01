"""
db.py — SQLite database layer for the RAG platform.

Replaces all JSON flat-file storage with a proper relational database.
Uses Python's built-in sqlite3 — no new dependencies required.

Tables:
  users, sessions, collections, collection_files, collection_folders,
  collection_shares, pipelines, chats, chat_messages, chat_shares,
  notifications, query_logs, connector_tokens
"""

import json
import os
import sqlite3
from contextlib import contextmanager
from datetime import datetime
from typing import Any, Dict, Generator, List, Optional

# ── path ──────────────────────────────────────────────────────────────────────
DATA_DIR = "data"
DB_PATH = os.path.join(DATA_DIR, "app.db")


# ── connection ─────────────────────────────────────────────────────────────────
@contextmanager
def get_conn() -> Generator[sqlite3.Connection, None, None]:
    """Return a thread-local connection with WAL mode and row_factory set."""
    os.makedirs(DATA_DIR, exist_ok=True)
    conn = sqlite3.connect(DB_PATH, check_same_thread=False)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA journal_mode=WAL")   # concurrent reads during write
    conn.execute("PRAGMA foreign_keys=ON")
    try:
        yield conn
        conn.commit()
    except Exception:
        conn.rollback()
        raise
    finally:
        conn.close()


# ── schema ─────────────────────────────────────────────────────────────────────
_SCHEMA = """
CREATE TABLE IF NOT EXISTS users (
    id          TEXT PRIMARY KEY,
    username    TEXT NOT NULL,
    email       TEXT NOT NULL UNIQUE,
    password    TEXT NOT NULL,
    role        TEXT NOT NULL DEFAULT 'user',
    created_at  TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS sessions (
    token       TEXT PRIMARY KEY,
    user_id     TEXT NOT NULL,
    created_at  TEXT NOT NULL,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS collections (
    id          TEXT PRIMARY KEY,
    name        TEXT NOT NULL,
    description TEXT DEFAULT '',
    type        TEXT DEFAULT 'mixed',
    user_id     TEXT NOT NULL,
    connector   TEXT DEFAULT NULL,   -- JSON blob for Google Drive info
    created_at  TEXT NOT NULL,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS collection_files (
    id              TEXT PRIMARY KEY,
    collection_id   TEXT NOT NULL,
    name            TEXT NOT NULL,
    type            TEXT NOT NULL,
    size            TEXT NOT NULL,
    path            TEXT NOT NULL,
    chunks          INTEGER DEFAULT 1,
    status          TEXT DEFAULT 'pending',
    source          TEXT DEFAULT NULL,
    google_drive_file_id TEXT DEFAULT NULL,
    source_path     TEXT DEFAULT NULL,
    FOREIGN KEY (collection_id) REFERENCES collections(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS collection_folders (
    id              TEXT PRIMARY KEY,
    collection_id   TEXT NOT NULL,
    name            TEXT NOT NULL,
    file_ids        TEXT DEFAULT '[]',  -- JSON array of file IDs
    FOREIGN KEY (collection_id) REFERENCES collections(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS collection_shares (
    id          TEXT PRIMARY KEY,
    col_id      TEXT NOT NULL,
    shared_by   TEXT NOT NULL,
    shared_with TEXT NOT NULL,
    permission  TEXT NOT NULL DEFAULT 'view',
    created_at  TEXT NOT NULL,
    UNIQUE(col_id, shared_with),
    FOREIGN KEY (col_id) REFERENCES collections(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS pipelines (
    id              TEXT PRIMARY KEY,
    name            TEXT NOT NULL,
    collection_id   TEXT NOT NULL,
    collection_name TEXT DEFAULT '',
    user_id         TEXT NOT NULL,
    status          TEXT NOT NULL DEFAULT 'queued',
    embedding_model TEXT DEFAULT '',
    llm_model       TEXT DEFAULT '',
    created_at      TEXT NOT NULL,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS chats (
    id          TEXT PRIMARY KEY,
    pipeline_id TEXT DEFAULT '',
    user_id     TEXT NOT NULL,
    name        TEXT DEFAULT 'New Chat',
    created_at  TEXT NOT NULL,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS chat_messages (
    id          TEXT PRIMARY KEY,
    chat_id     TEXT NOT NULL,
    role        TEXT NOT NULL,
    content     TEXT NOT NULL,
    sources     TEXT DEFAULT '[]',  -- JSON array
    timestamp   TEXT NOT NULL,
    FOREIGN KEY (chat_id) REFERENCES chats(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS chat_shares (
    id          TEXT PRIMARY KEY,
    chat_id     TEXT NOT NULL,
    shared_by   TEXT NOT NULL,
    shared_with TEXT NOT NULL,
    permission  TEXT NOT NULL DEFAULT 'view',
    created_at  TEXT NOT NULL,
    UNIQUE(chat_id, shared_with),
    FOREIGN KEY (chat_id) REFERENCES chats(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS notifications (
    id          TEXT PRIMARY KEY,
    user_id     TEXT NOT NULL,
    message     TEXT NOT NULL,
    link        TEXT DEFAULT '',
    is_read     INTEGER NOT NULL DEFAULT 0,
    created_at  TEXT NOT NULL,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS query_logs (
    id              TEXT PRIMARY KEY,
    user_id         TEXT NOT NULL,
    query           TEXT NOT NULL,
    timestamp       TEXT NOT NULL,
    confidence_score REAL DEFAULT 0.0,
    response_time_ms INTEGER DEFAULT 0,
    llm_model       TEXT DEFAULT '',
    sources         TEXT DEFAULT '[]',  -- JSON array
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS connector_tokens (
    user_id         TEXT NOT NULL,
    provider        TEXT NOT NULL DEFAULT 'google-drive',
    encrypted_token TEXT NOT NULL,
    updated_at      TEXT NOT NULL,
    PRIMARY KEY (user_id, provider)
);

CREATE TABLE IF NOT EXISTS slack_workspaces (
    workspace_id    TEXT PRIMARY KEY,
    workspace_name  TEXT NOT NULL,
    team_domain     TEXT NOT NULL,
    bot_token       TEXT NOT NULL,
    installed_user  TEXT NOT NULL,
    project_id      TEXT NOT NULL,
    user_id         TEXT NOT NULL,
    created_at      TEXT NOT NULL,
    updated_at      TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS slack_selected_channels (
    project_id  TEXT NOT NULL,
    channel_id  TEXT NOT NULL,
    selected    INTEGER NOT NULL DEFAULT 1,
    enabled     INTEGER NOT NULL DEFAULT 1,
    last_sync   TEXT NOT NULL,
    user_id     TEXT NOT NULL,
    updated_at  TEXT NOT NULL,
    PRIMARY KEY (project_id, channel_id)
);

CREATE TABLE IF NOT EXISTS slack_raw_messages (
    message_id  TEXT PRIMARY KEY,
    channel_id  TEXT NOT NULL,
    user        TEXT NOT NULL,
    text        TEXT NOT NULL,
    thread_ts   TEXT DEFAULT '',
    created_at  TEXT NOT NULL,
    edited_at   TEXT DEFAULT '',
    project_id  TEXT NOT NULL,
    user_id     TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS slack_sync_state (
    project_id      TEXT NOT NULL,
    channel_id      TEXT NOT NULL,
    last_sync       TEXT NOT NULL,
    last_message_ts TEXT DEFAULT '0',
    status          TEXT DEFAULT 'idle',
    retry_count     INTEGER DEFAULT 0,
    error_log       TEXT DEFAULT '',
    content_hash    TEXT DEFAULT '',
    user_id         TEXT NOT NULL,
    updated_at      TEXT NOT NULL,
    PRIMARY KEY (project_id, channel_id)
);

CREATE TABLE IF NOT EXISTS slack_thread_conversations (
    conversation_id TEXT PRIMARY KEY,
    project_id      TEXT NOT NULL,
    channel_id      TEXT NOT NULL,
    thread_ts       TEXT NOT NULL,
    root_user       TEXT NOT NULL,
    root_question   TEXT NOT NULL,
    reply_count     INTEGER NOT NULL DEFAULT 0,
    participants    TEXT NOT NULL,
    full_transcript TEXT NOT NULL,
    solution_text   TEXT DEFAULT '',
    created_at      TEXT NOT NULL,
    updated_at      TEXT NOT NULL,
    user_id         TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS slack_file_metadata (
    file_id         TEXT PRIMARY KEY,
    project_id      TEXT NOT NULL,
    channel_id      TEXT NOT NULL,
    message_id      TEXT NOT NULL,
    filename        TEXT NOT NULL,
    filetype        TEXT NOT NULL,
    size_bytes      INTEGER NOT NULL DEFAULT 0,
    mimetype        TEXT NOT NULL DEFAULT '',
    url_private     TEXT NOT NULL DEFAULT '',
    storage_path    TEXT NOT NULL,
    created_at      TEXT NOT NULL,
    user_id         TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS slack_knowledge_documents (
    doc_id          TEXT PRIMARY KEY,
    project_id      TEXT NOT NULL,
    file_id         TEXT NOT NULL,
    filename        TEXT NOT NULL,
    filetype        TEXT NOT NULL,
    extraction_type TEXT NOT NULL,
    content         TEXT NOT NULL,
    metadata        TEXT NOT NULL,
    created_at      TEXT NOT NULL,
    user_id         TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS slack_semantic_chunks (
    chunk_id         TEXT PRIMARY KEY,
    doc_id           TEXT NOT NULL,
    project_id       TEXT NOT NULL,
    chunk_index      INTEGER NOT NULL,
    heading          TEXT DEFAULT '',
    text_content     TEXT NOT NULL,
    start_char       INTEGER NOT NULL,
    end_char         INTEGER NOT NULL,
    token_count      INTEGER NOT NULL,
    overlap_size     INTEGER NOT NULL DEFAULT 0,
    filename         TEXT DEFAULT '',
    filetype         TEXT DEFAULT '',
    embedding_status TEXT DEFAULT 'pending',
    metadata         TEXT NOT NULL,
    created_at       TEXT NOT NULL,
    user_id          TEXT NOT NULL
);

-- Indexes for common lookups
CREATE INDEX IF NOT EXISTS idx_sessions_user   ON sessions(user_id);
CREATE INDEX IF NOT EXISTS idx_cols_user       ON collections(user_id);
CREATE INDEX IF NOT EXISTS idx_files_col       ON collection_files(collection_id);
CREATE INDEX IF NOT EXISTS idx_folders_col     ON collection_folders(collection_id);
CREATE INDEX IF NOT EXISTS idx_col_shares_col  ON collection_shares(col_id);
CREATE INDEX IF NOT EXISTS idx_col_shares_with ON collection_shares(shared_with);
CREATE INDEX IF NOT EXISTS idx_pipelines_user  ON pipelines(user_id);
CREATE INDEX IF NOT EXISTS idx_chats_user      ON chats(user_id);
CREATE INDEX IF NOT EXISTS idx_messages_chat   ON chat_messages(chat_id);
CREATE INDEX IF NOT EXISTS idx_chat_shares_chat ON chat_shares(chat_id);
CREATE INDEX IF NOT EXISTS idx_chat_shares_with ON chat_shares(shared_with);
CREATE INDEX IF NOT EXISTS idx_notifs_user     ON notifications(user_id);
CREATE INDEX IF NOT EXISTS idx_logs_user       ON query_logs(user_id);
"""


def init_db() -> None:
    """Create all tables and indexes if they do not exist yet."""
    os.makedirs(DATA_DIR, exist_ok=True)
    os.makedirs("uploads", exist_ok=True)
    with get_conn() as conn:
        conn.executescript(_SCHEMA)
        try:
            row = conn.execute(
                "SELECT sql FROM sqlite_master WHERE type='table' AND name='connector_tokens'"
            ).fetchone()
            sql_text = row["sql"] if row else ""
            if "PRIMARY KEY (user_id, provider)" not in sql_text:
                conn.execute("ALTER TABLE connector_tokens RENAME TO connector_tokens_old")
                conn.execute("""
                    CREATE TABLE connector_tokens (
                        user_id         TEXT NOT NULL,
                        provider        TEXT NOT NULL DEFAULT 'google-drive',
                        encrypted_token TEXT NOT NULL,
                        updated_at      TEXT NOT NULL,
                        PRIMARY KEY (user_id, provider)
                    );
                """)
                conn.execute("""
                    INSERT OR IGNORE INTO connector_tokens (user_id, provider, encrypted_token, updated_at)
                    SELECT user_id, COALESCE(provider, 'google-drive'), encrypted_token, updated_at FROM connector_tokens_old
                """)
                conn.execute("DROP TABLE connector_tokens_old")
                print("[DB Migration] Upgraded connector_tokens table to composite PRIMARY KEY (user_id, provider)")
        except Exception as e:
            print(f"[DB Migration] connector_tokens check: {e}")

        try:
            row_chunks = conn.execute(
                "SELECT sql FROM sqlite_master WHERE type='table' AND name='slack_semantic_chunks'"
            ).fetchone()
            sql_chunks = row_chunks["sql"] if row_chunks else ""
            if sql_chunks and "embedding_status" not in sql_chunks:
                conn.execute("ALTER TABLE slack_semantic_chunks ADD COLUMN embedding_status TEXT DEFAULT 'pending'")
                print("[DB Migration] Added embedding_status column to slack_semantic_chunks table.")
        except Exception as e:
            print(f"[DB Migration] slack_semantic_chunks check: {e}")

        try:
            row_sync = conn.execute(
                "SELECT sql FROM sqlite_master WHERE type='table' AND name='slack_sync_state'"
            ).fetchone()
            sql_sync = row_sync["sql"] if row_sync else ""
            if sql_sync and "content_hash" not in sql_sync:
                conn.execute("ALTER TABLE slack_sync_state ADD COLUMN content_hash TEXT DEFAULT ''")
                print("[DB Migration] Added content_hash column to slack_sync_state table.")
        except Exception as e:
            print(f"[DB Migration] slack_sync_state check: {e}")
        except Exception as e:
            print(f"[DB Migration] slack_sync_state check: {e}")

        # Ensure slack_raw_messages has a content_hash column for per-message idempotency
        try:
            row_raw = conn.execute(
                "SELECT sql FROM sqlite_master WHERE type='table' AND name='slack_raw_messages'"
            ).fetchone()
            sql_raw = row_raw["sql"] if row_raw else ""
            if sql_raw and "content_hash" not in sql_raw:
                conn.execute("ALTER TABLE slack_raw_messages ADD COLUMN content_hash TEXT DEFAULT ''")
                print("[DB Migration] Added content_hash column to slack_raw_messages table.")
        except Exception as e:
            print(f"[DB Migration] slack_raw_messages check: {e}")
    print(f"[DB] SQLite database ready at {os.path.abspath(DB_PATH)}")


# ── generic helpers ────────────────────────────────────────────────────────────

def row_to_dict(row: sqlite3.Row) -> Dict[str, Any]:
    return dict(row)


def rows_to_list(rows) -> List[Dict[str, Any]]:
    return [dict(r) for r in rows]


# ── USER helpers ───────────────────────────────────────────────────────────────

def db_get_user_by_id(user_id: str) -> Optional[Dict]:
    with get_conn() as conn:
        row = conn.execute(
            "SELECT * FROM users WHERE id = ?", (user_id,)
        ).fetchone()
    return row_to_dict(row) if row else None


def db_get_user_by_email(email: str) -> Optional[Dict]:
    with get_conn() as conn:
        row = conn.execute(
            "SELECT * FROM users WHERE LOWER(email) = LOWER(?)", (email,)
        ).fetchone()
    return row_to_dict(row) if row else None


def db_get_user_by_username(username: str) -> Optional[Dict]:
    with get_conn() as conn:
        row = conn.execute(
            "SELECT * FROM users WHERE LOWER(username) = LOWER(?)", (username,)
        ).fetchone()
    return row_to_dict(row) if row else None


def db_list_users() -> List[Dict]:
    with get_conn() as conn:
        rows = conn.execute(
            "SELECT * FROM users ORDER BY created_at DESC"
        ).fetchall()
    return rows_to_list(rows)


def db_create_user(user: Dict) -> None:
    with get_conn() as conn:
        conn.execute(
            "INSERT INTO users (id, username, email, password, role, created_at) "
            "VALUES (?, ?, ?, ?, ?, ?)",
            (user["id"], user["username"], user["email"],
             user["password"], user["role"], user["created_at"])
        )


def db_delete_user(user_id: str) -> bool:
    with get_conn() as conn:
        cur = conn.execute("DELETE FROM users WHERE id = ?", (user_id,))
    return cur.rowcount > 0


# ── SESSION (token) helpers ────────────────────────────────────────────────────

def db_create_session(token: str, user_id: str, created_at: str) -> None:
    with get_conn() as conn:
        conn.execute(
            "INSERT OR REPLACE INTO sessions (token, user_id, created_at) VALUES (?, ?, ?)",
            (token, user_id, created_at)
        )


def db_get_user_id_by_token(token: str) -> Optional[str]:
    with get_conn() as conn:
        row = conn.execute(
            "SELECT user_id FROM sessions WHERE token = ?", (token,)
        ).fetchone()
    return row["user_id"] if row else None


def db_delete_session(token: str) -> None:
    with get_conn() as conn:
        conn.execute("DELETE FROM sessions WHERE token = ?", (token,))


# ── COLLECTION helpers ─────────────────────────────────────────────────────────

def _build_collection(row: sqlite3.Row, conn: sqlite3.Connection) -> Dict:
    col = dict(row)
    files = conn.execute(
        "SELECT * FROM collection_files WHERE collection_id = ?", (col["id"],)
    ).fetchall()
    folders = conn.execute(
        "SELECT * FROM collection_folders WHERE collection_id = ?", (col["id"],)
    ).fetchall()

    col["files"] = []
    for f in files:
        fd = dict(f)
        col["files"].append(fd)

    col["folders"] = []
    for fld in folders:
        fd = dict(fld)
        fd["fileIds"] = json.loads(fd.pop("file_ids", "[]"))
        col["folders"].append(fd)

    # Rename DB columns to match legacy API shape
    col["userId"] = col.pop("user_id")
    col["createdAt"] = col.pop("created_at")

    # Parse connector JSON if present
    if col.get("connector"):
        try:
            col["connector"] = json.loads(col["connector"])
        except Exception:
            col["connector"] = None

    return col


def db_list_collections(user_id: Optional[str] = None) -> List[Dict]:
    with get_conn() as conn:
        if user_id:
            rows = conn.execute(
                "SELECT * FROM collections WHERE user_id = ? ORDER BY created_at DESC",
                (user_id,)
            ).fetchall()
        else:
            rows = conn.execute(
                "SELECT * FROM collections ORDER BY created_at DESC"
            ).fetchall()
        return [_build_collection(r, conn) for r in rows]


def db_get_collection(col_id: str) -> Optional[Dict]:
    with get_conn() as conn:
        row = conn.execute(
            "SELECT * FROM collections WHERE id = ?", (col_id,)
        ).fetchone()
        if not row:
            return None
        return _build_collection(row, conn)


def db_create_collection(col: Dict) -> None:
    with get_conn() as conn:
        conn.execute(
            "INSERT INTO collections (id, name, description, type, user_id, created_at) "
            "VALUES (?, ?, ?, ?, ?, ?)",
            (col["id"], col["name"], col.get("description", ""),
             col.get("type", "mixed"), col["userId"], col["createdAt"])
        )


def db_update_collection(col_id: str, name: Optional[str] = None,
                         description: Optional[str] = None,
                         connector: Optional[Dict] = None) -> None:
    with get_conn() as conn:
        if name is not None:
            conn.execute("UPDATE collections SET name = ? WHERE id = ?", (name, col_id))
        if description is not None:
            conn.execute("UPDATE collections SET description = ? WHERE id = ?", (description, col_id))
        if connector is not None:
            conn.execute("UPDATE collections SET connector = ? WHERE id = ?",
                         (json.dumps(connector), col_id))


def db_delete_collection(col_id: str) -> bool:
    with get_conn() as conn:
        cur = conn.execute("DELETE FROM collections WHERE id = ?", (col_id,))
    return cur.rowcount > 0


# ── COLLECTION FILE helpers ────────────────────────────────────────────────────

def db_add_file_to_collection(col_id: str, file_obj: Dict) -> None:
    with get_conn() as conn:
        conn.execute(
            "INSERT INTO collection_files "
            "(id, collection_id, name, type, size, path, chunks, status, source, google_drive_file_id, source_path) "
            "VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
            (file_obj["id"], col_id, file_obj["name"], file_obj["type"],
             file_obj["size"], file_obj["path"], file_obj.get("chunks", 1),
             file_obj.get("status", "pending"), file_obj.get("source"),
             file_obj.get("googleDriveFileId"), file_obj.get("sourcePath"))
        )


def db_get_file(col_id: str, file_id: str) -> Optional[Dict]:
    with get_conn() as conn:
        row = conn.execute(
            "SELECT * FROM collection_files WHERE collection_id = ? AND id = ?",
            (col_id, file_id)
        ).fetchone()
    return dict(row) if row else None


def db_delete_file(file_id: str) -> bool:
    with get_conn() as conn:
        cur = conn.execute("DELETE FROM collection_files WHERE id = ?", (file_id,))
    return cur.rowcount > 0


def db_move_file(file_id: str, target_collection_id: str) -> bool:
    """Move a file record to a different collection."""
    with get_conn() as conn:
        cur = conn.execute(
            "UPDATE collection_files SET collection_id = ? WHERE id = ?",
            (target_collection_id, file_id)
        )
    return cur.rowcount > 0


def db_update_file(file_id: str, updates: Dict) -> None:
    with get_conn() as conn:
        for col, val in updates.items():
            conn.execute(f"UPDATE collection_files SET {col} = ? WHERE id = ?", (val, file_id))


def db_remove_file_from_folders(col_id: str, file_id: str) -> None:
    """Remove a file_id from all folder file_ids arrays in a collection."""
    with get_conn() as conn:
        folders = conn.execute(
            "SELECT * FROM collection_folders WHERE collection_id = ?", (col_id,)
        ).fetchall()
        for fld in folders:
            ids = json.loads(fld["file_ids"] or "[]")
            if file_id in ids:
                ids.remove(file_id)
                conn.execute(
                    "UPDATE collection_folders SET file_ids = ? WHERE id = ?",
                    (json.dumps(ids), fld["id"])
                )


def db_get_file_by_drive_id(col_id: str, drive_file_id: str, name: str) -> Optional[Dict]:
    with get_conn() as conn:
        row = conn.execute(
            "SELECT * FROM collection_files WHERE collection_id = ? AND google_drive_file_id = ? AND name = ?",
            (col_id, drive_file_id, name)
        ).fetchone()
    return dict(row) if row else None


def db_get_file_by_source_channel(col_id: str, source: str, channel_id: str) -> Optional[Dict]:
    """Find an existing Slack transcript file in a collection by source and channel_id embedded in the file name or id."""
    with get_conn() as conn:
        # Match by source and name pattern like 'slack_{channel}_transcript.txt'
        row = conn.execute(
            "SELECT * FROM collection_files WHERE collection_id = ? AND source = ? AND name LIKE ?",
            (col_id, source, f"%{channel_id}%")
        ).fetchone()
    return dict(row) if row else None


def db_get_collection_files_by_status(col_id: str, statuses: List[str]) -> List[Dict]:
    """Get files from a collection that match any of the given statuses."""
    if not statuses:
        return []
    placeholders = ','.join('?' for _ in statuses)
    with get_conn() as conn:
        rows = conn.execute(
            f"SELECT * FROM collection_files WHERE collection_id = ? AND status IN ({placeholders})",
            (col_id, *statuses)
        ).fetchall()
    return [dict(r) for r in rows]


# ── COLLECTION SHARE helpers ───────────────────────────────────────────────────

def db_get_collection_shares(col_id: str) -> List[Dict]:
    with get_conn() as conn:
        rows = conn.execute(
            "SELECT * FROM collection_shares WHERE col_id = ?", (col_id,)
        ).fetchall()
    return rows_to_list(rows)


def db_get_user_collection_shares(user_id: str) -> List[Dict]:
    with get_conn() as conn:
        rows = conn.execute(
            "SELECT * FROM collection_shares WHERE shared_with = ?", (user_id,)
        ).fetchall()
    return rows_to_list(rows)


def db_upsert_collection_share(share: Dict) -> None:
    with get_conn() as conn:
        conn.execute(
            "INSERT INTO collection_shares (id, col_id, shared_by, shared_with, permission, created_at) "
            "VALUES (?, ?, ?, ?, ?, ?) "
            "ON CONFLICT(col_id, shared_with) DO UPDATE SET permission=excluded.permission",
            (share["id"], share["col_id"], share["shared_by"],
             share["shared_with"], share["permission"], share["created_at"])
        )


def db_delete_collection_share(col_id: str, user_id: str) -> None:
    with get_conn() as conn:
        conn.execute(
            "DELETE FROM collection_shares WHERE col_id = ? AND shared_with = ?",
            (col_id, user_id)
        )


def db_delete_collection_shares_for_col(col_id: str) -> None:
    with get_conn() as conn:
        conn.execute("DELETE FROM collection_shares WHERE col_id = ?", (col_id,))


def db_get_collection_share(col_id: str, user_id: str) -> Optional[Dict]:
    with get_conn() as conn:
        row = conn.execute(
            "SELECT * FROM collection_shares WHERE col_id = ? AND shared_with = ?",
            (col_id, user_id)
        ).fetchone()
    return dict(row) if row else None


# ── PIPELINE helpers ───────────────────────────────────────────────────────────

def db_list_pipelines(user_id: Optional[str] = None) -> List[Dict]:
    with get_conn() as conn:
        if user_id:
            rows = conn.execute(
                "SELECT * FROM pipelines WHERE user_id = ? ORDER BY created_at DESC",
                (user_id,)
            ).fetchall()
        else:
            rows = conn.execute(
                "SELECT * FROM pipelines ORDER BY created_at DESC"
            ).fetchall()
    result = []
    for r in rows:
        p = dict(r)
        p["userId"] = p.pop("user_id")
        p["collectionId"] = p.pop("collection_id")
        p["collectionName"] = p.pop("collection_name")
        p["embeddingModel"] = p.pop("embedding_model")
        p["llmModel"] = p.pop("llm_model")
        p["createdAt"] = p.pop("created_at")
        result.append(p)
    return result


def db_get_pipeline(pipeline_id: str) -> Optional[Dict]:
    with get_conn() as conn:
        row = conn.execute(
            "SELECT * FROM pipelines WHERE id = ?", (pipeline_id,)
        ).fetchone()
    if not row:
        return None
    p = dict(row)
    p["userId"] = p.pop("user_id")
    p["collectionId"] = p.pop("collection_id")
    p["collectionName"] = p.pop("collection_name")
    p["embeddingModel"] = p.pop("embedding_model")
    p["llmModel"] = p.pop("llm_model")
    p["createdAt"] = p.pop("created_at")
    p["error"] = p.pop("error", "")
    return p


def db_create_pipeline(pipeline: Dict) -> None:
    with get_conn() as conn:
        conn.execute(
            "INSERT INTO pipelines (id, name, collection_id, collection_name, user_id, status, embedding_model, llm_model, created_at) "
            "VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)",
            (pipeline["id"], pipeline["name"], pipeline["collectionId"],
             pipeline.get("collectionName", ""), pipeline["userId"],
             pipeline.get("status", "queued"), pipeline.get("embeddingModel", ""),
             pipeline.get("llmModel", ""), pipeline["createdAt"])
        )


def db_update_pipeline(pipeline_id: str, updates: Dict) -> Optional[Dict]:
    _col_map = {
        "name": "name",
        "collectionName": "collection_name",
        "status": "status",
        "embeddingModel": "embedding_model",
        "llmModel": "llm_model",
        "error": "error"
    }
    with get_conn() as conn:
        for key, val in updates.items():
            db_col = _col_map.get(key)
            if db_col:
                conn.execute(
                    f"UPDATE pipelines SET {db_col} = ? WHERE id = ?", (val, pipeline_id)
                )
    return db_get_pipeline(pipeline_id)


def db_delete_pipeline(pipeline_id: str) -> bool:
    with get_conn() as conn:
        cur = conn.execute("DELETE FROM pipelines WHERE id = ?", (pipeline_id,))
    return cur.rowcount > 0


def db_delete_all_pipelines() -> None:
    with get_conn() as conn:
        conn.execute("DELETE FROM pipelines")


# ── CHAT helpers ───────────────────────────────────────────────────────────────

def _build_chat(row: sqlite3.Row, conn: sqlite3.Connection) -> Dict:
    chat = dict(row)
    msgs = conn.execute(
        "SELECT * FROM chat_messages WHERE chat_id = ? ORDER BY rowid ASC", (chat["id"],)
    ).fetchall()
    messages = []
    for m in msgs:
        md = dict(m)
        md["sources"] = json.loads(md.get("sources") or "[]")
        # Ensure frontend compatibility keys
        md["text"] = md.get("content", "")
        md["time"] = md.get("timestamp", "")
        messages.append(md)
    chat["messages"] = messages
    chat["userId"] = chat.pop("user_id")
    chat["pipelineId"] = chat.pop("pipeline_id")
    chat["createdAt"] = chat.pop("created_at")
    return chat


def db_list_chats(user_id: str) -> List[Dict]:
    with get_conn() as conn:
        rows = conn.execute(
            "SELECT * FROM chats WHERE user_id = ? ORDER BY created_at DESC",
            (user_id,)
        ).fetchall()
        return [_build_chat(r, conn) for r in rows]


def db_get_chat(chat_id: str) -> Optional[Dict]:
    with get_conn() as conn:
        row = conn.execute(
            "SELECT * FROM chats WHERE id = ?", (chat_id,)
        ).fetchone()
        if not row:
            return None
        return _build_chat(row, conn)


def db_upsert_chat(chat_data: Dict, user_id: str) -> None:
    """Create or update a chat session and replace its messages."""
    with get_conn() as conn:
        existing = conn.execute(
            "SELECT id FROM chats WHERE id = ?", (chat_data["id"],)
        ).fetchone()

        if existing:
            conn.execute(
                "UPDATE chats SET name = ?, pipeline_id = ? WHERE id = ?",
                (chat_data.get("name", "New Chat"), chat_data.get("pipelineId", ""), chat_data["id"])
            )
        else:
            conn.execute(
                "INSERT INTO chats (id, pipeline_id, user_id, name, created_at) VALUES (?, ?, ?, ?, ?)",
                (chat_data["id"], chat_data.get("pipelineId", ""), user_id,
                 chat_data.get("name", "New Chat"), chat_data.get("createdAt", ""))
            )

        # Replace messages
        conn.execute("DELETE FROM chat_messages WHERE chat_id = ?", (chat_data["id"],))
        import uuid
        for idx, msg in enumerate(chat_data.get("messages", [])):
            raw_id = msg.get("id")
            # If msg id is missing or generic like 'welcome', make it unique per session
            if not raw_id or raw_id == "welcome":
                msg_id = f"{chat_data['id']}_welcome_{idx}"
            else:
                msg_id = f"{chat_data['id']}_{raw_id}"

            content = msg.get("text") or msg.get("content", "")
            timestamp = msg.get("time") or msg.get("timestamp", datetime.now().isoformat())

            conn.execute(
                "INSERT OR REPLACE INTO chat_messages (id, chat_id, role, content, sources, timestamp) "
                "VALUES (?, ?, ?, ?, ?, ?)",
                (msg_id,
                 chat_data["id"], msg.get("role", "user"),
                 content,
                 json.dumps(msg.get("sources", [])),
                 timestamp)
            )


def db_ensure_chat_exists(chat_id: str, user_id: str, name: str = "Shared Chat",
                          pipeline_id: str = "") -> None:
    with get_conn() as conn:
        existing = conn.execute("SELECT id FROM chats WHERE id = ?", (chat_id,)).fetchone()
        if not existing:
            from datetime import datetime
            conn.execute(
                "INSERT INTO chats (id, pipeline_id, user_id, name, created_at) VALUES (?, ?, ?, ?, ?)",
                (chat_id, pipeline_id, user_id, name, datetime.now().isoformat())
            )


def db_delete_chat(chat_id: str) -> bool:
    with get_conn() as conn:
        cur = conn.execute("DELETE FROM chats WHERE id = ?", (chat_id,))
    return cur.rowcount > 0


def db_get_chat_owner(chat_id: str) -> Optional[str]:
    with get_conn() as conn:
        row = conn.execute("SELECT user_id FROM chats WHERE id = ?", (chat_id,)).fetchone()
    return row["user_id"] if row else None


# ── CHAT SHARE helpers ─────────────────────────────────────────────────────────

def db_get_chat_share(chat_id: str, user_id: str) -> Optional[Dict]:
    with get_conn() as conn:
        row = conn.execute(
            "SELECT * FROM chat_shares WHERE chat_id = ? AND shared_with = ?",
            (chat_id, user_id)
        ).fetchone()
    return dict(row) if row else None


def db_upsert_chat_share(share: Dict) -> None:
    with get_conn() as conn:
        conn.execute(
            "INSERT INTO chat_shares (id, chat_id, shared_by, shared_with, permission, created_at) "
            "VALUES (?, ?, ?, ?, ?, ?) "
            "ON CONFLICT(chat_id, shared_with) DO UPDATE SET permission=excluded.permission",
            (share["id"], share["chat_id"], share["shared_by"],
             share["shared_with"], share["permission"], share["created_at"])
        )


def db_delete_chat_share(chat_id: str, user_id: str) -> None:
    with get_conn() as conn:
        conn.execute(
            "DELETE FROM chat_shares WHERE chat_id = ? AND shared_with = ?",
            (chat_id, user_id)
        )


def db_delete_chat_shares_for_chat(chat_id: str) -> None:
    with get_conn() as conn:
        conn.execute("DELETE FROM chat_shares WHERE chat_id = ?", (chat_id,))


def db_get_user_chat_shares(user_id: str) -> List[Dict]:
    with get_conn() as conn:
        rows = conn.execute(
            "SELECT * FROM chat_shares WHERE shared_with = ?", (user_id,)
        ).fetchall()
    return rows_to_list(rows)


# ── NOTIFICATION helpers ───────────────────────────────────────────────────────

def db_list_notifications(user_id: str) -> List[Dict]:
    with get_conn() as conn:
        rows = conn.execute(
            "SELECT * FROM notifications WHERE user_id = ? ORDER BY created_at DESC",
            (user_id,)
        ).fetchall()
    result = []
    for r in rows:
        n = dict(r)
        n["read"] = bool(n.pop("is_read"))
        result.append(n)
    return result


def db_create_notification(notif: Dict) -> None:
    with get_conn() as conn:
        conn.execute(
            "INSERT INTO notifications (id, user_id, message, link, is_read, created_at) "
            "VALUES (?, ?, ?, ?, ?, ?)",
            (notif["id"], notif["user_id"], notif["message"],
             notif.get("link", ""), 0, notif["created_at"])
        )


def db_mark_all_notifications_read(user_id: str) -> None:
    with get_conn() as conn:
        conn.execute(
            "UPDATE notifications SET is_read = 1 WHERE user_id = ?", (user_id,)
        )


def db_mark_notification_read(notification_id: str, user_id: str) -> bool:
    with get_conn() as conn:
        cur = conn.execute(
            "UPDATE notifications SET is_read = 1 WHERE id = ? AND user_id = ?",
            (notification_id, user_id)
        )
    return cur.rowcount > 0


def db_delete_all_notifications(user_id: str) -> None:
    with get_conn() as conn:
        conn.execute("DELETE FROM notifications WHERE user_id = ?", (user_id,))


def db_delete_notification(notification_id: str, user_id: str) -> bool:
    with get_conn() as conn:
        cur = conn.execute(
            "DELETE FROM notifications WHERE id = ? AND user_id = ?",
            (notification_id, user_id)
        )
    return cur.rowcount > 0


# ── QUERY LOG helpers ──────────────────────────────────────────────────────────

def db_insert_query_log(log: Dict) -> None:
    with get_conn() as conn:
        conn.execute(
            "INSERT INTO query_logs (id, user_id, query, timestamp, confidence_score, response_time_ms, llm_model, sources) "
            "VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
            (log["id"], log["user_id"], log["query"], log["timestamp"],
             log.get("confidence_score", 0.0), log.get("response_time_ms", 0),
             log.get("llm_model", ""), json.dumps(log.get("sources", [])))
        )


def db_list_query_logs(user_id: Optional[str] = None) -> List[Dict]:
    with get_conn() as conn:
        if user_id:
            rows = conn.execute(
                "SELECT * FROM query_logs WHERE user_id = ? ORDER BY timestamp DESC",
                (user_id,)
            ).fetchall()
        else:
            rows = conn.execute(
                "SELECT * FROM query_logs ORDER BY timestamp DESC"
            ).fetchall()
    result = []
    for r in rows:
        log = dict(r)
        log["sources"] = json.loads(log.get("sources") or "[]")
        result.append(log)
    return result


# ── CONNECTOR TOKEN helpers ────────────────────────────────────────────────────

def db_save_connector_token(user_id: str, encrypted_token: str, updated_at: str, provider: str = "google-drive") -> None:
    with get_conn() as conn:
        conn.execute(
            "DELETE FROM connector_tokens WHERE user_id = ? AND provider = ?",
            (user_id, provider)
        )
        conn.execute(
            "INSERT INTO connector_tokens (user_id, provider, encrypted_token, updated_at) VALUES (?, ?, ?, ?)",
            (user_id, provider, encrypted_token, updated_at)
        )


def db_get_connector_token(user_id: str, provider: str = "google-drive") -> Optional[str]:
    with get_conn() as conn:
        row = conn.execute(
            "SELECT encrypted_token FROM connector_tokens WHERE user_id = ? AND provider = ?",
            (user_id, provider)
        ).fetchone()
        if not row and provider == "google-drive":
            row = conn.execute(
                "SELECT encrypted_token FROM connector_tokens WHERE user_id = ?",
                (user_id,)
            ).fetchone()
    return row["encrypted_token"] if row else None


def db_delete_connector_token(user_id: str, provider: str = "google-drive") -> None:
    with get_conn() as conn:
        conn.execute("DELETE FROM connector_tokens WHERE user_id = ? AND provider = ?", (user_id, provider))


# ── SLACK WORKSPACE helpers ───────────────────────────────────────────────────

def db_save_slack_workspace(
    workspace_id: str,
    workspace_name: str,
    team_domain: str,
    bot_token: str,
    installed_user: str,
    project_id: str,
    user_id: str
) -> Dict[str, Any]:
    now = datetime.now().isoformat()
    with get_conn() as conn:
        conn.execute(
            """
            INSERT INTO slack_workspaces (
                workspace_id, workspace_name, team_domain, bot_token, installed_user, project_id, user_id, created_at, updated_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
            ON CONFLICT(workspace_id) DO UPDATE SET
                workspace_name=excluded.workspace_name,
                team_domain=excluded.team_domain,
                bot_token=excluded.bot_token,
                installed_user=excluded.installed_user,
                project_id=excluded.project_id,
                user_id=excluded.user_id,
                updated_at=excluded.updated_at
            """,
            (workspace_id, workspace_name, team_domain, bot_token, installed_user, project_id, user_id, now, now)
        )
    return {
        "workspace_id": workspace_id,
        "workspace_name": workspace_name,
        "team_domain": team_domain,
        "bot_token": bot_token,
        "installed_user": installed_user,
        "project_id": project_id,
        "user_id": user_id,
        "updated_at": now
    }


def db_get_slack_workspaces(user_id: Optional[str] = None) -> List[Dict[str, Any]]:
    with get_conn() as conn:
        if user_id:
            rows = conn.execute(
                "SELECT * FROM slack_workspaces WHERE user_id = ? ORDER BY updated_at DESC",
                (user_id,)
            ).fetchall()
        else:
            rows = conn.execute(
                "SELECT * FROM slack_workspaces ORDER BY updated_at DESC"
            ).fetchall()
    return [dict(r) for r in rows]


def db_get_slack_workspace(workspace_id: str) -> Optional[Dict[str, Any]]:
    with get_conn() as conn:
        row = conn.execute(
            "SELECT * FROM slack_workspaces WHERE workspace_id = ?",
            (workspace_id,)
        ).fetchone()
    return dict(row) if row else None


def db_delete_slack_workspace(workspace_id: str, user_id: Optional[str] = None) -> bool:
    with get_conn() as conn:
        if user_id:
            cursor = conn.execute(
                "DELETE FROM slack_workspaces WHERE workspace_id = ? AND user_id = ?",
                (workspace_id, user_id)
            )
        else:
            cursor = conn.execute(
                "DELETE FROM slack_workspaces WHERE workspace_id = ?",
                (workspace_id,)
            )
        return cursor.rowcount > 0


def db_save_slack_channel_selections(
    project_id: str,
    channel_ids: List[str],
    user_id: str,
    enabled: bool = True
) -> List[Dict[str, Any]]:
    now = datetime.now().isoformat()
    results = []
    with get_conn() as conn:
        for cid in channel_ids:
            conn.execute(
                """
                INSERT INTO slack_selected_channels (
                    project_id, channel_id, selected, enabled, last_sync, user_id, updated_at
                ) VALUES (?, ?, 1, ?, ?, ?, ?)
                ON CONFLICT(project_id, channel_id) DO UPDATE SET
                    selected=1,
                    enabled=excluded.enabled,
                    updated_at=excluded.updated_at
                """,
                (project_id, cid, 1 if enabled else 0, now, user_id, now)
            )
            results.append({
                "project_id": project_id,
                "channel_id": cid,
                "selected": True,
                "enabled": enabled,
                "last_sync": now,
                "user_id": user_id,
                "updated_at": now
            })
    return results


def db_get_slack_channel_selections(project_id: str, user_id: Optional[str] = None) -> List[Dict[str, Any]]:
    with get_conn() as conn:
        if user_id:
            rows = conn.execute(
                "SELECT project_id, channel_id, selected, enabled, last_sync, user_id, updated_at FROM slack_selected_channels WHERE project_id = ? AND user_id = ? AND selected = 1",
                (project_id, user_id)
            ).fetchall()
        else:
            rows = conn.execute(
                "SELECT project_id, channel_id, selected, enabled, last_sync, user_id, updated_at FROM slack_selected_channels WHERE project_id = ? AND selected = 1",
                (project_id,)
            ).fetchall()
    results = []
    for r in rows:
        d = dict(r)
        d["selected"] = bool(d["selected"])
        d["enabled"] = bool(d["enabled"])
        results.append(d)
    return results


def db_save_slack_raw_messages(messages: List[Dict[str, Any]]) -> int:
    saved_count = 0
    with get_conn() as conn:
        for m in messages:
            conn.execute(
                """
                INSERT INTO slack_raw_messages (
                    message_id, channel_id, user, text, thread_ts, created_at, edited_at, project_id, user_id, content_hash
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
                ON CONFLICT(message_id) DO UPDATE SET
                    user=excluded.user,
                    text=excluded.text,
                    thread_ts=excluded.thread_ts,
                    edited_at=excluded.edited_at,
                    content_hash=excluded.content_hash
                """,
                (
                    m["message_id"],
                    m["channel_id"],
                    m["user"],
                    m["text"],
                    m.get("thread_ts", ""),
                    m["created_at"],
                    m.get("edited_at", ""),
                    m["project_id"],
                    m["user_id"],
                    m.get("content_hash", "")
                )
            )
            saved_count += 1
    return saved_count


def db_get_slack_raw_messages(project_id: str, channel_id: Optional[str] = None) -> List[Dict[str, Any]]:
    with get_conn() as conn:
        if channel_id:
            rows = conn.execute(
                "SELECT message_id, channel_id, user, text, thread_ts, created_at, edited_at, project_id, user_id, content_hash FROM slack_raw_messages WHERE project_id = ? AND channel_id = ? ORDER BY created_at ASC",
                (project_id, channel_id)
            ).fetchall()
        else:
            rows = conn.execute(
                "SELECT message_id, channel_id, user, text, thread_ts, created_at, edited_at, project_id, user_id, content_hash FROM slack_raw_messages WHERE project_id = ? ORDER BY created_at ASC",
                (project_id,)
            ).fetchall()
    return [dict(r) for r in rows]


def db_delete_slack_raw_message(message_id: str) -> bool:
    with get_conn() as conn:
        cur = conn.execute("DELETE FROM slack_raw_messages WHERE message_id = ?", (message_id,))
    return cur.rowcount > 0


def db_get_slack_sync_state(project_id: str, channel_id: str) -> Optional[Dict[str, Any]]:
    with get_conn() as conn:
        row = conn.execute(
            "SELECT project_id, channel_id, last_sync, last_message_ts, status, retry_count, error_log, content_hash, user_id, updated_at FROM slack_sync_state WHERE project_id = ? AND channel_id = ?",
            (project_id, channel_id)
        ).fetchone()
    return dict(row) if row else None


def db_update_slack_sync_state(
    project_id: str,
    channel_id: str,
    last_sync: str,
    last_message_ts: str,
    status: str = "success",
    retry_count: int = 0,
    error_log: str = "",
    content_hash: str = "",
    user_id: str = "system"
) -> Dict[str, Any]:
    now = datetime.now().isoformat()
    with get_conn() as conn:
        conn.execute(
            """
            INSERT INTO slack_sync_state (
                project_id, channel_id, last_sync, last_message_ts, status, retry_count, error_log, content_hash, user_id, updated_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            ON CONFLICT(project_id, channel_id) DO UPDATE SET
                last_sync=excluded.last_sync,
                last_message_ts=CASE WHEN excluded.last_message_ts != '0' AND excluded.last_message_ts != '' THEN excluded.last_message_ts ELSE slack_sync_state.last_message_ts END,
                status=excluded.status,
                retry_count=excluded.retry_count,
                error_log=excluded.error_log,
                content_hash=excluded.content_hash,
                user_id=excluded.user_id,
                updated_at=excluded.updated_at
            """,
            (project_id, channel_id, last_sync, last_message_ts, status, retry_count, error_log, content_hash, user_id, now)
        )
    return {
        "project_id": project_id,
        "channel_id": channel_id,
        "last_sync": last_sync,
        "last_message_ts": last_message_ts,
        "status": status,
        "retry_count": retry_count,
        "error_log": error_log,
        "content_hash": content_hash,
        "user_id": user_id,
        "updated_at": now
    }


def db_get_all_slack_sync_states(project_id: str, user_id: Optional[str] = None) -> List[Dict[str, Any]]:
    with get_conn() as conn:
        if user_id:
            rows = conn.execute(
                "SELECT project_id, channel_id, last_sync, last_message_ts, status, retry_count, error_log, content_hash, user_id, updated_at FROM slack_sync_state WHERE project_id = ? AND user_id = ?",
                (project_id, user_id)
            ).fetchall()
        else:
            rows = conn.execute(
                "SELECT project_id, channel_id, last_sync, last_message_ts, status, retry_count, error_log, content_hash, user_id, updated_at FROM slack_sync_state WHERE project_id = ?",
                (project_id,)
            ).fetchall()
    return [dict(r) for r in rows]


def db_save_slack_thread_conversations(threads: List[Dict[str, Any]]) -> int:
    saved_count = 0
    now = datetime.now().isoformat()
    with get_conn() as conn:
        for t in threads:
            conn.execute(
                """
                INSERT INTO slack_thread_conversations (
                    conversation_id, project_id, channel_id, thread_ts, root_user, root_question, reply_count, participants, full_transcript, solution_text, created_at, updated_at, user_id
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                ON CONFLICT(conversation_id) DO UPDATE SET
                    root_user=excluded.root_user,
                    root_question=excluded.root_question,
                    reply_count=excluded.reply_count,
                    participants=excluded.participants,
                    full_transcript=excluded.full_transcript,
                    solution_text=excluded.solution_text,
                    updated_at=excluded.updated_at
                """,
                (
                    t["conversation_id"],
                    t["project_id"],
                    t["channel_id"],
                    t["thread_ts"],
                    t["root_user"],
                    t["root_question"],
                    t.get("reply_count", 0),
                    json.dumps(t.get("participants", [])) if isinstance(t.get("participants"), list) else str(t.get("participants", "[]")),
                    t["full_transcript"],
                    t.get("solution_text", ""),
                    t.get("created_at", now),
                    now,
                    t["user_id"]
                )
            )
            saved_count += 1
    return saved_count


def db_get_slack_thread_conversations(project_id: str, channel_id: Optional[str] = None) -> List[Dict[str, Any]]:
    with get_conn() as conn:
        if channel_id:
            rows = conn.execute(
                "SELECT conversation_id, project_id, channel_id, thread_ts, root_user, root_question, reply_count, participants, full_transcript, solution_text, created_at, updated_at, user_id FROM slack_thread_conversations WHERE project_id = ? AND channel_id = ? ORDER BY created_at ASC",
                (project_id, channel_id)
            ).fetchall()
        else:
            rows = conn.execute(
                "SELECT conversation_id, project_id, channel_id, thread_ts, root_user, root_question, reply_count, participants, full_transcript, solution_text, created_at, updated_at, user_id FROM slack_thread_conversations WHERE project_id = ? ORDER BY created_at ASC",
                (project_id,)
            ).fetchall()
    results = []
    for r in rows:
        d = dict(r)
        try:
            d["participants"] = json.loads(d["participants"])
        except Exception:
            pass
        results.append(d)
    return results


def db_save_slack_file_metadata(files_list: List[Dict[str, Any]]) -> int:
    saved_count = 0
    now = datetime.now().isoformat()
    with get_conn() as conn:
        for f in files_list:
            conn.execute(
                """
                INSERT INTO slack_file_metadata (
                    file_id, project_id, channel_id, message_id, filename, filetype, size_bytes, mimetype, url_private, storage_path, created_at, user_id
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                ON CONFLICT(file_id) DO UPDATE SET
                    filename=excluded.filename,
                    filetype=excluded.filetype,
                    size_bytes=excluded.size_bytes,
                    mimetype=excluded.mimetype,
                    url_private=excluded.url_private,
                    storage_path=excluded.storage_path
                """,
                (
                    f["file_id"],
                    f["project_id"],
                    f.get("channel_id", "general"),
                    f.get("message_id", ""),
                    f["filename"],
                    f["filetype"],
                    f.get("size_bytes", 0),
                    f.get("mimetype", ""),
                    f.get("url_private", ""),
                    f["storage_path"],
                    f.get("created_at", now),
                    f["user_id"]
                )
            )
            saved_count += 1
    return saved_count


def db_get_slack_file_metadata(project_id: str, channel_id: Optional[str] = None) -> List[Dict[str, Any]]:
    with get_conn() as conn:
        if channel_id:
            rows = conn.execute(
                "SELECT file_id, project_id, channel_id, message_id, filename, filetype, size_bytes, mimetype, url_private, storage_path, created_at, user_id FROM slack_file_metadata WHERE project_id = ? AND channel_id = ? ORDER BY created_at ASC",
                (project_id, channel_id)
            ).fetchall()
        else:
            rows = conn.execute(
                "SELECT file_id, project_id, channel_id, message_id, filename, filetype, size_bytes, mimetype, url_private, storage_path, created_at, user_id FROM slack_file_metadata WHERE project_id = ? ORDER BY created_at ASC",
                (project_id,)
            ).fetchall()
    return [dict(r) for r in rows]


def db_delete_slack_file_metadata(file_id: str) -> bool:
    with get_conn() as conn:
        cur = conn.execute("DELETE FROM slack_file_metadata WHERE file_id = ?", (file_id,))
    return cur.rowcount > 0


def db_get_slack_knowledge_documents(project_id: str) -> List[Dict[str, Any]]:
    with get_conn() as conn:
        rows = conn.execute(
            "SELECT doc_id, project_id, file_id, filename, filetype, extraction_type, content, metadata, created_at, user_id FROM slack_knowledge_documents WHERE project_id = ? ORDER BY created_at ASC",
            (project_id,)
        ).fetchall()
    results = []
    for r in rows:
        d = dict(r)
        try:
            d["metadata"] = json.loads(d.get("metadata") or "{}")
        except Exception:
            pass
        results.append(d)
    return results


def db_delete_slack_knowledge_document(doc_id: str) -> bool:
    with get_conn() as conn:
        cur = conn.execute("DELETE FROM slack_knowledge_documents WHERE doc_id = ?", (doc_id,))
    return cur.rowcount > 0


def db_delete_slack_semantic_chunks_by_doc_id(doc_id: str) -> int:
    with get_conn() as conn:
        cur = conn.execute("DELETE FROM slack_semantic_chunks WHERE doc_id = ?", (doc_id,))
    return cur.rowcount


def db_save_slack_knowledge_documents(docs_list: List[Dict[str, Any]]) -> int:
    saved_count = 0
    now = datetime.now().isoformat()
    with get_conn() as conn:
        for d in docs_list:
            conn.execute(
                """
                INSERT INTO slack_knowledge_documents (
                    doc_id, project_id, file_id, filename, filetype, extraction_type, content, metadata, created_at, user_id
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                ON CONFLICT(doc_id) DO UPDATE SET
                    filename=excluded.filename,
                    filetype=excluded.filetype,
                    extraction_type=excluded.extraction_type,
                    content=excluded.content,
                    metadata=excluded.metadata
                """,
                (
                    d["doc_id"],
                    d["project_id"],
                    d["file_id"],
                    d["filename"],
                    d["filetype"],
                    d["extraction_type"],
                    d["content"],
                    json.dumps(d.get("metadata", {})) if isinstance(d.get("metadata"), dict) else str(d.get("metadata", "{}")),
                    d.get("created_at", now),
                    d["user_id"]
                )
            )
            saved_count += 1
    return saved_count


def db_get_slack_knowledge_documents(project_id: str) -> List[Dict[str, Any]]:
    with get_conn() as conn:
        rows = conn.execute(
            "SELECT doc_id, project_id, file_id, filename, filetype, extraction_type, content, metadata, created_at, user_id FROM slack_knowledge_documents WHERE project_id = ? ORDER BY created_at ASC",
            (project_id,)
        ).fetchall()
    results = []
    for r in rows:
        d = dict(r)
        try:
            d["metadata"] = json.loads(d["metadata"])
        except Exception:
            pass
        results.append(d)
    return results


def db_save_slack_semantic_chunks(chunks_list: List[Dict[str, Any]]) -> int:
    saved_count = 0
    now = datetime.now().isoformat()
    with get_conn() as conn:
        for c in chunks_list:
            conn.execute(
                """
                INSERT INTO slack_semantic_chunks (
                    chunk_id, doc_id, project_id, chunk_index, heading, text_content, start_char, end_char, token_count, overlap_size, filename, filetype, metadata, created_at, user_id
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                ON CONFLICT(chunk_id) DO UPDATE SET
                    heading=excluded.heading,
                    text_content=excluded.text_content,
                    start_char=excluded.start_char,
                    end_char=excluded.end_char,
                    token_count=excluded.token_count,
                    overlap_size=excluded.overlap_size,
                    metadata=excluded.metadata
                """,
                (
                    c["chunk_id"],
                    c["doc_id"],
                    c["project_id"],
                    c.get("chunk_index", 0),
                    c.get("heading", ""),
                    c["text_content"],
                    c.get("start_char", 0),
                    c.get("end_char", 0),
                    c.get("token_count", 0),
                    c.get("overlap_size", 0),
                    c.get("filename", ""),
                    c.get("filetype", ""),
                    json.dumps(c.get("metadata", {})) if isinstance(c.get("metadata"), dict) else str(c.get("metadata", "{}")),
                    c.get("created_at", now),
                    c["user_id"]
                )
            )
            saved_count += 1
    return saved_count


def db_get_slack_semantic_chunks(project_id: str, doc_id: Optional[str] = None) -> List[Dict[str, Any]]:
    with get_conn() as conn:
        if doc_id:
            rows = conn.execute(
                "SELECT chunk_id, doc_id, project_id, chunk_index, heading, text_content, start_char, end_char, token_count, overlap_size, filename, filetype, metadata, created_at, user_id FROM slack_semantic_chunks WHERE project_id = ? AND doc_id = ? ORDER BY chunk_index ASC",
                (project_id, doc_id)
            ).fetchall()
        else:
            rows = conn.execute(
                "SELECT chunk_id, doc_id, project_id, chunk_index, heading, text_content, start_char, end_char, token_count, overlap_size, filename, filetype, metadata, created_at, user_id FROM slack_semantic_chunks WHERE project_id = ? ORDER BY chunk_index ASC",
                (project_id,)
            ).fetchall()
    results = []
    for r in rows:
        d = dict(r)
        try:
            d["metadata"] = json.loads(d["metadata"])
        except Exception:
            pass
        results.append(d)
    return results


def db_get_pending_slack_semantic_chunks(project_id: str) -> List[Dict[str, Any]]:
    with get_conn() as conn:
        rows = conn.execute(
            """
            SELECT chunk_id, doc_id, project_id, chunk_index, heading, text_content, start_char, end_char, token_count, overlap_size, filename, filetype, embedding_status, metadata, created_at, user_id
            FROM slack_semantic_chunks
            WHERE project_id = ? AND (embedding_status = 'pending' OR embedding_status IS NULL OR embedding_status = '')
            ORDER BY chunk_index ASC
            """,
            (project_id,)
        ).fetchall()
    results = []
    for r in rows:
        d = dict(r)
        try:
            d["metadata"] = json.loads(d["metadata"])
        except Exception:
            pass
        results.append(d)
    return results


def db_update_slack_chunk_embedding_status(chunk_ids: List[str], status: str = "completed") -> int:
    if not chunk_ids:
        return 0
    with get_conn() as conn:
        placeholders = ",".join("?" for _ in chunk_ids)
        cursor = conn.execute(
            f"UPDATE slack_semantic_chunks SET embedding_status = ? WHERE chunk_id IN ({placeholders})",
            [status] + chunk_ids
        )
        return cursor.rowcount


# ── ANALYTICS helpers ──────────────────────────────────────────────────────────

def db_analytics_summary(user_id: Optional[str] = None) -> Dict:
    with get_conn() as conn:
        if user_id:
            rows = conn.execute(
                "SELECT confidence_score, response_time_ms, sources FROM query_logs WHERE user_id = ?",
                (user_id,)
            ).fetchall()
        else:
            rows = conn.execute(
                "SELECT confidence_score, response_time_ms, sources FROM query_logs"
            ).fetchall()

    total = len(rows)
    if total == 0:
        return {
            "total_queries": 0,
            "avg_confidence": 0.0,
            "avg_response_time": 0.0,
            "low_confidence_queries": 0,
            "top_docs": []
        }

    from collections import Counter
    doc_counter: Counter = Counter()
    total_conf = 0.0
    total_rt = 0.0
    low_conf = 0

    for r in rows:
        conf = r["confidence_score"] or 0.0
        rt = r["response_time_ms"] or 0
        total_conf += conf
        total_rt += rt
        if conf < 0.5:
            low_conf += 1
        sources = json.loads(r["sources"] or "[]")
        for s in sources:
            fname = s.get("file", "Unknown")
            if fname and fname != "Unknown":
                doc_counter[fname] += 1

    return {
        "total_queries": total,
        "avg_confidence": round(total_conf / total, 4),
        "avg_response_time": round(total_rt / total, 2),
        "low_confidence_queries": low_conf,
        "top_docs": [{"file": k, "count": v} for k, v in doc_counter.most_common(10)]
    }


def db_analytics_by_user() -> List[Dict]:
    with get_conn() as conn:
        users = conn.execute("SELECT id, username, email FROM users").fetchall()
        result = []
        for u in users:
            rows = conn.execute(
                "SELECT confidence_score, response_time_ms FROM query_logs WHERE user_id = ?",
                (u["id"],)
            ).fetchall()
            total = len(rows)
            avg_conf = round(sum(r["confidence_score"] or 0.0 for r in rows) / total, 4) if total else 0.0
            avg_rt = round(sum(r["response_time_ms"] or 0 for r in rows) / total, 2) if total else 0.0
            low = sum(1 for r in rows if (r["confidence_score"] or 0.0) < 0.5)
            result.append({
                "user_id": u["id"],
                "username": u["username"],
                "email": u["email"],
                "total_queries": total,
                "avg_confidence": avg_conf,
                "avg_response_time": avg_rt,
                "low_confidence_queries": low
            })
    return result


# ── DASHBOARD helper ───────────────────────────────────────────────────────────

def db_dashboard_stats(user_id: Optional[str] = None) -> Dict:
    with get_conn() as conn:
        if user_id:
            col_rows = conn.execute(
                "SELECT id FROM collections WHERE user_id = ?", (user_id,)
            ).fetchall()
            pipeline_count = conn.execute(
                "SELECT COUNT(*) as c FROM pipelines WHERE user_id = ? AND status = 'done'",
                (user_id,)
            ).fetchone()["c"]
        else:
            col_rows = conn.execute("SELECT id FROM collections").fetchall()
            pipeline_count = conn.execute(
                "SELECT COUNT(*) as c FROM pipelines WHERE status = 'done'"
            ).fetchone()["c"]

        total_files = 0
        total_chunks = 0
        for cr in col_rows:
            files = conn.execute(
                "SELECT chunks FROM collection_files WHERE collection_id = ?", (cr["id"],)
            ).fetchall()
            total_files += len(files)
            total_chunks += sum(f["chunks"] or 0 for f in files)

    return {
        "collections": len(col_rows),
        "files": total_files,
        "pipelines": pipeline_count,
        "chunks": total_chunks
    }
