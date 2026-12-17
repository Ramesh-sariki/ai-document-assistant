from pathlib import Path
from pydantic_settings import BaseSettings, SettingsConfigDict

# Resolves to the backend/ directory regardless of where uvicorn is launched
BASE_DIR = Path(__file__).resolve().parent.parent.parent


class Settings(BaseSettings):
    APP_NAME: str = "AI Document Assistant"
    APP_VERSION: str = "1.0.0"
    API_V1_PREFIX: str = "/api/v1"

    # Local LLM & CORS (Phase 1)
    OLLAMA_BASE_URL: str = "http://localhost:11434"
    OLLAMA_MODEL: str = "qwen2.5:3b"
    ALLOWED_ORIGINS: str = "http://localhost:3000"

    # File Upload & Storage Settings (Phase 3)
    UPLOAD_DIR: str = str(BASE_DIR / "storage" / "uploads")
    CHROMA_DIR: str = str(BASE_DIR / "storage" / "chroma")
    MAX_UPLOAD_SIZE_MB: int = 50

    # Database Settings (Phase 4)
    DATABASE_URL: str = f"sqlite:///{(BASE_DIR / 'storage' / 'app.db').as_posix()}"

    # Chunking Settings (Phase 3)
    CHUNK_SIZE: int = 800
    CHUNK_OVERLAP: int = 150

    # Local Embedding & Vector DB Settings (Phase 5)
    EMBEDDING_MODEL: str = "sentence-transformers/all-MiniLM-L6-v2"
    CHROMA_COLLECTION_NAME: str = "document_chunks"

    # RAG Retrieval Settings (Phase 6 - P6-T01)
    RAG_TOP_K: int = 5
    RAG_MIN_SCORE: float = 0.25

    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    @property
    def max_upload_size_bytes(self) -> int:
        return self.MAX_UPLOAD_SIZE_MB * 1024 * 1024


settings = Settings()