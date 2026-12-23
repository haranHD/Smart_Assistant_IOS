"""Manual synthetic check only. Never called from the worker or its health checks."""
import argparse
import base64
import os
from pathlib import Path

import httpx
from dotenv import dotenv_values


def check(key: str, transport=None) -> str:
    if not key or not key.isascii() or not key.isprintable() or " " in key:
        return "Missing or invalid worker SARVAM_API_KEY"
    try:
        with httpx.Client(timeout=12, follow_redirects=False, trust_env=False,
                          transport=transport) as client:
            response = client.post(
                "https://api.sarvam.ai/text-to-speech",
                headers={"api-subscription-key": key},
                json={"text": "Hello.", "language_code": "en-IN",
                      "model": "bulbul:v4-flash", "output_audio_codec": "wav"},
            )
            if response.status_code != 200:
                return f"Verification failed (HTTP {response.status_code})"
            audio = base64.b64decode(response.json()["audios"][0], validate=True)
            if len(audio) > 44 and audio[:4] == b"RIFF" and audio[8:12] == b"WAVE":
                return "Verified"
    except httpx.HTTPError:
        return "Network or TLS failure"
    except (ValueError, KeyError, IndexError, TypeError):
        pass
    return "Invalid audio response"


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--live", action="store_true", required=True,
                        help="Send one billable six-character request")
    parser.parse_args()
    config = Path(__file__).with_name(".env")
    key = os.getenv("SARVAM_API_KEY") or dotenv_values(config, interpolate=False).get("SARVAM_API_KEY")
    result = check((key or "").strip())
    print(result)
    raise SystemExit(0 if result == "Verified" else 1)
