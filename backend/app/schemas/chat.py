from typing import List, Optional
from pydantic import BaseModel, Field, field_validator


class ChatAskRequest(BaseModel):
    """Incoming payload for POST /api/v1/chat/ask (Section 7.3)."""

    question: str = Field(..., description="User question about uploaded PDFs")
    document_id: Optional[int] = Field(
        default=None,
        description="Optional document ID to scope retrieval to a single PDF",
    )
    conversation_id: Optional[int] = Field(
        default=None,
        description="Optional conversation ID for multi-turn chat history",
    )

    @field_validator("question")
    @classmethod
    def validate_non_empty_question(cls, value: str) -> str:
        cleaned = value.strip()
        if not cleaned:
            raise ValueError("Question must not be empty or whitespace only.")
        return cleaned


class SourceReference(BaseModel):
    """Verified citation metadata returned with an AI answer (Section 7.3)."""

    document_id: int
    filename: str
    page_number: int
    excerpt: str


class ChatAskResponse(BaseModel):
    """Response payload for POST /api/v1/chat/ask (Section 7.3)."""

    answer: str
    conversation_id: Optional[int] = None
    sources: List[SourceReference] = Field(default_factory=list)