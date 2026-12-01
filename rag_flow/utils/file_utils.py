"""
file_utils.py — File-system helpers for the RAG platform.

All data storage has been migrated to SQLite (utils/db.py).
This module now only handles the physical uploads directory.
"""

import os

UPLOADS_DIR = "uploads"


def init_dirs():
    """Create required filesystem directories."""
    os.makedirs("data", exist_ok=True)
    os.makedirs(UPLOADS_DIR, exist_ok=True)
