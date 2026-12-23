import asyncio
import io
import os
import time
from itertools import chain
from pathlib import Path
from contextlib import asynccontextmanager


import av
import numpy as np
import uvicorn
from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException, Request
from fastapi.responses import JSONResponse
from pydantic import BaseModel
from starlette.datastructures import UploadFile

from app import bulbul, saaras

load_dotenv(Path(__file__).resolve().parents[1] / ".env")
PROVIDER = os.getenv("STT_PROVIDER", "faster-whisper")
APPROVED = os.getenv("SARVAM_UPLOAD_APPROVED") == "1"
MODE = os.getenv("SARVAM_MODE", "codemix")
FALLBACK = os.getenv("SARVAM_FALLBACK", "1") == "1"
CLOUD_TIMEOUT = float(os.getenv("SARVAM_TIMEOUT_SECONDS", "12"))
RETRIES = int(os.getenv("SARVAM_CONNECT_RETRIES", "0"))
if (PROVIDER not in ("faster-whisper", "sarvam") or MODE not in saaras.MODES
        or not 0 < CLOUD_TIMEOUT <= 30 or RETRIES not in (0, 1)):
    raise ValueError("Invalid speech provider configuration")
if PROVIDER == "sarvam" and (not APPROVED or not os.getenv("SARVAM_API_KEY", "").strip()):
    raise ValueError("Sarvam requires upload approval and a worker key")
LIMIT = int(os.getenv("MAX_AUDIO_SIZE_MB", "10")) * 1024**2
SECONDS = int(os.getenv("MAX_AUDIO_DURATION_SECONDS", "60"))
TIMEOUT = float(os.getenv("SPEECH_TIMEOUT_SECONDS", "90"))
model = None
load_ms = None
busy = False


class Transcript(BaseModel):
    text: str
    detectedLanguage: str
    languageProbability: float | None
    audioDurationSeconds: float
    processingTimeMs: int


@asynccontextmanager
async def lifespan(app):
    global model, load_ms
    from faster_whisper import WhisperModel
    start = time.perf_counter()
    try:
        model = WhisperModel(os.getenv("WHISPER_MODEL", "small"),
                             device=os.getenv("WHISPER_DEVICE", "cpu"),
                             compute_type=os.getenv("WHISPER_COMPUTE_TYPE", "int8"),
                             download_root="models", local_files_only=True)
        load_ms = round((time.perf_counter() - start) * 1000)
    except Exception as exc:
        print("Model initialization failed", type(exc).__name__)
    yield
    model = None


app = FastAPI(lifespan=lifespan)


@app.get("/health")
def health():
    return {"ready": model is not None, "loadMs": load_ms}


@app.get("/health/ready")
def readiness():
    return JSONResponse(health(), status_code=200 if model is not None else 503)


def decode(data):
    if not data:
        raise HTTPException(400, "EMPTY_AUDIO")
    chunks = []
    count = 0
    try:
        with av.open(io.BytesIO(data), options={"protocol_whitelist": "pipe", "format_whitelist": "mov,mp4,m4a,3gp,3g2,mj2,matroska,webm,wav,mp3,ogg,aac"}) as source:
            if not source.streams.audio or source.streams.video:
                raise ValueError()
            converter = av.AudioResampler(format="fltp", layout="mono", rate=16000)
            for frame in chain(source.decode(audio=0), [None]):
                for sample in converter.resample(frame):
                    count += sample.samples
                    if count > SECONDS * 16000:
                        raise HTTPException(413, "TOO_LONG")
                    chunks.append(sample.to_ndarray().flatten())
    except (av.error.FFmpegError, ValueError, IndexError):
        raise HTTPException(415, "INVALID_AUDIO")
    if not chunks:
        raise HTTPException(400, "EMPTY_AUDIO")
    return np.concatenate(chunks)


def prepare(data):
    samples = decode(data)
    if not np.isfinite(samples).all() or np.max(np.abs(samples)) < 0.001:
        raise HTTPException(422, "NO_SPEECH")
    return samples


def infer(samples, language, start):
    auto = language == "auto"
    hints = {}
    if language == "ta":
        hints = dict(hotwords="check பண்ணி, add பண்ணு, task, call, meeting",
                     condition_on_previous_text=False, temperature=0.0)
    segments, info = model.transcribe(samples, language=None if auto else language,
                                      task="transcribe", vad_filter=True, beam_size=3, **hints)
    text = "".join(s.text for s in segments).strip()
    if not text:
        raise HTTPException(422, "NO_SPEECH")
    return Transcript(text=text, detectedLanguage=info.language,
                      languageProbability=info.language_probability if auto else None,
                      audioDurationSeconds=len(samples)/16000,
                      processingTimeMs=round((time.perf_counter()-start)*1000))


async def native(fn, *args):
    # A native call cannot be interrupted safely. Hold the slot until it exits.
    pending = asyncio.create_task(asyncio.to_thread(fn, *args))
    try:
        return await asyncio.shield(pending)
    except asyncio.CancelledError:
        await asyncio.gather(pending, return_exceptions=True)
        raise


async def process(data, language, local_only):
    start = time.perf_counter()
    samples = await native(prepare, data)
    if PROVIDER == "sarvam" and APPROVED and not local_only and len(samples) < saaras.LIMIT:
        try:
            result = await saaras.recognize(samples, language, MODE,
                                            timeout=CLOUD_TIMEOUT, retries=RETRIES)
        except saaras.Unavailable:
            if not FALLBACK:
                raise HTTPException(503, "SERVICE_UNAVAILABLE") from None
        else:
            if not result.transcript.strip():
                raise HTTPException(422, "NO_SPEECH")
            code = (result.language_code or language).split("-")[0].lower()
            return Transcript(text=result.transcript.strip(), detectedLanguage=code,
                              languageProbability=result.language_probability if language == "auto" else None,
                              audioDurationSeconds=len(samples)/16000,
                              processingTimeMs=round((time.perf_counter()-start)*1000))
    return await native(infer, samples, language, start)


def release(future):
    global busy
    busy = False
    if not future.cancelled():
        future.exception()


@app.post("/transcribe")
async def transcribe(request: Request) -> Transcript:
    global busy
    if model is None:
        raise HTTPException(503, "MODEL_UNAVAILABLE")
    if busy:
        raise HTTPException(429, "BUSY")
    busy = True
    job = None
    try:
        async with asyncio.timeout(TIMEOUT):
            length = request.headers.get("content-length", "")
            if not length.isdigit() or int(length) > LIMIT + 65536:
                raise HTTPException(413, "TOO_LARGE")
            async with request.form(max_files=1, max_fields=1, max_part_size=256) as form:
                audio = form.get("audio")
                language = form.get("language")
                if language not in ("ta", "en", "auto"):
                    raise HTTPException(400, "INVALID_LANGUAGE")
                if not isinstance(audio, UploadFile):
                    raise HTTPException(400, "MISSING_AUDIO")
                data = await audio.read(LIMIT + 1)
                if len(data) > LIMIT:
                    raise HTTPException(413, "TOO_LARGE")
            if await request.is_disconnected():
                raise HTTPException(499, "CANCELLED")
            local_only = request.headers.get("x-local-only") == "1"
            job = asyncio.create_task(process(data, language, local_only))
            job.add_done_callback(release)
            while not job.done():
                await asyncio.wait({job}, timeout=.1)
                if await request.is_disconnected():
                    raise HTTPException(499, "CANCELLED")
            return job.result()
    except TimeoutError:
        raise HTTPException(504, "TIMEOUT")
    except HTTPException:
        raise
    except Exception:
        raise HTTPException(400 if job is None else 500, "SPEECH_FAILURE")
    finally:
        if job is None:
            busy = False
        elif not job.done():
            job.cancel()


@app.post("/synthesize")
async def synthesize(item: bulbul.Speech, request: Request):
    job = asyncio.create_task(bulbul.synthesize(item))
    try:
        while not job.done():
            await asyncio.wait({job}, timeout=.1)
            if await request.is_disconnected():
                raise HTTPException(499, "CANCELLED")
        return JSONResponse({"wav": job.result()}, headers={"Cache-Control": "no-store"})
    finally:
        job.cancel()
        await asyncio.gather(job, return_exceptions=True)


@app.post("/preview-speech/{voice}")
async def speak_preview(voice: str, request: Request):
    global busy
    if os.getenv("ENABLE_PREVIEW_TTS") != "1" or voice not in ("valluvar", "hema", "ljspeech"):
        raise HTTPException(404)
    if busy:
        raise HTTPException(429)
    length = request.headers.get("content-length", "")
    if not length.isdigit() or int(length) > 1200:
        raise HTTPException(413)
    text = (await request.body()).decode("utf-8", errors="replace").strip()
    if not text or len(text) > 300 or "[[" in text or "\x00" in text:
        raise HTTPException(400)
    if busy:
        raise HTTPException(429)
    from .tamil_speech import synthesize
    busy = True
    job = asyncio.create_task(asyncio.to_thread(synthesize, voice, text))
    job.add_done_callback(release)
    try:
        async with asyncio.timeout(20):
            return {"wav": await asyncio.shield(job)}
    except Exception:
        raise HTTPException(503, "PLAYBACK_UNAVAILABLE")


if __name__ == "__main__":
    host = os.getenv("SPEECH_HOST", "127.0.0.1")
    if host not in ("127.0.0.1", "::1"):
        raise ValueError("Loopback required")
    uvicorn.run(app, host=host, port=int(os.getenv("SPEECH_PORT", "8001")), access_log=False)
