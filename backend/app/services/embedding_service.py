import logging
from threading import Lock
from typing import List, Optional

from sentence_transformers import SentenceTransformer

from app.core.config import settings

logger = logging.getLogger(__name__)

# Module-level singleton cache & lock for thread-safe lazy initialization
_embedding_model: Optional[SentenceTransformer] = None
_model_lock = Lock()


def get_embedding_model() -> SentenceTransformer:
    """
    Lazily load and cache the SentenceTransformer model in memory so it is
    initialized only once across the application lifecycle.
    """
    global _embedding_model

    if _embedding_model is None:
        with _model_lock:
            if _embedding_model is None:
                try:
                    logger.info("Loading local embedding model: %s", settings.EMBEDDING_MODEL)
                    _embedding_model = SentenceTransformer(settings.EMBEDDING_MODEL)
                    logger.info("Local embedding model loaded successfully.")
                except Exception as exc:
                    logger.exception("Failed to load embedding model '%s'", settings.EMBEDDING_MODEL)
                    raise RuntimeError(
                        f"Could not load local embedding model '{settings.EMBEDDING_MODEL}': {exc}"
                    ) from exc

    return _embedding_model


def embed_text(text: str) -> list[float]:
    """
    Generate a 384-dimensional embedding vector for a single query or text passage.
    """
    if not isinstance(text, str) or not text.strip():
        raise ValueError("Input text for embedding must be a non-empty string.")

    try:
        model = get_embedding_model()
        vector = model.encode(text.strip(), convert_to_numpy=True)
        return vector.tolist()
    except ValueError:
        raise
    except Exception as exc:
        logger.exception("Error generating embedding for single text.")
        raise RuntimeError(f"Failed to generate text embedding: {exc}") from exc


def embed_texts(texts: list[str]) -> list[list[float]]:
    """
    Generate 384-dimensional embedding vectors for a batch of document chunks.
    """
    if not texts:
        raise ValueError("Input texts list cannot be empty.")

    cleaned_texts: List[str] = []
    for idx, item in enumerate(texts):
        if not isinstance(item, str) or not item.strip():
            raise ValueError(f"Text item at index {idx} must be a non-empty string.")
        cleaned_texts.append(item.strip())

    try:
        model = get_embedding_model()
        vectors = model.encode(cleaned_texts, convert_to_numpy=True, show_progress_bar=False)
        return vectors.tolist()
    except ValueError:
        raise
    except Exception as exc:
        logger.exception("Error generating batch embeddings for %d texts.", len(cleaned_texts))
        raise RuntimeError(f"Failed to generate batch embeddings: {exc}") from exc