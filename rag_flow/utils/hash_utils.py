import hashlib
import re


def normalize_text_for_hash(text: str) -> str:
    """Normalize text by collapsing whitespace, removing control chars, and lowercasing."""
    if text is None:
        return ""
    # Remove non-printable/control chars
    text = re.sub(r"[\x00-\x1f\x7f]+", " ", text)
    # Normalize whitespace
    text = re.sub(r"\s+", " ", text).strip()
    return text.lower()


def sha256_hash(text: str) -> str:
    n = normalize_text_for_hash(text)
    return hashlib.sha256(n.encode("utf-8")).hexdigest()
