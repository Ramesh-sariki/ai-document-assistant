from dataclasses import dataclass
from pathlib import Path
from typing import List
from pypdf import PdfReader
from pypdf.errors import PdfReadError
from app.core.exceptions import UnreadablePDFError


@dataclass
class ExtractedPage:
    page_number: int
    text: str


def extract_pages_from_pdf(file_path: Path) -> tuple[int, List[ExtractedPage]]:
    """
    Tasks 7, 8 & 10:
    Extract text page-by-page using pypdf while preserving 1-based page numbers.
    Raises UnreadablePDFError if the PDF is corrupted, encrypted, or has no extractable text.
    """
    try:
        reader = PdfReader(str(file_path))
    except PdfReadError as exc:
        raise UnreadablePDFError(f"Corrupted or malformed PDF file: {exc}") from exc
    except Exception as exc:
        raise UnreadablePDFError(f"Unable to open PDF file: {exc}") from exc

    if reader.is_encrypted:
        raise UnreadablePDFError(
            "Encrypted/password-protected PDFs are not supported. Please remove the password and re-upload."
        )

    total_pages = len(reader.pages)
    if total_pages == 0:
        raise UnreadablePDFError("The PDF contains zero pages.")

    extracted_pages: List[ExtractedPage] = []

    for index, page in enumerate(reader.pages):
        page_number = index + 1  # Human-readable 1-based page number
        raw_text = page.extract_text() or ""
        # Normalize excessive blank lines while preserving paragraph structure
        cleaned_text = "\n".join(
            line.strip() for line in raw_text.splitlines() if line.strip()
        )

        if cleaned_text:
            extracted_pages.append(
                ExtractedPage(page_number=page_number, text=cleaned_text)
            )

    # Task 10: Catch scanned image-only PDFs or blank PDFs
    if not extracted_pages:
        raise UnreadablePDFError(
            "No readable text could be extracted from this PDF. It may be empty or a scanned image PDF (OCR is not enabled)."
        )

    return total_pages, extracted_pages