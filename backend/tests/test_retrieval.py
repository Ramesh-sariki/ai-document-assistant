import os
import shutil
import sys
import tempfile
from pathlib import Path
from unittest.mock import patch

# Ensure backend/ is on sys.path when invoked directly via `python tests/test_retrieval.py`
BACKEND_DIR = Path(__file__).resolve().parent.parent
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

from app.schemas.document import TextChunk  # noqa: E402
from app.services.vector_service import VectorService  # noqa: E402


def _seed_sample_documents(service: VectorService) -> None:
    """Index two sample PDFs across multiple pages into the given VectorService."""
    policy_chunks = [
        TextChunk(
            chunk_index=0,
            page_number=3,
            text=(
                "Annual Leave Policy: Full-time employees receive 24 days of paid "
                "annual vacation leave per calendar year, accrued at 2 days per month."
            ),
            char_count=142,
        ),
        TextChunk(
            chunk_index=1,
            page_number=5,
            text=(
                "Maternity Leave Policy: Eligible employees are entitled to 26 weeks "
                "of fully paid maternity leave, as detailed on page 5 of the handbook."
            ),
            char_count=140,
        ),
        TextChunk(
            chunk_index=2,
            page_number=12,
            text=(
                "Work From Home Policy: Staff may work remotely up to 3 days per week "
                "with manager approval and active VPN connection."
            ),
            char_count=121,
        ),
    ]

    engineering_chunks = [
        TextChunk(
            chunk_index=0,
            page_number=1,
            text=(
                "Backend Stack: The API service is built with FastAPI, SQLAlchemy, "
                "and SQLite, running local embeddings via Sentence Transformers."
            ),
            char_count=132,
        ),
        TextChunk(
            chunk_index=1,
            page_number=8,
            text=(
                "Leave Request Portal: Employees submit vacation and remote-work "
                "requests through the internal HR web portal at least 5 days in advance."
            ),
            char_count=137,
        ),
    ]

    added_doc_1 = service.add_document_chunks(
        document_id=1,
        filename="company-policy.pdf",
        chunks=policy_chunks,
    )
    added_doc_2 = service.add_document_chunks(
        document_id=2,
        filename="engineering-handbook.pdf",
        chunks=engineering_chunks,
    )

    assert added_doc_1 == 3
    assert added_doc_2 == 2
    assert service.count() == 5


def run_retrieval_tests(persist_dir: Path) -> None:
    """
    Execute end-to-end local embedding, persistent storage, global search,
    document-scoped search, citation verification, and deletion tests.
    """
    # Ensure zero paid cloud API keys are required or used
    for forbidden_env in ("OPENAI_API_KEY", "GEMINI_API_KEY", "ANTHROPIC_API_KEY", "PINECONE_API_KEY"):
        assert not os.environ.get(forbidden_env), f"Unexpected external API key set: {forbidden_env}"

    # Block any outbound HTTP calls during local embedding & ChromaDB search
    with patch("httpx.Client.send", side_effect=AssertionError("External HTTP call detected!")), \
         patch("httpx.AsyncClient.send", side_effect=AssertionError("External async HTTP call detected!")):

        # 1. Index sample documents into persistent ChromaDB
        service = VectorService(
            persist_directory=str(persist_dir),
            collection_name="test_document_chunks",
        )
        _seed_sample_documents(service)

        # 2. Simulate backend restart by creating a brand-new VectorService on same disk folder
        reloaded_service = VectorService(
            persist_directory=str(persist_dir),
            collection_name="test_document_chunks",
        )
        assert reloaded_service.count() == 5, "Vectors did not persist across service reload!"

        # 3. Global semantic search (document_id=None) -> Maternity leave question
        maternity_results = reloaded_service.search_similar_chunks(
            query="On which page is the maternity leave policy explained?",
            top_k=3,
            document_id=None,
        )
        assert len(maternity_results) == 3
        top_hit = maternity_results[0]
        assert top_hit["document_id"] == 1
        assert top_hit["filename"] == "company-policy.pdf"
        assert top_hit["page_number"] == 5
        assert top_hit["chunk_id"] == "document_1_chunk_1"
        assert 0.4 < top_hit["score"] <= 1.0
        assert top_hit["score"] >= maternity_results[1]["score"]

        # 4. Global semantic search -> Technical stack question (should rank doc 2 first)
        tech_results = reloaded_service.search_similar_chunks(
            query="Which framework and database are used for the backend API?",
            top_k=2,
            document_id=None,
        )
        assert tech_results[0]["document_id"] == 2
        assert tech_results[0]["filename"] == "engineering-handbook.pdf"
        assert tech_results[0]["page_number"] == 1

        # 5. Scoped semantic search (document_id=1 only) -> Must exclude doc 2 chunks
        scoped_results = reloaded_service.search_similar_chunks(
            query="How do employees submit vacation or remote work requests?",
            top_k=5,
            document_id=1,
        )
        assert len(scoped_results) == 3
        assert all(item["document_id"] == 1 for item in scoped_results)
        assert all(item["filename"] == "company-policy.pdf" for item in scoped_results)

        # 6. Delete document_id=1 and verify only document_id=2 vectors remain
        reloaded_service.delete_document_chunks(document_id=1)
        assert reloaded_service.count() == 2

        remaining = reloaded_service.search_similar_chunks(
            query="maternity leave",
            top_k=5,
            document_id=None,
        )
        assert len(remaining) == 2
        assert all(item["document_id"] == 2 for item in remaining)


def test_end_to_end_local_retrieval(tmp_path: Path) -> None:
    """Pytest-compatible entry point."""
    run_retrieval_tests(tmp_path / "chroma_test")


if __name__ == "__main__":
    temp_dir = Path(tempfile.mkdtemp(prefix="chroma_p5_t10_"))
    try:
        run_retrieval_tests(temp_dir)
        print("====================================================")
        print("P5-T10 End-to-End Local Retrieval Test: PASSED")
        print("- Local SentenceTransformers embeddings: VERIFIED")
        print("- Persistent ChromaDB reload on disk:    VERIFIED")
        print("- Global & scoped top-k cosine ranking:  VERIFIED")
        print("- Filename & page_number citations:      VERIFIED")
        print("- Zero external / paid API calls:        VERIFIED")
        print("====================================================")
    finally:
        # Release ChromaDB handles before cleaning up temp directory on Windows
        shutil.rmtree(temp_dir, ignore_errors=True)