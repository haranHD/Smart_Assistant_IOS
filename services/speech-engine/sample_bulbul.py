"""Manual synthetic evaluation only. No input files or user content."""
import argparse
import asyncio
import base64
import time
import wave
from pathlib import Path

from dotenv import load_dotenv
from fastapi import HTTPException
from app.bulbul import Speech, generate

CASES = [
    ("en", "Task added. Reminder set for tomorrow at 8 AM. You have three pending tasks."),
    ("ta", "டாஸ்க் சேர்த்துட்டேன். நாளைக்கு காலை எட்டு மணிக்கு ரிமைண்டர் செட் பண்ணிட்டேன்."),
    ("mixed", "இன்னைக்கு மூணு tasks pending இருக்கு. Meeting reminder செட் பண்ணிட்டேன்."),
]


async def main():
    root = Path(__file__).resolve().parent
    load_dotenv(root / ".env")
    folder = root / "samples" / "bulbul"
    folder.mkdir(parents=True, exist_ok=True)
    for name, text in CASES:
        for voice in ("simran", "narrator"):
            item = Speech(language="en" if name == "en" else "ta", text=text, voice=voice, pace=1)
            path = folder / f"{name}-{item.speaker}.wav"
            if path.exists():
                continue
            start = time.perf_counter()
            try:
                data = await generate(item)
            except HTTPException as exc:
                print(name, item.speaker, exc.status_code)
                return 1
            ms = round(1000 * (time.perf_counter() - start))
            path.write_bytes(base64.b64decode(data))
            with wave.open(str(path)) as audio:
                print(path.name, len(text), ms, audio.getframerate(),
                      round(audio.getnframes()/audio.getframerate(), 2), flush=True)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--live", action="store_true", required=True)
    parser.parse_args()
    raise SystemExit(asyncio.run(main()))
