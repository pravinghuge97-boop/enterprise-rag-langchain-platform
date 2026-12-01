from pathlib import Path
from langchain_community.document_loaders import PyMuPDFLoader, TextLoader, WebBaseLoader, Docx2txtLoader

import pandas as pd
from langchain_core.documents import Document
import textract
def process_pdf(file_path: str):
    loader = PyMuPDFLoader(str(file_path))
    docs = loader.load()
    for doc in docs:
        doc.metadata["source_filename"] = Path(file_path).name
    return docs

def process_txt(file_path: str):
    try:
        loader = TextLoader(str(file_path), encoding="utf-8")
        docs = loader.load()
    except Exception:
        try:
            loader = TextLoader(str(file_path), autodetect_encoding=True)
            docs = loader.load()
        except Exception:
            with open(file_path, "r", encoding="utf-8", errors="ignore") as f:
                content = f.read()
            docs = [Document(page_content=content, metadata={"source_filename": Path(file_path).name})]

    for doc in docs:
        doc.metadata["source_filename"] = Path(file_path).name
    return docs

def process_url(url: str):
    import requests
    from bs4 import BeautifulSoup

    headers = {
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36"
    }
    try:
        resp = requests.get(url, headers=headers, timeout=12)
        resp.raise_for_status()
        soup = BeautifulSoup(resp.text, "html.parser")

        # Remove script and style elements
        for script in soup(["script", "style", "noscript", "header", "footer", "nav"]):
            script.decompose()

        text = soup.get_text(separator="\n", strip=True)
        if not text:
            text = f"Web Content from {url}"

        title = soup.title.string.strip() if soup.title and soup.title.string else url
        doc = Document(page_content=text, metadata={"source_filename": url, "title": title})
        return [doc]
    except Exception as e:
        print(f"Direct request failed for {url}: {e}, falling back to WebBaseLoader")
        try:
            loader = WebBaseLoader(url)
            docs = loader.load()
            for doc in docs:
                doc.metadata["source_filename"] = url
            return docs
        except Exception as e2:
            print(f"WebBaseLoader also failed for {url}: {e2}")
            return [Document(page_content=f"URL Source: {url} (Error fetching content: {e2})", metadata={"source_filename": url})]


def process_excel(file_path: str):
    df = pd.read_excel(file_path)

    docs = []

    for index, row in df.iterrows():

        content = ""

        for column in df.columns:
            content += f"{column}: {row[column]}\n"

        docs.append(
            Document(
                page_content=content,
                metadata={
                    "source_filename": Path(file_path).name,
                    "row": index + 1,
                }
            )
        )

    return docs

def process_csv(file_path: str):
    df = pd.read_csv(file_path)
    docs = []

    df = df.fillna("")

    for index, row in df.iterrows():

        text = ""

        for column in df.columns:
            text += f"{column}: {row[column]}\n"

        docs.append(
            Document(
                page_content=text,
                metadata={
                    "source_filename": Path(file_path).name,
                    "row": index + 1,
                    "file_type": "csv",
                }
            )
        )

    return docs

def process_docx(file_path: str):
    loader = Docx2txtLoader(str(file_path))
    docs = loader.load()

    for doc in docs:
        doc.metadata["source_filename"] = Path(file_path).name

    return docs

def process_doc(file_path: str):
    text = textract.process(file_path).decode("utf-8")

    return [
        Document(
            page_content=text,
            metadata={
                "source_filename": Path(file_path).name,
            },
        )
    ]

def process_video(file_path: str):
    import os
    if not os.path.exists(file_path):
        return [Document(page_content=f"Video file: {Path(file_path).name}", metadata={"source_filename": Path(file_path).name})]

    base_name, _ = os.path.splitext(file_path)
    txt_path = f"{base_name}_transcript.txt"
    if not os.path.exists(txt_path):
        txt_path = f"{base_name}.txt"
    
    if os.path.exists(txt_path):
        return process_txt(txt_path)
    
    try:
        from utils.video_transcriber import transcribe_video_to_text
        res = transcribe_video_to_text(file_path)
        if os.path.exists(res["txt_file_path"]):
            return process_txt(res["txt_file_path"])
    except Exception as e:
        print(f"[LoaderService] Error transcribing video {file_path}: {e}")

    return [Document(page_content=f"Video file transcript for {Path(file_path).name}", metadata={"source_filename": Path(file_path).name})]