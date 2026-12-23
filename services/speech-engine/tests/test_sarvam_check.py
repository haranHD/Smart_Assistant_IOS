import base64
import json

import httpx
import pytest

from check_sarvam import check


def test_missing_key():
    assert "Missing" in check("", httpx.MockTransport(lambda _: pytest.fail("unexpected call")))


@pytest.mark.parametrize("status", [200, 307, 401, 429, 503, None])
def test_one_request(status):
    calls = []

    def respond(request):
        calls.append(request)
        assert request.method == "POST"
        assert str(request.url) == "https://api.sarvam.ai/text-to-speech"
        assert request.headers["api-subscription-key"] == "synthetic"
        assert json.loads(request.content)["text"] == "Hello."
        if status is None:
            raise httpx.ReadTimeout("synthetic")
        if status != 200:
            return httpx.Response(status, headers={"Location": "https://example.org"},
                                  text="synthetic")
        data = base64.b64encode(b"RIFF0000WAVE" + bytes(40)).decode()
        return httpx.Response(200, json={"audios": [data]})

    result = check("synthetic", httpx.MockTransport(respond))
    assert len(calls) == 1
    assert "synthetic" not in result
    assert (result == "Verified") == (status == 200)


def test_invalid_response():
    transport = httpx.MockTransport(lambda _: httpx.Response(200, json={"audios": ["!"]}))
    assert check("synthetic", transport) == "Invalid audio response"
