from pathlib import Path
from typing import List
from fastapi import APIRouter, Depends, File, HTTPException, UploadFile, status
from sqlalchemy.orm import Session
from app.core.exceptions import UnreadablePDFError
from app.database.connection import get_db
from app.database.models import Document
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


@router.post(
    "/upload",
    response_model=DocumentUploadResponse,
    status_code=status.HTTP_201_CREATED,
)
async def upload_document(
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
):
    """
    Validate PDF, save locally, extract & chunk text, and persist metadata in SQLite.
    """
    clean_filename, file_bytes = await validate_and_read_pdf(file)
    safe_filename = generate_safe_storage_filename()
    saved_path = save_pdf_locally(file_bytes, safe_filename)

    # Stage 1: Insert initial DB record with status = "uploaded"
    db_doc = Document(
        filename=clean_filename,
        stored_filename=safe_filename,
        file_path=str(saved_path),
        file_size=len(file_bytes),
        page_count=0,
        chunk_count=0,
        status="uploaded",
        error_message=None,
    )
    db.add(db_doc)
    db.commit()
    db.refresh(db_doc)

    try:
        # Stage 2: Update status to "processing" during extraction & chunking
        db_doc.status = "processing"
        db.commit()

        total_pages, extracted_pages = extract_pages_from_pdf(saved_path)
        chunks = chunk_extracted_pages(extracted_pages)

        # Stage 3: Save extracted counts and mark "completed"
        db_doc.page_count = total_pages
        db_doc.chunk_count = len(chunks)
        db_doc.status = "completed"
        db.commit()
        db.refresh(db_doc)

    except UnreadablePDFError as exc:
        db_doc.status = "failed"
        db_doc.error_message = exc.detail
        db.commit()
        if saved_path.exists():
            saved_path.unlink(missing_ok=True)
        raise exc

    except Exception as exc:
        db_doc.status = "failed"
        db_doc.error_message = "Unexpected error while processing PDF."
        db.commit()
        if saved_path.exists():
            saved_path.unlink(missing_ok=True)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to process uploaded PDF.",
        ) from exc

    return DocumentUploadResponse(
        id=db_doc.id,
        filename=db_doc.filename,
        file_size=db_doc.file_size,
        page_count=db_doc.page_count,
        chunk_count=db_doc.chunk_count,
        status=db_doc.status,
        error_message=db_doc.error_message,
        created_at=db_doc.created_at,
        message=f"Successfully processed '{clean_filename}' ({total_pages} pages into {len(chunks)} chunks).",
        sample_chunks=chunks[:3],
    )


@router.get("", response_model=List[DocumentResponse])
async def list_documents(db: Session = Depends(get_db)):
    """Return all uploaded documents from SQLite ordered newest first."""
    return db.query(Document).order_by(Document.created_at.desc()).all()


@router.get("/{document_id}", response_model=DocumentResponse)
async def get_document(document_id: int, db: Session = Depends(get_db)):
    """Return metadata for a single document from SQLite."""
    doc = db.query(Document).filter(Document.id == document_id).first()
    if not doc:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Document not found.",
        )
    return doc


@router.get("/{document_id}/status", response_model=DocumentStatusResponse)
async def get_document_status(document_id: int, db: Session = Depends(get_db)):
    """Return processing status for a specific document from SQLite."""
    doc = db.query(Document).filter(Document.id == document_id).first()
    if not doc:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Document not found.",
        )
    return doc


@router.delete("/{document_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_document(document_id: int, db: Session = Depends(get_db)):
    """P4-T10: Delete document record from SQLite and remove its local PDF file."""
    doc = db.query(Document).filter(Document.id == document_id).first()
    if not doc:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Document not found.",
        )

    file_path = Path(doc.file_path)
    db.delete(doc)
    db.commit()

    if file_path.exists():
        file_path.unlink(missing_ok=True)