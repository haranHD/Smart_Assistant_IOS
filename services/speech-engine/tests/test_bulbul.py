import asyncio
import base64
import io
import json
import wave

import httpx
import pytest
from fastapi import HTTPException
from fastapi.testclient import TestClient
from app import bulbul, main


BODY = dict(text="Task added.", language="en", voice="simran", pace=.9)


@pytest.fixture
def client(monkeypatch):
    bulbul.cache.clear()
    monkeypatch.setenv("SARVAM_API_KEY", "synthetic")
    monkeypatch.setenv("SARVAM_TTS_ENABLED", "1")
    monkeypatch.delenv("SARVAM_TTS_CONTENT_APPROVED", raising=False)
    return TestClient(main.app)


def test_gates_and_cache(client, monkeypatch):
    calls = []

    async def generate(item):
        calls.append(item.speaker)
        return "UklG"

    monkeypatch.setattr(bulbul, "generate", generate)
    monkeypatch.setenv("SARVAM_UPLOAD_APPROVED", "1")
    private = dict(BODY, text="Synthetic test")
    assert client.post("/synthesize", json=private).status_code == 403
    for pace in [.9, .9, 1.25]:
        res = client.post("/synthesize", json=dict(BODY, pace=pace))
        assert res.headers["cache-control"] == "no-store"
    assert len(calls) == 2
    monkeypatch.setenv("SARVAM_TTS_CONTENT_APPROVED", "1")
    for _ in range(2):
        assert client.post("/synthesize", json=private).status_code == 200
    assert len(calls) == 4 and len(bulbul.cache) == 2
    monkeypatch.setenv("SARVAM_TTS_ENABLED", "0")
    assert client.post("/synthesize", json=BODY).status_code == 403


@pytest.mark.parametrize("change", [dict(text=""), dict(text="x"*301), dict(language="hi"),
                                    dict(voice="other"), dict(pace=3), dict(extra=True)])
def test_limits(client, change):
    assert client.post("/synthesize", json={**BODY, **change}).status_code == 422


@pytest.mark.parametrize("case", ["success", "timeout", "bad", "redirect", "cancel"])
def test_provider(client, case):
    calls = []

    def respond(request):
        calls.append(request)
        payload = json.loads(request.content)
        assert payload["speaker"] == "gokul_ta_narration"
        assert payload["language_code"] == "ta-IN" and payload["pace"] == .9
        assert request.headers["api-subscription-key"] == "synthetic"
        if case == "timeout":
            raise httpx.ReadTimeout("test")
        if case == "cancel":
            raise asyncio.CancelledError()
        if case == "redirect":
            return httpx.Response(307, headers={"location": "https://example.org"})
        buf = io.BytesIO()
        with wave.open(buf, "wb") as out:
            out.setparams((1, 2, 22050, 0, "NONE", ""))
            out.writeframes(bytes(400))
        data = base64.b64encode(buf.getvalue()).decode()
        return httpx.Response(200, json={"audios": ["invalid" if case == "bad" else data]})

    item = bulbul.Speech(**dict(BODY, language="ta", voice="narrator"))
    job = bulbul.generate(item, httpx.MockTransport(respond))
    if case == "success":
        assert asyncio.run(job).startswith("UklG")
    elif case == "cancel":
        with pytest.raises(asyncio.CancelledError):
            asyncio.run(job)
    else:
        with pytest.raises(HTTPException) as failure:
            asyncio.run(job)
        assert failure.value.status_code == (504 if case == "timeout" else 503)
    assert len(calls) == 1
