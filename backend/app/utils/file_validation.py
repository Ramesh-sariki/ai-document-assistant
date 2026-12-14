import os
import uuid
from pathlib import Path
from fastapi import UploadFile
from app.core.config import settings
from app.core.exceptions import FileTooLargeError, InvalidPDFError

PDF_MAGIC_HEADER = b"%PDF-"


def sanitize_original_filename(filename: str | None) -> str:
    """Strip any directory paths from the user-supplied filename."""
    if not filename:
        return "untitled.pdf"
    return Path(filename).name


def generate_safe_storage_filename() -> str:
    """Task 5: Generate a collision-free UUID filename for local disk storage."""
    return f"{uuid.uuid4().hex}.pdf"


async def validate_and_read_pdf(file: UploadFile) -> tuple[str, bytes]:
    """
    Task 4: Validate extension, MIME type, file size, and actual %PDF- file header.
    Returns (clean_original_filename, file_bytes).
    """
    clean_name = sanitize_original_filename(file.filename)

    if not clean_name.lower().endswith(".pdf"):
        raise InvalidPDFError("Invalid file extension. Only .pdf files are accepted.")

    if file.content_type and file.content_type not in (
        "application/pdf",
        "application/x-pdf",
        "application/octet-stream",
    ):
        raise InvalidPDFError(f"Unsupported content type: {file.content_type}")

    # Read file bytes in chunks so huge uploads are rejected before exhausting RAM
    chunks: list[bytes] = []
    total_size = 0
    max_bytes = settings.max_upload_size_bytes

    while True:
        chunk = await file.read(1024 * 1024)  # 1 MB at a time
        if not chunk:
            break
        total_size += len(chunk)
        if total_size > max_bytes:
            raise FileTooLargeError(settings.MAX_UPLOAD_SIZE_MB)
        chunks.append(chunk)

    file_bytes = b"".join(chunks)

    if total_size == 0:
        raise InvalidPDFError("Uploaded file is empty (0 bytes).")

    # Security check: verify actual PDF magic bytes, not just filename
    if not file_bytes.startswith(PDF_MAGIC_HEADER):
        raise InvalidPDFError(
            "File content is not a valid PDF (missing %PDF- signature)."
        )

    return clean_name, file_bytes


def save_pdf_locally(file_bytes: bytes, safe_filename: str) -> Path:
    """Task 6: Save validated PDF bytes inside the configured storage directory."""
    upload_dir = Path(settings.UPLOAD_DIR).resolve()
    upload_dir.mkdir(parents=True, exist_ok=True)

    destination = (upload_dir / safe_filename).resolve()

    # Security guard: ensure resolved path stays strictly inside upload_dir
    if upload_dir not in destination.parents:
        raise InvalidPDFError("Invalid storage path detected.")

    with open(destination, "wb") as f:
        f.write(file_bytes)

    return destination