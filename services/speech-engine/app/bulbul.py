"""Bounded Bulbul playback. Only exact public phrases enter the memory cache."""
import asyncio
import base64
import io
import os
import wave
from collections import OrderedDict
from typing import Literal

import httpx
from fastapi import HTTPException
from pydantic import BaseModel, ConfigDict, Field

MODEL = "bulbul:v4-flash"
PUBLIC = {
    "en": {"Task added.", "Repeating task added.", "Note saved.", "Reminder set.",
           "Transcript ready", "Reminder set for tomorrow at 8 AM."},
    "ta": {"டாஸ்க் சேர்த்துட்டேன்.", "ரிப்பீட் டாஸ்க் சேர்த்துட்டேன்.",
           "நோட் சேவ் பண்ணிட்டேன்.", "ரிமைண்டர் செட் பண்ணிட்டேன்.",
           "செக் பண்ணிக்கலாம்.", "நாளைக்கு காலை எட்டு மணிக்கு ரிமைண்டர் செட் பண்ணிட்டேன்."},
}
cache = OrderedDict()
lock = asyncio.Lock()


class Speech(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)
    language: Literal["en", "ta"]
    voice: Literal["simran", "narrator"]
    pace: Literal[0.75, 0.9, 1, 1.25]
    text: str = Field(min_length=1, max_length=300)

    @property
    def speaker(self):
        if self.voice == "simran":
            return "simran_en_customer"
        return "gokul_ta_narration" if self.language == "ta" else "shubh_en_narration"


async def generate(item, transport=None):
    key = os.getenv("SARVAM_API_KEY", "").strip()
    if not key or not key.isascii() or not key.isprintable() or " " in key:
        raise HTTPException(503, "TTS_UNAVAILABLE")
    payload = dict(model=MODEL, speaker=item.speaker, language_code=item.language + "-IN",
                   text=item.text, pace=item.pace, output_audio_codec="wav")
    try:
        async with asyncio.timeout(12), httpx.AsyncClient(
            timeout=12, trust_env=False, follow_redirects=False, transport=transport
        ) as client:
            response = await client.post("https://api.sarvam.ai/text-to-speech",
                                         headers={"api-subscription-key": key}, json=payload)
            if response.status_code != 200:
                raise HTTPException(503, "TTS_UNAVAILABLE")
            encoded = response.json()["audios"][0]
            if not isinstance(encoded, str) or len(encoded) > 4000000:
                raise ValueError()
            with wave.open(io.BytesIO(base64.b64decode(encoded, validate=True))) as audio:
                frames = audio.getnframes()
                if (audio.getsampwidth() != 2 or audio.getnchannels() != 1 or
                        not 0 < frames <= audio.getframerate() * 75 or
                        len(audio.readframes(frames)) != frames * 2):
                    raise ValueError()
            return encoded
    except (TimeoutError, httpx.TimeoutException):
        raise HTTPException(504, "TIMEOUT") from None
    except (httpx.HTTPError, KeyError, TypeError, ValueError, IndexError, wave.Error, EOFError):
        raise HTTPException(503, "TTS_UNAVAILABLE") from None


async def synthesize(item):
    public = item.text in PUBLIC[item.language]
    if os.getenv("SARVAM_TTS_ENABLED") != "1" or (
        not public and os.getenv("SARVAM_TTS_CONTENT_APPROVED") != "1"
    ):
        raise HTTPException(403, "TTS_DISABLED")
    key = (item.language, item.speaker, item.pace, item.text)
    if public and key in cache:
        cache.move_to_end(key)
        return cache[key]
    if lock.locked():
        raise HTTPException(429, "BUSY")
    async with lock:
        wav = await generate(item)
        if public:
            cache[key] = wav
            if len(cache) > 16:
                cache.popitem(last=False)
        return wav
