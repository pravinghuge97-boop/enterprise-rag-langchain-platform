import os
from typing import Tuple

# Try optional imports
try:
    import docx2txt
except Exception:
    docx2txt = None

try:
    import pypdf
except Exception:
    pypdf = None

try:
    from PIL import Image
except Exception:
    Image = None

try:
    import pytesseract
except Exception:
    pytesseract = None

try:
    import speech_recognition as sr
except Exception:
    sr = None


def extract_text_from_pdf(path: str) -> str:
    if not os.path.exists(path):
        return ""
    if pypdf:
        try:
            reader = pypdf.PdfReader(path)
            texts = []
            for page in reader.pages:
                try:
                    texts.append(page.extract_text() or "")
                except Exception:
                    pass
            return "\n".join(texts)
        except Exception:
            pass
    # Fallback: indicate extraction not available
    return f"[PDF extraction not available for {os.path.basename(path)}]"


def extract_text_from_docx(path: str) -> str:
    if not os.path.exists(path):
        return ""
    if docx2txt:
        try:
            txt = docx2txt.process(path)
            return txt or ""
        except Exception:
            pass
    return f"[DOCX extraction not available for {os.path.basename(path)}]"


def extract_text_from_txt(path: str) -> str:
    if not os.path.exists(path):
        return ""
    try:
        with open(path, "r", encoding="utf-8", errors="ignore") as f:
            return f.read()
    except Exception:
        return f"[Plain text read failed for {os.path.basename(path)}]"


def ocr_image(path: str) -> str:
    if not os.path.exists(path):
        return ""
    if Image and pytesseract:
        try:
            img = Image.open(path)
            text = pytesseract.image_to_string(img)
            return text or ""
        except Exception:
            pass
    return f"[OCR not available for {os.path.basename(path)}]"


def transcribe_audio(path: str) -> str:
    if not os.path.exists(path):
        return ""
    if sr:
        try:
            recognizer = sr.Recognizer()
            audio_file = sr.AudioFile(path)
            with audio_file as source:
                audio_data = recognizer.record(source)
            # Use Sphinx (offline) if available, else Google (online)
            try:
                text = recognizer.recognize_sphinx(audio_data)
            except Exception:
                try:
                    text = recognizer.recognize_google(audio_data)
                except Exception:
                    text = ""
            return text or ""
        except Exception:
            pass
    return f"[Audio transcription not available for {os.path.basename(path)}]"


def extract_generic(path: str, filetype: str) -> Tuple[str, str]:
    """Return tuple (extraction_type, text)"""
    ft = filetype.lower()
    if ft == "pdf":
        return "text", extract_text_from_pdf(path)
    if ft in ("docx", "doc"):
        return "text", extract_text_from_docx(path)
    if ft in ("txt",):
        return "text", extract_text_from_txt(path)
    if ft in ("png", "jpeg", "jpg"):
        return "ocr", ocr_image(path)
    if ft in ("mp3", "wav", "m4a"):
        return "transcript", transcribe_audio(path)
    if ft == "mp4":
        # For videos, fallback to transcript if audio can be extracted by speech_recognition
        return "transcript", transcribe_audio(path)
    # default fallback
    return "text", f"[No extractor available for .{ft} files]"
