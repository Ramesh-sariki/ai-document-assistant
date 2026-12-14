from datetime import datetime, timezone
from pathlib import Path
from typing import Dict, List
from fastapi import APIRouter, File, HTTPException, UploadFile, status
from app.core.exceptions import UnreadablePDFError
from app.schemas.document import (
    DocumentResponse,
    DocumentStatusResponse,
    DocumentUploadResponse,
)
from app.services.chunking_service import chunk_extracted_pages
from app.services.pdf_service import extract_pages_from_pdf
from app.utils.file_validation import (
    generate_safe_storage_filename,
    save_pdf_locally,
    validate_and_read_pdf,
)

router = APIRouter()

# Temporary Phase 3 in-memory store (replaced by SQLite + SQLAlchemy in Phase 4)
_documents_store: Dict[int, dict] = {}
_next_doc_id = 1


@router.post(
    "/upload",
    response_model=DocumentUploadResponse,
    status_code=status.HTTP_201_CREATED,
)
async def upload_document(file: UploadFile = File(...)):
    """
    Tasks 3-11: Validate PDF, save locally, extract page text, chunk text, and track status.
    """
    global _next_doc_id

    # 1. Validate extension, size, and %PDF- magic bytes
    clean_filename, file_bytes = await validate_and_read_pdf(file)

    # 2. Generate safe UUID filename and write to storage/uploads/
    safe_filename = generate_safe_storage_filename()
    saved_path = save_pdf_locally(file_bytes, safe_filename)

    doc_id = _next_doc_id
    _next_doc_id += 1

    # Stage 1: status = "uploaded"
    doc_record = {
        "id": doc_id,
        "filename": clean_filename,
        "stored_filename": safe_filename,
        "file_path": str(saved_path),
        "file_size": len(file_bytes),
        "page_count": 0,
        "chunk_count": 0,
        "status": "uploaded",
        "error_message": None,
        "created_at": datetime.now(timezone.utc),
        "chunks": [],
    }
    _documents_store[doc_id] = doc_record

    try:
        # Stage 2: status = "processing"
        doc_record["status"] = "processing"

        total_pages, extracted_pages = extract_pages_from_pdf(saved_path)
        chunks = chunk_extracted_pages(extracted_pages)

        # Stage 3: status = "completed"
        doc_record["page_count"] = total_pages
        doc_record["chunk_count"] = len(chunks)
        doc_record["chunks"] = chunks
        doc_record["status"] = "completed"

    except UnreadablePDFError as exc:
        # Stage 3 (Error): status = "failed" and remove unusable file from disk
        doc_record["status"] = "failed"
        doc_record["error_message"] = exc.detail
        if saved_path.exists():
            saved_path.unlink(missing_ok=True)
        raise exc

    except Exception as exc:
        doc_record["status"] = "failed"
        doc_record["error_message"] = "Unexpected error while processing PDF."
        if saved_path.exists():
            saved_path.unlink(missing_ok=True)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to process uploaded PDF.",
        ) from exc

    return DocumentUploadResponse(
        **doc_record,
        message=f"Successfully processed '{clean_filename}' ({total_pages} pages into {len(chunks)} chunks).",
        sample_chunks=chunks[:3],
    )


@router.get("", response_model=List[DocumentResponse])
async def list_documents():
    """Return all uploaded documents (newest first)."""
    docs = sorted(
        _documents_store.values(),
        key=lambda d: d["created_at"],
        reverse=True,
    )
    return [DocumentResponse(**doc) for doc in docs]


@router.get("/{document_id}", response_model=DocumentResponse)
async def get_document(document_id: int):
    """Return metadata for a single document."""
    doc = _documents_store.get(document_id)
    if not doc:
        raise HTTPException(status_code=404, detail="Document not found.")
    return DocumentResponse(**doc)


@router.get("/{document_id}/status", response_model=DocumentStatusResponse)
async def get_document_status(document_id: int):
    """Task 11: Return processing status for a specific document."""
    doc = _documents_store.get(document_id)
    if not doc:
        raise HTTPException(status_code=404, detail="Document not found.")
    return DocumentStatusResponse(**doc)


@router.delete("/{document_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_document(document_id: int):
    """Delete a document record and its local PDF file."""
    doc = _documents_store.pop(document_id, None)
    if not doc:
        raise HTTPException(status_code=404, detail="Document not found.")

    file_path = Path(doc["file_path"])
    if file_path.exists():
        file_path.unlink(missing_ok=True)