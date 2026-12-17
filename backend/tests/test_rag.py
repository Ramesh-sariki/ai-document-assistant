import asyncio
import shutil
import sys
import tempfile
from pathlib import Path
from unittest.mock import AsyncMock, patch

# Ensure backend/ is on sys.path when invoked directly via `python tests\test_rag.py`
BACKEND_DIR = Path(__file__).resolve().parent.parent
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

from app.schemas.document import TextChunk  # noqa: E402
from app.services.rag_service import RAGService  # noqa: E402
from app.services.vector_service import VectorService  # noqa: E402


def _seed_sample_documents(service: VectorService) -> None:
    """Index two sample PDFs into an isolated persistent ChromaDB store."""
    policy_chunks = [
        TextChunk(
            chunk_index=0,
            page_number=5,
            text=(
                "Annual Leave Policy: Full-time employees receive 24 days of paid "
                "annual vacation leave per calendar year."
            ),
            char_count=103,
        ),
        TextChunk(
            chunk_index=1,
            page_number=12,
            text=(
                "Work From Home Policy: Staff may work remotely up to 3 days per week "
                "with manager approval."
            ),
            char_count=94,
        ),
    ]
    eng_chunks = [
        TextChunk(
            chunk_index=0,
            page_number=1,
            text=(
                "Backend Architecture: The API is built with FastAPI, SQLAlchemy, "
                "SQLite, and ChromaDB with local Sentence Transformers embeddings."
            ),
            char_count=129,
        ),
    ]
    service.add_document_chunks(1, "company-policy.pdf", policy_chunks)
    service.add_document_chunks(2, "engineering-handbook.pdf", eng_chunks)


async def run_rag_tests(persist_dir: Path) -> None:
    """
    Test all 3 P6-T10 scenarios against an isolated VectorService:
      1. Known PDF question returns grounded answer with page citations.
      2. document_id-scoped question restricts retrieval strictly to that doc.
      3. Out-of-scope question returns fallback with sources=[] and skips Ollama.
    """
    test_vector_service = VectorService(
        persist_directory=str(persist_dir),
        collection_name="test_rag_chunks",
    )
    _seed_sample_documents(test_vector_service)

    service = RAGService(top_k=5, min_score=0.25)

    with patch("app.services.rag_service.vector_service", test_vector_service), \
         patch(
             "app.services.rag_service.llm_service.generate_answer",
             new_callable=AsyncMock,
         ) as mock_llm:

        # 1. Known PDF question with page citations
        mock_llm.return_value = "Full-time employees receive 24 days of paid annual leave (company-policy.pdf, Page 5)."
        res_known = await service.answer_question("How many annual leave days do employees get?")
        assert mock_llm.call_count == 1, "Ollama should be called for relevant matches."
        assert "24 days" in res_known["answer"]
        assert len(res_known["sources"]) >= 1
        top_source = res_known["sources"][0]
        assert top_source.document_id == 1
        assert top_source.filename == "company-policy.pdf"
        assert top_source.page_number == 5

        # 2. document_id-scoped question (must only cite document_id=2)
        mock_llm.reset_mock()
        mock_llm.return_value = "The backend uses FastAPI, SQLAlchemy, SQLite, and ChromaDB."
        res_scoped = await service.answer_question(
            "What technologies are in the backend?",
            document_id=2,
        )
        assert mock_llm.call_count == 1
        assert len(res_scoped["sources"]) == 1
        assert res_scoped["sources"][0].document_id == 2
        assert res_scoped["sources"][0].filename == "engineering-handbook.pdf"
        assert res_scoped["sources"][0].page_number == 1

        # 3. Out-of-scope question (below min_score -> fallback, Ollama skipped)
        mock_llm.reset_mock()
        res_fallback = await service.answer_question(
            "What is the live weather forecast in Tokyo right now?"
        )
        assert res_fallback["answer"] == RAGService.NO_RELEVANT_INFO_MESSAGE
        assert res_fallback["sources"] == []
        assert mock_llm.call_count == 0, "Ollama must be skipped when no chunks pass min_score!"


def test_rag_pipeline_end_to_end(tmp_path: Path) -> None:
    """Pytest-compatible entry point."""
    asyncio.run(run_rag_tests(tmp_path / "chroma_rag_test"))


if __name__ == "__main__":
    temp_dir = Path(tempfile.mkdtemp(prefix="chroma_p6_t10_"))
    try:
        asyncio.run(run_rag_tests(temp_dir))
        print("====================================================")
        print("P6-T10 End-to-End RAG Pipeline Test: PASSED")
        print("- Known question + page citations:       VERIFIED")
        print("- Single-document (document_id) scoping: VERIFIED")
        print("- Out-of-scope fallback (Ollama skipped):VERIFIED")
        print("====================================================")
    finally:
        shutil.rmtree(temp_dir, ignore_errors=True)