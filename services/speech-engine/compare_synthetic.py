"""Only fixed local Piper prompts. No microphone, user file or database input."""
import argparse
import asyncio
import base64
import statistics
import time
import unicodedata

from app import main, saaras
from app.tamil_speech import synthesize
from evaluate import distance, normalize

# Voice, pronunciation prompt, common written target, optional Latin target.
CASES = {
    "English": ("ljspeech", "Create a task to call Kumar", None, None),
    "Tamil": ("hema", "நாளைக்கு காலை என்னை நினைவூட்டு", None,
              "naalaikku kaalai ennai ninaivoottu"),
    "Tanglish": ("valluvar", "நாளைக்கு மார்னிங் மீட்டிங் ரிமைண்டர் செட் பண்ணு",
                 "நாளைக்கு morning meeting reminder set பண்ணு",
                 "naalaikku morning meeting reminder set pannu"),
    "Mixed": ("hema", "இன்னைக்கு பெண்டிங் டாஸ்க்ஸ் என்ன",
              "இன்னைக்கு pending tasks என்ன", "innaikku pending tasks enna"),
}


def clean(text):
    return normalize("".join(" " if unicodedata.category(c).startswith("P") else c for c in text))


async def run(live):
    clips = {}
    for name, (voice, prompt, _, _) in CASES.items():
        clips[name] = main.prepare(base64.b64decode(synthesize(voice, prompt)))
        if len(clips[name]) > 8 * 16000:
            raise ValueError("Synthetic clip exceeds benchmark budget")
    modes = ["faster-whisper"]
    if live:
        modes.extend(saaras.MODES)
    async with main.lifespan(main.app):
        if main.model is None:
            raise RuntimeError("Local model required")
        for mode in modes:
            times = []
            errors = words = chars = edits = seconds = 0
            for name, clip in clips.items():
                _, prompt, target, latin = CASES[name]
                ref = clean(target or prompt)
                start = time.perf_counter()
                if mode == "faster-whisper":
                    text = main.infer(clip, "auto", start).text
                else:
                    text = (await saaras.recognize(clip, "auto", mode, timeout=20)).transcript
                ms = round((time.perf_counter() - start) * 1000)
                times.append(ms)
                hyp = clean(text)
                seconds += len(clip)/16000
                err = distance(ref.split(), hyp.split())
                errors += err
                words += len(ref.split())
                edits += distance(ref, hyp)
                chars += len(ref)
                alt = clean(latin or prompt)
                print(name, len(clip)/16000, ms, err, len(ref.split()),
                      "latin", distance(alt.split(), hyp.split()), len(alt.split()), flush=True)
            print(mode, errors, words, edits, chars, statistics.median(times), seconds, flush=True)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--live", action="store_true", help="Up to 12 paid STT requests")
    asyncio.run(run(parser.parse_args().live))
