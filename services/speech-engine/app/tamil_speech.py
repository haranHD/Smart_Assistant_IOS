"""Optional offline Piper playback for the paired development preview."""
import base64
import io
from pathlib import Path
import sys
import wave
from functools import lru_cache


@lru_cache(maxsize=1)
def load_voice(name):
    root = Path(__file__).resolve().parents[1] / "models"
    if name == "ljspeech":
        model = root / "voices/en/en_US/ljspeech/high/en_US-ljspeech-high.onnx"
    else:
        folder = {"valluvar": "ta_IN-ValluvarNeural-medium", "hema": "ta_IN-HemaLatha-medium"}[name]
        model = root / "tamil" / folder / (folder + ".onnx")
    runtime = str(root / "piper-runtime")
    if runtime not in sys.path:
        sys.path.append(runtime)
    from piper import PiperVoice
    return PiperVoice.load(str(model))


def synthesize(name, text):
    voice = load_voice(name)
    buffer = io.BytesIO()
    with wave.open(buffer, "wb") as audio:
        voice.synthesize_wav(text, audio)
    if not 44 < buffer.tell() <= 3_000_000:
        raise ValueError("Invalid audio size")
    return base64.b64encode(buffer.getvalue()).decode("ascii")
