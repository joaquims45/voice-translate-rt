import pytest
from fastapi.testclient import TestClient

from app import main
from app.config import Settings
from app.engine import (
    INVENTED,
    InvalidAudioError,
    Segment,
    Transcription,
    Word,
    build_prompt,
    speech_seconds,
)
from app.glossary import load_glossary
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

    def transcribe(self, audio, language, words, use_glossary):
        content = audio.read()
        self.calls.append((content, language, words, use_glossary))
        if content == b"broken":
            raise InvalidAudioError
        return Transcription(
            "Hola.",
            [Segment(0.0, 1.0, "Hola.")],
            1.0,
            0.1,
            words=[Word(0.1, 0.9, "Hola.")] if words else None,
        )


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
    assert engine.calls == [(b"audio", "es", False, True)]


def test_transcribe_with_words(client, engine):
    response = post(client, language="en", words="true")
    post(client, language="en", words="true", glossary="true")
    assert [call[3] for call in engine.calls] == [False, True]
    assert response.json()["words"] == [{"start": 0.1, "end": 0.9, "text": "Hola."}]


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


def test_prompt_is_in_the_spoken_language():
    assert build_prompt(None, "es") is None
    assert build_prompt("Node.js, React", "es").startswith("Hola")
    assert "Node.js, React" in build_prompt("Node.js, React", "es")
    assert build_prompt("Node.js", "en").startswith("Hello")


def test_speech_seconds_counts_only_confident_windows():
    assert speech_seconds([0.1, 0.6, 0.69]) == 0
    assert speech_seconds([0.9] * 10 + [0.5] * 50) == pytest.approx(0.32)


@pytest.mark.parametrize(
    ("text", "invented"),
    [
        ("Gracias por ver el video.", True),
        ("¡Gracias por ver el vídeo!", True),
        ("Subtítulos realizados por la comunidad de Amara.org", True),
        ("¡Gracias!", False),
        ("Gracias por ver el pull request.", False),
        ("Te mando el video mañana.", False),
    ],
)
def test_invented_sentences(text, invented):
    assert bool(INVENTED.search(text)) is invented
