import logging
from pathlib import Path
from typing import List

from fastapi import APIRouter, Depends, File, HTTPException, UploadFile, status
from sqlalchemy.orm import Session

from app.core.exceptions import FileTooLargeError, InvalidPDFError, UnreadablePDFError
from app.database.connection import get_db
from app.database.models import Document
from app.schemas.document import (
    DocumentResponse,
    DocumentStatusResponse,
    DocumentUploadResponse,
)
from app.services.chunking_service import chunk_extracted_pages
from app.services.pdf_service import extract_pages_from_pdf
from app.services.vector_service import vector_service
from app.utils.file_validation import (
    generate_safe_storage_filename,
    save_pdf_locally,
    validate_and_read_pdf,
)

logger = logging.getLogger(__name__)

router = APIRouter()


@router.post(
    "/upload",
    response_model=DocumentUploadResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Upload, validate, extract text, chunk, and index a PDF document",
)
async def upload_document(
    file: UploadFile = File(..., description="PDF document to upload"),
    db: Session = Depends(get_db),
):
    # 1. Validate extension, MIME type, file size, and %PDF- signature
    clean_filename, file_bytes = await validate_and_read_pdf(file)

    # 2. Generate safe UUID filename and write to storage/uploads/
    safe_filename = generate_safe_storage_filename()
    saved_path = save_pdf_locally(file_bytes, safe_filename)

    # 3. Insert initial SQLite metadata record with status="uploaded"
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

    # 4. Transition to "processing", extract text, chunk, embed, and store in ChromaDB
    try:
        db_doc.status = "processing"
        db.commit()

        total_pages, extracted_pages = extract_pages_from_pdf(saved_path)
        chunks = chunk_extracted_pages(extracted_pages)

        # Generate local embeddings and store chunks + metadata in ChromaDB (P5-T07)
        vector_service.add_document_chunks(
            document_id=db_doc.id,
            filename=db_doc.filename,
            chunks=chunks,
        )

        # 5. Update SQLite metadata with final counts and status="completed"
        db_doc.page_count = total_pages
        db_doc.chunk_count = len(chunks)
        db_doc.status = "completed"
        db.commit()
        db.refresh(db_doc)

        return DocumentUploadResponse(
            id=db_doc.id,
            filename=db_doc.filename,
            file_size=db_doc.file_size,
            page_count=db_doc.page_count,
            chunk_count=db_doc.chunk_count,
            status=db_doc.status,
            error_message=db_doc.error_message,
            created_at=db_doc.created_at,
            message=(
                f"PDF uploaded, extracted, chunked, and indexed locally into "
                f"{len(chunks)} vector chunks across {total_pages} page(s)."
            ),
            sample_chunks=chunks[:3],
        )

    except UnreadablePDFError as exc:
        db_doc.status = "failed"
        db_doc.error_message = exc.detail
        db.commit()
        saved_path.unlink(missing_ok=True)
        raise exc

    except Exception as exc:
        logger.exception("Unexpected error processing document_id=%s", db_doc.id)
        try:
            vector_service.delete_document_chunks(db_doc.id)
        except Exception:
            logger.warning(
                "Cleanup of partial vectors failed for document_id=%s", db_doc.id
            )

        db_doc.status = "failed"
        db_doc.error_message = f"Unexpected error during PDF processing: {str(exc)}"
        db.commit()
        saved_path.unlink(missing_ok=True)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=db_doc.error_message,
        ) from exc


@router.get(
    "",
    response_model=List[DocumentResponse],
    summary="List all uploaded documents",
)
async def list_documents(db: Session = Depends(get_db)):
    return db.query(Document).order_by(Document.created_at.desc()).all()


@router.get(
    "/{document_id}",
    response_model=DocumentResponse,
    summary="Get details for a single uploaded document",
)
async def get_document(document_id: int, db: Session = Depends(get_db)):
    doc = db.query(Document).filter(Document.id == document_id).first()
    if not doc:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Document not found.",
        )
    return doc


@router.get(
    "/{document_id}/status",
    response_model=DocumentStatusResponse,
    summary="Check processing status of an uploaded document",
)
async def get_document_status(document_id: int, db: Session = Depends(get_db)):
    doc = db.query(Document).filter(Document.id == document_id).first()
    if not doc:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Document not found.",
        )
    return doc


@router.delete(
    "/{document_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    summary="Delete a document, its ChromaDB vectors, and its stored PDF file",
)
async def delete_document(document_id: int, db: Session = Depends(get_db)):
    doc = db.query(Document).filter(Document.id == document_id).first()
    if not doc:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Document not found.",
        )

    file_path = Path(doc.file_path)

    # Remove vectors from ChromaDB first so no stale embeddings remain
    vector_service.delete_document_chunks(document_id)

    db.delete(doc)
    db.commit()

    # Remove PDF file from storage/uploads/ if present
    file_path.unlink(missing_ok=True)
    return None