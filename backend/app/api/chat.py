from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.database.connection import get_db
from app.database.models import Document
from app.schemas.chat import ChatAskRequest, ChatAskResponse
from app.services.llm_service import LLMServiceError
from app.services.rag_service import rag_service

router = APIRouter()


@router.post(
    "/ask",
    response_model=ChatAskResponse,
    status_code=status.HTTP_200_OK,
)
async def ask_question(
    payload: ChatAskRequest,
    db: Session = Depends(get_db),
) -> ChatAskResponse:
    """
    Accept a user question and delegate retrieval + answer generation
    to the RAGService singleton (Phase 6 - P6-T02 / P6-T05 / P6-T08).

    If document_id is provided, verifies the document exists in SQLite
    and returns HTTP 404 Not Found if missing.
    """
    if payload.document_id is not None:
        doc = (
            db.query(Document)
            .filter(Document.id == payload.document_id)
            .first()
        )
        if not doc:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"Document with id {payload.document_id} not found.",
            )

    try:
        result = await rag_service.answer_question(
            question=payload.question,
            document_id=payload.document_id,
        )
    except ValueError as exc:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(exc),
        ) from exc
    except LLMServiceError as exc:
        raise exc.to_http_exception() from exc

    return ChatAskResponse(
        answer=result["answer"],
        conversation_id=payload.conversation_id,
        sources=result.get("sources", []),
    )