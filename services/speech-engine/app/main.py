import asyncio
import io
import os
import time
from contextlib import asynccontextmanager


import av
import numpy as np
import uvicorn
from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException, Request
from fastapi.responses import JSONResponse
from pydantic import BaseModel
from starlette.datastructures import UploadFile

load_dotenv()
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
            for frame in source.decode(audio=0):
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


def infer(data, language):
    start = time.perf_counter()
    samples = decode(data)
    if not np.isfinite(samples).all() or np.max(np.abs(samples)) < 0.001:
        raise HTTPException(422, "NO_SPEECH")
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
            job = asyncio.create_task(asyncio.to_thread(infer, data, language))
            job.add_done_callback(release)
            return await asyncio.shield(job)
    except TimeoutError:
        raise HTTPException(504, "TIMEOUT")
    except HTTPException:
        raise
    except Exception:
        raise HTTPException(400 if job is None else 500, "SPEECH_FAILURE")
    finally:
        if job is None:
            busy = False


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
