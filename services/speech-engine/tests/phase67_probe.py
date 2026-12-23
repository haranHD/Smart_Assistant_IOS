"""Offline, fixed synthetic prompts only. Run with python -m tests.phase67_probe."""
import base64
import os
import time

os.environ.update(STT_PROVIDER="faster-whisper", SARVAM_UPLOAD_APPROVED="0",
                  SARVAM_TTS_ENABLED="0", SARVAM_TTS_CONTENT_APPROVED="0",
                  WHISPER_MODEL="small")
from fastapi.testclient import TestClient
from app import main
from app.tamil_speech import synthesize
from compare_synthetic import CASES, clean
from evaluate import distance


if __name__ == "__main__":
    with TestClient(main.app) as worker:
        print("model startup ms", main.load_ms)
        for name, (voice, prompt, target, _) in CASES.items():
            start = time.perf_counter()
            clip = base64.b64decode(synthesize(voice, prompt))
            generation = round(1000*(time.perf_counter()-start))
            for language in ("auto", "en" if name == "English" else "ta"):
                start = time.perf_counter()
                result = worker.post("/transcribe", files={"audio": ("sample.wav", clip)},
                                     data={"language": language}).raise_for_status().json()
                total = round(1000*(time.perf_counter()-start))
                ref = clean(target or prompt).split()
                errors = distance(ref, clean(result["text"]).split())
                print(name, language, "generation_ms", generation, "audio_seconds", result["audioDurationSeconds"],
                      "worker_ms", result["processingTimeMs"], "multipart_total_ms", total,
                      "word_errors", errors, "words", len(ref), flush=True)
