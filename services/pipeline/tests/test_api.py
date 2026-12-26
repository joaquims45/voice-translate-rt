import base64
import json

import httpx
import pytest
from fastapi.testclient import TestClient

from app.config import Settings
from app.main import create_app

from .test_units import make_wav


class FakeServices:
    """Answers for the three services; tests override single responses."""

    def __init__(self):
        self.overrides = {}
        self.synthesized = []

    def __call__(self, request: httpx.Request) -> httpx.Response:
        host = request.url.host
        override = self.overrides.get(host)
        if isinstance(override, Exception):
            raise override
        if override is not None:
            return override
        if request.url.path == "/health":
            return httpx.Response(200, json={"status": "ready"})
        if host == "stt":
            return httpx.Response(200, json={"text": "Hola.", "audio_seconds": 1.0})
        if host == "translate":
            assert json.loads(request.content) == {"text": "Hola."}
            return httpx.Response(200, json={"text": "Hello."})
        self.synthesized.append(json.loads(request.content))
        return httpx.Response(200, content=make_wav(24000))


@pytest.fixture
def services():
    return FakeServices()


@pytest.fixture
def client(services):
    settings = Settings("http://stt", "http://translate", "http://tts")
    with TestClient(create_app(settings, httpx.MockTransport(services))) as client:
        yield client


def post(client, **data):
    return client.post(
        "/v1/speech-translate", files={"file": ("a.wav", b"audio")}, data=data
    )


def test_health(client, services):
    assert client.get("/health").status_code == 200
    services.overrides["tts"] = httpx.Response(503, json={"status": "loading"})
    services.overrides["stt"] = httpx.ConnectError("down")
    response = client.get("/health")
    assert response.status_code == 503
    assert response.json()["services"] == {
        "stt": "unreachable",
        "translate": "ready",
        "tts": "loading",
    }


def test_speech_translate(client, services):
    response = post(client, voice="mi_voz")
    assert response.status_code == 200
    body = response.json()
    assert body["source_text"] == "Hola."
    assert body["translated_text"] == "Hello."
    assert body["audio_seconds"] == 1.0
    assert base64.b64decode(body["audio_base64"])[:4] == b"RIFF"
    assert services.synthesized == [
        {"text": "Hello.", "voice": "mi_voz", "language": "en", "cfg_weight": 0.0}
    ]


def test_long_text_is_synthesized_in_chunks(client, services):
    text = " ".join(["This is one sentence of the text."] * 20)
    services.overrides["translate"] = httpx.Response(200, json={"text": text})
    response = post(client)
    assert response.status_code == 200
    assert len(services.synthesized) == 3
    assert response.json()["audio_seconds"] == 3.3


def test_silence_returns_422(client, services):
    services.overrides["stt"] = httpx.Response(
        200, json={"text": "", "audio_seconds": 1.0}
    )
    assert post(client).status_code == 422
    assert services.synthesized == []


@pytest.mark.parametrize(
    ("service", "failure", "expected"),
    [
        ("tts", httpx.Response(404, json={"detail": "Voice not found"}), 404),
        ("stt", httpx.Response(503, json={"detail": "loading"}), 503),
        ("translate", httpx.Response(500), 502),
        ("tts", httpx.ConnectError("down"), 503),
        ("tts", httpx.ReadTimeout("slow"), 504),
    ],
)
def test_service_failures(client, services, service, failure, expected):
    services.overrides[service] = failure
    response = post(client)
    assert response.status_code == expected
    assert service in str(response.json()["detail"])
