"""Isolated local synthetic command, with no upload or human audio."""
import base64
import json
import os
import time

os.environ["STT_PROVIDER"] = "faster-whisper"
os.environ["SARVAM_UPLOAD_APPROVED"] = "0"
os.environ["SARVAM_TTS_ENABLED"] = "0"
os.environ["WHISPER_MODEL"] = "small"

from fastapi.testclient import TestClient
from app import main
from app.tamil_speech import synthesize

if __name__ == "__main__":
    clip = base64.b64decode(synthesize("ljspeech", "Create a task to call Kumar."))
    with TestClient(main.app) as worker:
        start = time.perf_counter()
        result = worker.post("/transcribe", files={"audio": ("test.wav", clip)},
                             data={"language": "en"}).raise_for_status().json()
        print(json.dumps({"ms": round(1000*(time.perf_counter()-start)), "text":result["text"]}))
