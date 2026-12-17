import logging
from typing import Optional

import httpx
from fastapi import HTTPException, status

from app.core.config import settings

logger = logging.getLogger(__name__)


class LLMServiceError(Exception):
    """Base exception for local Ollama LLM errors with HTTP status metadata."""

    def __init__(self, message: str, status_code: int = status.HTTP_503_SERVICE_UNAVAILABLE) -> None:
        super().__init__(message)
        self.message = message
        self.status_code = status_code

    def to_http_exception(self) -> HTTPException:
        return HTTPException(status_code=self.status_code, detail=self.message)


class LLMService:
    """
    Async client for the local Ollama runtime (Phase 6 - P6-T07).
    Calls {OLLAMA_BASE_URL}/api/generate with stream=False and maps
    connectivity, missing-model, and timeout failures to clean HTTP 503/504 errors.
    """

    def __init__(
        self,
        base_url: str = settings.OLLAMA_BASE_URL,
        model: str = settings.OLLAMA_MODEL,
        timeout: float = 60.0,
    ) -> None:
        self.base_url = base_url.rstrip("/")
        self.model = model
        self.timeout = httpx.Timeout(timeout, connect=5.0)

    async def generate_answer(
        self,
        prompt: str,
        model: Optional[str] = None,
    ) -> str:
        """
        Send a prompt to the local Ollama /api/generate endpoint and return
        the generated answer text.
        """
        if not isinstance(prompt, str) or not prompt.strip():
            raise ValueError("Prompt must be a non-empty string.")

        target_model = model or self.model
        url = f"{self.base_url}/api/generate"
        payload = {
            "model": target_model,
            "prompt": prompt,
            "stream": False,
        }

        logger.info("Sending generation request to Ollama (%s, model=%s).", url, target_model)

        try:
            async with httpx.AsyncClient(timeout=self.timeout) as client:
                response = await client.post(url, json=payload)
        except httpx.ConnectError as exc:
            logger.error("Could not connect to Ollama at %s: %s", self.base_url, exc)
            raise LLMServiceError(
                message=(
                    f"Ollama service is unreachable at {self.base_url}. "
                    "Please ensure Ollama is running (start the Ollama app or run 'ollama serve')."
                ),
                status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            ) from exc
        except httpx.TimeoutException as exc:
            logger.error("Ollama request timed out after %.1fs (model=%s).", self.timeout.read, target_model)
            raise LLMServiceError(
                message=(
                    f"Local LLM generation timed out after {self.timeout.read} seconds. "
                    "The model may still be loading on CPU—please try again."
                ),
                status_code=status.HTTP_504_GATEWAY_TIMEOUT,
            ) from exc
        except httpx.RequestError as exc:
            logger.exception("Unexpected HTTP error communicating with Ollama: %s", exc)
            raise LLMServiceError(
                message=f"Failed to communicate with local Ollama service: {exc}",
                status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            ) from exc

        if response.status_code == status.HTTP_404_NOT_FOUND:
            logger.error("Ollama model '%s' not found.", target_model)
            raise LLMServiceError(
                message=(
                    f"Ollama model '{target_model}' is not installed locally. "
                    f"Run 'ollama pull {target_model}' in your terminal."
                ),
                status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            )

        if response.status_code >= 400:
            detail = response.text.strip() or f"HTTP {response.status_code}"
            logger.error("Ollama returned error %d: %s", response.status_code, detail)
            raise LLMServiceError(
                message=f"Ollama returned an error ({response.status_code}): {detail}",
                status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            )

        try:
            data = response.json()
        except ValueError as exc:
            logger.exception("Ollama returned invalid JSON.")
            raise LLMServiceError(
                message="Ollama returned an invalid JSON response.",
                status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            ) from exc

        answer = str(data.get("response", "")).strip()
        if not answer:
            raise LLMServiceError(
                message="Ollama returned an empty response.",
                status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            )

        logger.info("Ollama generation completed (%d chars).", len(answer))
        return answer


# Shared singleton instance imported by RAGService (P6-T08)
llm_service = LLMService()