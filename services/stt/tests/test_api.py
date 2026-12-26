import pytest
from fastapi.testclient import TestClient

from app import main
from app.config import Settings
from app.engine import InvalidAudioError, Segment, Transcription, load_glossary
from app.main import create_app


class FakeEngine:
    def __init__(self):
        self.status = "ready"
        self.calls = []

    @property
    def ready(self):
        return self.status == "ready"

    def load(self):
        pass

    def transcribe(self, audio, language):
        content = audio.read()
        self.calls.append((content, language))
        if content == b"broken":
            raise InvalidAudioError
        return Transcription("Hola.", [Segment(0.0, 1.0, "Hola.")], 1.0, 0.1)


@pytest.fixture
def engine():
    return FakeEngine()


@pytest.fixture
def client(engine):
    with TestClient(create_app(engine, Settings())) as client:
        yield client


def post(client, content=b"audio", **data):
    return client.post("/v1/transcribe", files={"file": ("a.wav", content)}, data=data)


def test_health_ready(client):
    assert client.get("/health").status_code == 200


@pytest.mark.parametrize("status", ["loading", "error"])
def test_not_ready_returns_503(client, engine, status):
    engine.status = status
    assert client.get("/health").status_code == 503
    assert post(client).status_code == 503


def test_transcribe_defaults_to_spanish(client, engine):
    response = post(client)
    assert response.status_code == 200
    assert response.json() == {
        "text": "Hola.",
        "segments": [{"start": 0.0, "end": 1.0, "text": "Hola."}],
        "audio_seconds": 1.0,
        "processing_seconds": 0.1,
    }
    assert engine.calls == [(b"audio", "es")]


def test_unusable_audio_returns_422(client):
    assert post(client, b"broken").status_code == 422


def test_large_file_returns_413(client, engine, monkeypatch):
    monkeypatch.setattr(main, "MAX_UPLOAD_BYTES", 3)
    assert post(client).status_code == 413
    assert engine.calls == []


def test_invalid_input_returns_422(client):
    assert client.post("/v1/transcribe").status_code == 422
    assert post(client, language="xx").status_code == 422


def test_load_glossary(tmp_path):
    path = tmp_path / "glossary.txt"
    assert load_glossary(path) is None
    path.write_text("# comment\n\n", encoding="utf-8")
    assert load_glossary(path) is None
    path.write_text("# comment\nNode.js\n\n pull request \n", encoding="utf-8")
    assert load_glossary(path) == "Node.js, pull request"
