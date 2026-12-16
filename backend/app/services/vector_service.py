import logging
from pathlib import Path
from threading import Lock
from typing import Any, Dict, List, Optional

import chromadb
from chromadb.api import ClientAPI
from chromadb.api.models.Collection import Collection

from app.core.config import settings
from app.schemas.document import TextChunk
from app.services.embedding_service import embed_text, embed_texts

logger = logging.getLogger(__name__)


class VectorService:
    """
    Manages the persistent local ChromaDB client and the document_chunks collection.
    """

    def __init__(
        self,
        persist_directory: str = settings.CHROMA_DIR,
        collection_name: str = settings.CHROMA_COLLECTION_NAME,
    ) -> None:
        self.persist_directory = Path(persist_directory).resolve()
        self.collection_name = collection_name
        self._client: Optional[ClientAPI] = None
        self._collection: Optional[Collection] = None
        self._lock = Lock()

    def get_client(self) -> ClientAPI:
        """Lazily initialize and return the persistent ChromaDB client."""
        if self._client is None:
            with self._lock:
                if self._client is None:
                    self.persist_directory.mkdir(parents=True, exist_ok=True)
                    logger.info(
                        "Initializing persistent ChromaDB at: %s",
                        self.persist_directory,
                    )
                    self._client = chromadb.PersistentClient(
                        path=str(self.persist_directory)
                    )
        return self._client

    def get_collection(self) -> Collection:
        """
        Get or create the persistent ChromaDB collection configured with cosine space.
        """
        if self._collection is None:
            client = self.get_client()
            with self._lock:
                if self._collection is None:
                    self._collection = client.get_or_create_collection(
                        name=self.collection_name,
                        metadata={"hnsw:space": "cosine"},
                    )
                    logger.info(
                        "ChromaDB collection '%s' ready (count=%d).",
                        self.collection_name,
                        self._collection.count(),
                    )
        return self._collection

    def add_document_chunks(
        self,
        document_id: int,
        filename: str,
        chunks: List[TextChunk],
    ) -> int:
        """
        Generate local embeddings for extracted document chunks and store them
        in ChromaDB with deterministic IDs and structured metadata.
        """
        if not chunks:
            logger.warning(
                "No chunks provided to index for document_id=%s (%s).",
                document_id,
                filename,
            )
            return 0

        ids: List[str] = []
        documents: List[str] = []
        metadatas: List[dict] = []

        for chunk in chunks:
            chunk_id = f"document_{document_id}_chunk_{chunk.chunk_index}"
            ids.append(chunk_id)
            documents.append(chunk.text)
            metadatas.append(
                {
                    "chunk_id": chunk_id,
                    "document_id": int(document_id),
                    "filename": str(filename),
                    "page_number": int(chunk.page_number),
                    "chunk_index": int(chunk.chunk_index),
                }
            )

        # Batch-encode all chunk texts locally using Sentence Transformers
        embeddings = embed_texts(documents)

        collection = self.get_collection()
        collection.upsert(
            ids=ids,
            embeddings=embeddings,
            documents=documents,
            metadatas=metadatas,
        )

        logger.info(
            "Indexed %d chunks in ChromaDB for document_id=%d ('%s').",
            len(ids),
            document_id,
            filename,
        )
        return len(ids)

    def search_similar_chunks(
        self,
        query: str,
        top_k: int = 5,
        document_id: Optional[int] = None,
    ) -> List[Dict[str, Any]]:
        """
        Embed the user query locally and retrieve the top_k most similar chunks
        from ChromaDB, optionally filtered by a specific document_id.
        """
        if not isinstance(query, str) or not query.strip():
            raise ValueError("Search query must be a non-empty string.")
        if top_k < 1:
            raise ValueError("top_k must be at least 1.")

        collection = self.get_collection()
        total_count = collection.count()
        if total_count == 0:
            return []

        query_embedding = embed_text(query)
        n_results = min(int(top_k), total_count)

        query_kwargs: Dict[str, Any] = {
            "query_embeddings": [query_embedding],
            "n_results": n_results,
            "include": ["documents", "metadatas", "distances"],
        }
        if document_id is not None:
            query_kwargs["where"] = {"document_id": int(document_id)}

        raw_results = collection.query(**query_kwargs)

        ids_list = (raw_results.get("ids") or [[]])[0]
        docs_list = (raw_results.get("documents") or [[]])[0]
        metas_list = (raw_results.get("metadatas") or [[]])[0]
        dists_list = (raw_results.get("distances") or [[]])[0]

        matches: List[Dict[str, Any]] = []
        for idx, cid in enumerate(ids_list):
            meta = metas_list[idx] or {}
            text = docs_list[idx] or ""
            distance = float(dists_list[idx]) if idx < len(dists_list) else 1.0
            similarity = round(max(0.0, min(1.0, 1.0 - distance)), 4)

            matches.append(
                {
                    "chunk_id": str(meta.get("chunk_id", cid)),
                    "document_id": int(meta.get("document_id", 0)),
                    "filename": str(meta.get("filename", "")),
                    "page_number": int(meta.get("page_number", 0)),
                    "chunk_index": int(meta.get("chunk_index", 0)),
                    "text": text,
                    "score": similarity,
                }
            )

        return matches

    def delete_document_chunks(self, document_id: int) -> None:
        """
        Remove all vector chunks belonging to a given document_id from ChromaDB.
        """
        collection = self.get_collection()
        collection.delete(where={"document_id": int(document_id)})
        logger.info(
            "Deleted ChromaDB vectors for document_id=%d.",
            document_id,
        )

    def count(self) -> int:
        """Return total number of stored chunk vectors in the collection."""
        return self.get_collection().count()


# Shared singleton instance used across FastAPI services and endpoints
vector_service = VectorService()