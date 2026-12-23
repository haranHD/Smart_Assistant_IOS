import io
import asyncio
import httpx
import numpy as np
import wave
import time
from types import SimpleNamespace
import pytest
from fastapi.testclient import TestClient
from app import main, saaras


def wav(value=0, seconds=1):
    buf = io.BytesIO()
    with wave.open(buf, "wb") as out:
        out.setparams((1, 2, 16000, 0, "NONE", ""))
        out.writeframes(value.to_bytes(2, "little") * 16000 * seconds)
    return buf.getvalue()


@pytest.fixture
def post(monkeypatch):
    monkeypatch.setattr(main, "PROVIDER", "faster-whisper")
    class Fake:
        def transcribe(self, samples, **options):
            assert options["task"] == "transcribe"
            if options["language"] == "ta":
                assert "task" in options["hotwords"]
                assert options["condition_on_previous_text"] is False
            else:
                assert "hotwords" not in options
            return [SimpleNamespace(text="தமிழ்")], SimpleNamespace(language="ta", language_probability=.8)
    monkeypatch.setattr(main, "model", Fake())
    client = TestClient(main.app)
    return lambda data, lang="ta": client.post("/transcribe", files={"audio": ("a.wav", data)}, data={"language": lang})


def test_validation(post):
    assert post(b"").status_code == 400
    assert post(b"bad").status_code == 415
    assert post(wav(), "fr").status_code == 400
    assert post(wav()).status_code == 422
    assert post(wav(200)).json()["text"] == "தமிழ்"
    assert post(wav(200), "auto").json()["languageProbability"] == .8
    assert post(wav(200), "en").status_code == 200
    assert post(wav(200), "hi").status_code == 400


def test_limits(post, monkeypatch):
    monkeypatch.setattr(main, "SECONDS", .5)
    assert post(wav()).status_code == 413
    monkeypatch.setattr(main, "LIMIT", 20)
    assert post(wav()).status_code == 413


def test_preview_speech_is_opt_in_and_bounded(monkeypatch):
    from app import tamil_speech
    monkeypatch.delenv("ENABLE_PREVIEW_TTS", raising=False)
    client = TestClient(main.app)
    path = "/preview-speech/valluvar"
    assert client.post(path, content="வணக்கம்").status_code == 404
    monkeypatch.setenv("ENABLE_PREVIEW_TTS", "1")
    monkeypatch.setattr(tamil_speech, "synthesize", lambda name, text: name + text)
    assert client.post(path, content="வணக்கம்").json() == {"wav": "valluvarவணக்கம்"}
    assert client.post(path, content="a"*301).status_code == 400
    assert client.post(path, content="[[test]]").status_code == 400
    assert client.post("/preview-speech/unknown", content="a").status_code == 404


def test_timeout(post, monkeypatch):
    monkeypatch.setattr(main, "TIMEOUT", .01)
    monkeypatch.setattr(main, "infer", lambda *_: time.sleep(.1))
    assert post(wav(200)).status_code == 504


def test_provider_policy(post, monkeypatch):
    calls = []

    async def cloud(samples, lang, mode, **kwargs):
        calls.append((len(samples), lang, mode))
        return saaras.Result(transcript="meeting", language_code="ta-IN", language_probability=.9)

    monkeypatch.setattr(saaras, "recognize", cloud)
    monkeypatch.setattr(main, "PROVIDER", "sarvam")
    monkeypatch.setattr(main, "APPROVED", False)
    assert post(wav(200)).json()["text"] == "தமிழ்"
    monkeypatch.setattr(main, "APPROVED", True)
    local = TestClient(main.app).post("/transcribe", headers={"X-Local-Only": "1"},
                                      files={"audio": ("a.wav", wav(200))}, data={"language": "ta"})
    assert local.json()["text"] == "தமிழ்"
    assert post(wav()).status_code == 422
    assert post(b"bad").status_code == 415
    assert post(wav(200), "auto").json()["languageProbability"] == .9
    for seconds in (30, 59, 60):
        assert post(wav(200, seconds)).json()["audioDurationSeconds"] == seconds
    assert post(wav(200, 61)).status_code == 413
    assert calls == [(16000, "auto", main.MODE)]


def test_cloud_failure(post, monkeypatch):
    async def failure(*args, **kwargs):
        raise saaras.Unavailable()

    monkeypatch.setattr(main, "PROVIDER", "sarvam")
    monkeypatch.setattr(main, "APPROVED", True)
    monkeypatch.setattr(saaras, "recognize", failure)
    monkeypatch.setattr(main, "FALLBACK", False)
    assert post(wav(200)).status_code == 503
    monkeypatch.setattr(main, "FALLBACK", True)
    assert post(wav(200)).json()["text"] == "தமிழ்"


@pytest.mark.parametrize("error,count", [(httpx.ConnectTimeout, 2), (httpx.ReadTimeout, 1)])
def test_retry(monkeypatch, error, count):
    monkeypatch.setenv("SARVAM_API_KEY", "test")
    calls = []

    def respond(req):
        calls.append(req)
        raise error("timeout")

    with pytest.raises(saaras.Unavailable):
        asyncio.run(saaras.recognize(np.ones(100), "ta", "codemix", retries=1,
                                     transport=httpx.MockTransport(respond)))
    assert len(calls) == count


@pytest.mark.parametrize("language,code,mode", [
    ("auto", "unknown", "codemix"), ("ta", "ta-IN", "translit"), ("en", "en-IN", "transcribe")
])
def test_multipart(monkeypatch, language, code, mode):
    monkeypatch.setenv("SARVAM_API_KEY", "test")

    def respond(req):
        assert req.headers["api-subscription-key"] == "test"
        for token in (code, mode, "saaras:v4", "RIFF"):
            assert token.encode() in req.content
        return httpx.Response(200, json={"transcript": "ok", "language_code": None})

    assert asyncio.run(saaras.recognize(np.ones(100), language, mode,
                       transport=httpx.MockTransport(respond))).transcript == "ok"


def test_cancel_cloud(post, monkeypatch):
    cancelled = []

    async def delayed(*args, **kwargs):
        try:
            await asyncio.sleep(5)
        finally:
            cancelled.append(True)

    monkeypatch.setattr(main, "PROVIDER", "sarvam")
    monkeypatch.setattr(main, "APPROVED", True)
    monkeypatch.setattr(main, "TIMEOUT", .15)
    monkeypatch.setattr(saaras, "recognize", delayed)
    assert post(wav(200)).status_code == 504
    assert cancelled == [True]


def test_disconnect(post, monkeypatch):
    checks = iter([False, True])

    async def disconnected(self):
        return next(checks)

    async def delayed(*args, **kwargs):
        await asyncio.sleep(5)

    monkeypatch.setattr(main.Request, "is_disconnected", disconnected)
    monkeypatch.setattr(main, "PROVIDER", "sarvam")
    monkeypatch.setattr(main, "APPROVED", True)
    monkeypatch.setattr(saaras, "recognize", delayed)
    assert post(wav(200)).status_code == 499


@pytest.mark.parametrize("container,codec", [("mp4", "aac"), ("webm", "libopus")])
def test_audio_containers(container, codec):
    import av
    buf = io.BytesIO()
    with av.open(buf, mode="w", format=container) as output:
        stream = output.add_stream(codec, rate=48000)
        stream.cctx.layout = "mono"
        with av.open(io.BytesIO(wav(200))) as src:
            for frame in src.decode(audio=0):
                output.mux(stream.encode(frame))
            output.mux(stream.encode(None))
    assert 15000 < len(main.decode(buf.getvalue())) < 18000
