import io

import numpy as np
import pytest
import soundfile as sf
from fastapi.testclient import TestClient

from app.config import Settings
from app.engine import InvalidVoiceError, Synthesis
from app.main import create_app


class FakeEngine:
    def __init__(self, status="ready"):
        self.status = status
        self.calls = []

    @property
    def ready(self):
        return self.status == "ready"

    def load(self):
        pass

    def vram_peak_mb(self):
        return None

    def synthesize(self, **kwargs):
        self.calls.append(kwargs)
        path = kwargs["voice_path"]
        if path is not None and path.stem == "broken":
            raise InvalidVoiceError(path.name)
        return Synthesis(np.zeros(24000, dtype=np.float32), 24000, 0.5)


@pytest.fixture
def engine():
    return FakeEngine()


@pytest.fixture
def client(engine, tmp_path):
    (tmp_path / "mi_voz.wav").touch()
    (tmp_path / "broken.wav").touch()
    with TestClient(create_app(engine, Settings(voices_dir=tmp_path))) as client:
        yield client


def test_health_ready(client):
    response = client.get("/health")
    assert response.status_code == 200
    assert response.json()["status"] == "ready"


@pytest.mark.parametrize("status", ["loading", "error"])
def test_not_ready_returns_503(client, engine, status):
    engine.status = status
    assert client.get("/health").status_code == 503
    assert client.post("/v1/synthesize", json={"text": "Hi"}).status_code == 503


def test_synthesize_with_voice(client, engine, tmp_path):
    response = client.post("/v1/synthesize", json={"text": " Hi ", "voice": "mi_voz"})
    assert response.status_code == 200
    assert response.headers["content-type"] == "audio/wav"
    assert response.headers["x-audio-seconds"] == "1.000"
    samples, sample_rate = sf.read(io.BytesIO(response.content))
    assert (len(samples), sample_rate) == (24000, 24000)
    assert engine.calls[0]["voice_path"] == tmp_path / "mi_voz.wav"
    assert engine.calls[0]["text"] == "Hi"


def test_synthesize_with_default_voice(client, engine):
    assert client.post("/v1/synthesize", json={"text": "Hi"}).status_code == 200
    assert engine.calls[0]["voice_path"] is None


def test_unknown_voice_returns_404(client):
    response = client.post("/v1/synthesize", json={"text": "Hi", "voice": "nobody"})
    assert response.status_code == 404


def test_unusable_voice_returns_422(client):
    response = client.post("/v1/synthesize", json={"text": "Hi", "voice": "broken"})
    assert response.status_code == 422


@pytest.mark.parametrize(
    "payload",
    [
        {},
        {"text": "   "},
        {"text": "a" * 301},
        {"text": "Hi", "voice": "../secret"},
        {"text": "Hi", "voice": "mi_voz.wav"},
        {"text": "Hi", "language": "xx"},
        {"text": "Hi", "cfg_weight": 5},
    ],
)
def test_invalid_input_returns_422(client, engine, payload):
    assert client.post("/v1/synthesize", json=payload).status_code == 422
    assert engine.calls == []
