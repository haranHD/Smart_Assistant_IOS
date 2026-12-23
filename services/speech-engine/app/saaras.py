"""Short, approved audio only. No uploads on startup or health checks."""
import asyncio
import io
import os
import wave

import httpx
import numpy as np
from pydantic import BaseModel, Field, ValidationError

MODES = ("transcribe", "codemix", "translit")
LANGUAGES = {"auto": "unknown", "ta": "ta-IN", "en": "en-IN"}
LIMIT = 30 * 16000


class Unavailable(Exception):
    pass


class Result(BaseModel):
    transcript: str = Field(max_length=12000)
    language_code: str | None = Field(pattern=r"^[a-zA-Z]{2,8}(-[a-zA-Z]{2,4})?$")
    language_probability: float | None = Field(default=None, ge=0, le=1)


def wav(samples):
    buffer = io.BytesIO()
    with wave.open(buffer, "wb") as out:
        out.setparams((1, 2, 16000, 0, "NONE", ""))
        out.writeframes(np.clip(samples * 32768, -32768, 32767).astype("<i2").tobytes())
    return buffer.getvalue()


async def recognize(samples, language, mode, *, timeout=12, retries=0, transport=None):
    key = os.getenv("SARVAM_API_KEY", "").strip()
    if not key or not key.isascii() or not key.isprintable() or " " in key:
        raise Unavailable()
    if not 0 < len(samples) < LIMIT or mode not in MODES or language not in LANGUAGES:
        raise ValueError("Invalid transcription parameters")
    fields = {"model": "saaras:v4", "mode": mode, "language_code": LANGUAGES[language]}
    files = {"file": ("clip.wav", wav(samples), "audio/wav")}
    try:
        async with asyncio.timeout(timeout), httpx.AsyncClient(
            trust_env=False, timeout=timeout, follow_redirects=False, transport=transport
        ) as client:
            for attempt in range(2):
                try:
                    response = await client.post(
                        "https://api.sarvam.ai/speech-to-text",
                        headers={"api-subscription-key": key}, data=fields, files=files,
                    )
                    break
                except (httpx.ConnectError, httpx.ConnectTimeout):
                    # Never replay an upload after an ambiguous read/write failure.
                    if attempt or not retries:
                        raise
                    await asyncio.sleep(.2)
            if response.status_code != 200:
                raise Unavailable()
            return Result.model_validate_json(response.content)
    except (httpx.HTTPError, ValidationError, TimeoutError):
        raise Unavailable() from None
