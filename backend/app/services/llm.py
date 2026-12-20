from functools import lru_cache
from contextvars import ContextVar
from typing import NamedTuple

from google import genai
from google.genai import errors, types
from httpx import TimeoutException

from backend.app.config import settings


@lru_cache(maxsize=1)
def get_client():
    return genai.Client(
        api_key=settings.gemini_api_key,
        http_options=types.HttpOptions(
            timeout=60_000,
            retry_options=types.HttpRetryOptions(
                attempts=2, initial_delay=1, max_delay=5,
                http_status_codes=[500, 502, 503, 504],
            ),
        ),
    )


_last_usage = ContextVar("last_usage", default=(0, 0))


def reset_usage() -> None:
    _last_usage.set((0, 0))


def get_last_usage() -> tuple[int, int]:
    return _last_usage.get()


class LLMResult(NamedTuple):
    text: str
    input_tokens: int
    output_tokens: int


def generate_answer(prompt: str) -> LLMResult:
    try:
        response = get_client().models.generate_content(
            model=settings.llm_model,
            contents=prompt,
        )

        usage = response.usage_metadata

        inputs = getattr(usage, "prompt_token_count", None) or 0
        outputs = getattr(usage, "candidates_token_count", None) or 0
        _last_usage.set((inputs, outputs))

        return LLMResult(
            text=response.text or "",
            input_tokens=inputs,
            output_tokens=outputs,
        )

    except TimeoutException as exc:
        raise RuntimeError("Gemini timed out. Please retry later.") from exc

    except errors.ClientError as exc:
        if exc.code == 429:
            raise RuntimeError(
                "Gemini API quota has been exceeded. "
                "Please wait for the quota to reset or check your Gemini API usage."
            ) from exc

        raise RuntimeError(
            f"Gemini request rejected ({exc.code}). Check the configured model and key."
        ) from exc

    except errors.ServerError as exc:
        if exc.code == 503:
            raise RuntimeError(
                "Gemini API is temporarily unavailable because the model "
                "is experiencing high demand. Please try again later."
            ) from exc

        raise RuntimeError(
            "Gemini server error. Try again later."
        ) from exc
