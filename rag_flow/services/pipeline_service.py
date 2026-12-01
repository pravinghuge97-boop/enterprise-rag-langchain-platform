import os
import json
import hashlib
from datetime import datetime
import asyncio

from services.job_manager import JobManager
from services.loader_service import process_pdf, process_txt, process_url,process_excel,process_csv,process_docx,process_doc,process_video
from services.splitter_service import split_documents
from services.embedding_service import EmbeddingService
from services.vector_service import get_vector_store
from utils.db import (
    db_get_collection,
    db_update_pipeline,
    db_update_file,
)

def run_pipeline_task(job_id: str, pipeline_data: dict):
    
    def emit_step(step, status, log):
        JobManager.publish_progress(job_id, "step", {"step": step, "status": status, "log": log})
        
    def emit_log(log):
        JobManager.publish_progress(job_id, "log", log)

    try:
        # Step 0: Set to processing
        db_update_pipeline(job_id, {"status": "processing"})
        
        # Step 1: Load
        emit_step(1, "running", "Starting pipeline...")
        col = db_get_collection(pipeline_data["collectionId"])
        if not col:
            JobManager.publish_progress(job_id, "error", "Collection not found")
            return
        
        # Determine which files to process
        incremental = pipeline_data.get("incremental", True)
        all_files = col.get("files", [])
        
        if incremental:
            # Only process files that need updating (pending, synced, error status)
            files_to_process = [f for f in all_files if f.get("status", "pending") in ["pending", "synced", "error"] or "status" not in f]
            skipped_files = [f for f in all_files if f.get("status") == "done"]
            if skipped_files:
                emit_log(f"Incremental mode: skipping {len(skipped_files)} unchanged files, processing {len(files_to_process)} new/updated files")
        else:
            files_to_process = all_files
            emit_log(f"Full rebuild mode: processing all {len(all_files)} files")
        
        # Update files to syncing
        for f in files_to_process:
            db_update_file(f["id"], {"status": "syncing"})
        
        emit_log(f"Loading {len(files_to_process)} files...")
        documents = []
        file_doc_mapping = {}  # Track which docs belong to which file
        
        for f in files_to_process:
            try:
                ftype = f.get("type")
                fpath = f.get("path")
                if not fpath:
                    emit_log(f"Skipping empty path: {f.get('name')}")
                    continue
                if ftype != "url" and not os.path.exists(fpath):
                    emit_log(f"Skipping missing physical file: {f.get('name')}")
                    continue

                file_docs = []
                if ftype == "pdf":
                    file_docs = process_pdf(fpath)
                elif ftype == "txt":
                    file_docs = process_txt(fpath)
                elif ftype == "url":
                    file_docs = process_url(fpath)
                elif ftype == "excel":
                    file_docs = process_excel(fpath)
                elif ftype == "csv":
                    file_docs = process_csv(fpath)
                elif ftype == "doc":
                    file_docs = process_doc(fpath)
                elif ftype == "docx":
                    file_docs = process_docx(fpath)
                elif ftype == "video":
                    file_docs = process_video(fpath)
                
                # Tag each document with its source file ID for incremental tracking
                for doc in file_docs:
                    if hasattr(doc, 'metadata'):
                        doc.metadata['source_file_id'] = f['id']
                        doc.metadata['source_file_name'] = f.get('name', '')
                
                documents.extend(file_docs)
                file_doc_mapping[f['id']] = len(file_docs)
            except Exception as fe:
                emit_log(f"Warning: Could not process file '{f.get('name')}': {fe}")
                
        emit_step(1, "done", f"Loaded {len(documents)} document pages/sections")


        # Step 2: Chunk
        emit_step(2, "running", "Splitting documents...")
        chunks = split_documents(documents, pipeline_data["chunkSize"], pipeline_data["chunkOverlap"]) if documents else []
        emit_step(2, "done", f"Created {len(chunks)} chunks")

        if not chunks:
            emit_step(3, "done", "No document chunks to embed")
            emit_step(4, "done", "Vector store updated (0 chunks)")
            emit_step(5, "done", "Similarity search ready")
            emit_step(6, "done", "LLM pipeline ready")
            
            # Update processed files status to done
            col = db_get_collection(pipeline_data["collectionId"])
            if col:
                for f in files_to_process:
                    db_update_file(f["id"], {"status": "done"})

            db_update_pipeline(job_id, {"status": "done"})
            JobManager.publish_progress(job_id, "complete", {"pipelineId": job_id, "chunks": 0})
            return

        # Step 3: Embed
        emit_step(3, "running", "Generating embeddings...")
        texts = [c.page_content if hasattr(c, 'page_content') else str(c) for c in chunks]
        
        # Initialize Embedding Service here so it is per worker process
        embedding_service = EmbeddingService(model_name=pipeline_data["embeddingModel"])
        embeddings = embedding_service.generate_embeddings(texts)
        emit_step(3, "done", f"Generated embeddings shape {embeddings.shape}")

        # Step 4: Store
        emit_step(4, "running", f"Storing in {pipeline_data['vectorDb']}...")
        vs = get_vector_store(pipeline_data["collectionId"])
        
        if incremental and files_to_process and len(files_to_process) < len(all_files):
            # Incremental: only clear vectors from changed files, keep existing ones
            emit_log(f"Incremental update: adding {len(chunks)} new chunks while preserving existing vectors")
            vs.add_documents(chunks, embeddings)
        else:
            # Full rebuild: clear everything and re-add
            vs.clear_collection()
            vs.add_documents(chunks, embeddings)
        emit_step(4, "done", "Stored embeddings in Vector DB")


        # Step 5 & 6 (Prep)
        emit_step(5, "done", "Similarity search ready")
        emit_step(6, "done", "LLM pipeline ready")
        
        # Update processed files status to done
        col = db_get_collection(pipeline_data["collectionId"])
        if col:
            for f in files_to_process:
                db_update_file(f["id"], {"status": "done"})

        # Save pipeline record
        db_update_pipeline(job_id, {"status": "done"})

        JobManager.publish_progress(job_id, "complete", {"pipelineId": job_id, "chunks": len(chunks)})

    except Exception as e:
        import traceback
        error_msg = traceback.format_exc()
        
        # Update files status to error
        try:
            for f in files_to_process:
                db_update_file(f["id"], {"status": "error"})
        except Exception as se:
            print(f"Error updating file status on failure: {se}")

        db_update_pipeline(job_id, {"status": "error", "error": error_msg})
        JobManager.publish_progress(job_id, "error", str(e))
