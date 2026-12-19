import io
import wave
import time
from types import SimpleNamespace
import pytest
from fastapi.testclient import TestClient
from app import main


def wav(value=0):
    buf = io.BytesIO()
    with wave.open(buf, "wb") as out:
        out.setparams((1, 2, 16000, 0, "NONE", ""))
        out.writeframes(value.to_bytes(2, "little") * 16000)
    return buf.getvalue()


@pytest.fixture
def post(monkeypatch):
    class Fake:
        def transcribe(self, samples, **options):
            assert options["task"] == "transcribe"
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


def test_limits(post, monkeypatch):
    monkeypatch.setattr(main, "SECONDS", .5)
    assert post(wav()).status_code == 413
    monkeypatch.setattr(main, "LIMIT", 20)
    assert post(wav()).status_code == 413


def test_timeout(post, monkeypatch):
    monkeypatch.setattr(main, "TIMEOUT", .01)
    monkeypatch.setattr(main, "infer", lambda *_: time.sleep(.1))
    assert post(wav()).status_code == 504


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
