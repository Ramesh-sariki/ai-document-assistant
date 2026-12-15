from datetime import datetime
from typing import List, Literal, Optional
from pydantic import BaseModel, ConfigDict, Field

# Allowed document lifecycle statuses (Section 5.1)
DocumentStatus = Literal["uploaded", "processing", "completed", "failed"]


class TextChunk(BaseModel):
    chunk_index: int
    page_number: int
    text: str
    char_count: int


class DocumentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    filename: str
    file_size: int
    page_count: int
    chunk_count: int
    status: DocumentStatus
    error_message: Optional[str] = None
    created_at: datetime


class DocumentUploadResponse(DocumentResponse):
    message: str
    sample_chunks: List[TextChunk] = Field(
        default_factory=list,
        description="Preview of the first few extracted chunks for verification",
    )


class DocumentStatusResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    filename: str
    status: DocumentStatus
    page_count: int
    chunk_count: int
    error_message: Optional[str] = None