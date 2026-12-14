from typing import List
from app.core.config import settings
from app.schemas.document import TextChunk
from app.services.pdf_service import ExtractedPage


def chunk_extracted_pages(
    pages: List[ExtractedPage],
    chunk_size: int = settings.CHUNK_SIZE,
    chunk_overlap: int = settings.CHUNK_OVERLAP,
) -> List[TextChunk]:
    """
    Task 9: Divide page-level text into overlapping chunks while preserving page numbers.
    Tries to break cleanly at spaces/newlines instead of cutting words in half.
    """
    if chunk_overlap >= chunk_size:
        raise ValueError("chunk_overlap must be smaller than chunk_size")

    chunks: List[TextChunk] = []
    chunk_index = 0

    for page in pages:
        text = page.text
        text_length = len(text)
        start = 0

        while start < text_length:
            end = min(start + chunk_size, text_length)

            # Snap backward to nearest whitespace so we don't slice mid-word
            if end < text_length:
                last_space = text.rfind(" ", start + int(chunk_size * 0.6), end)
                if last_space != -1:
                    end = last_space

            chunk_text = text[start:end].strip()

            if chunk_text:
                chunks.append(
                    TextChunk(
                        chunk_index=chunk_index,
                        page_number=page.page_number,
                        text=chunk_text,
                        char_count=len(chunk_text),
                    )
                )
                chunk_index += 1

            if end >= text_length:
                break

            # Move forward with overlap
            start = max(end - chunk_overlap, start + 1)

    return chunks