from pathlib import Path
from pydantic_settings import BaseSettings, SettingsConfigDict

# Resolves to the backend/ directory regardless of where uvicorn is launched
BASE_DIR = Path(__file__).resolve().parent.parent.parent


class Settings(BaseSettings):
    APP_NAME: str = "AI Document Assistant"
    APP_VERSION: str = "1.0.0"
    API_V1_PREFIX: str = "/api/v1"

    # Local LLM & Storage
    OLLAMA_BASE_URL: str = "http://localhost:11434"
    OLLAMA_MODEL: str = "qwen2.5:3b"
    ALLOWED_ORIGINS: str = "http://localhost:3000"

    # File Upload & Storage Settings
    UPLOAD_DIR: str = str(BASE_DIR / "storage" / "uploads")
    CHROMA_DIR: str = str(BASE_DIR / "storage" / "chroma")
    MAX_UPLOAD_SIZE_MB: int = 50

    # Chunking Settings (Section 6.2 of Architecture Spec)
    CHUNK_SIZE: int = 800
    CHUNK_OVERLAP: int = 150

    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    @property
    def max_upload_size_bytes(self) -> int:
        return self.MAX_UPLOAD_SIZE_MB * 1024 * 1024


settings = Settings()