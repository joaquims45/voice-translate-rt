import pytest
from fastapi.testclient import TestClient

from app.engine import Translation, split_sentences
from app.main import create_app


class FakeEngine:
    def __init__(self):
        self.calls = []

    def available(self):
        return True

    def translate(self, text):
        self.calls.append(text)
        return Translation("Hello.", "opus", 0.01)


@pytest.fixture
def engine():
    return FakeEngine()


@pytest.fixture
def client(engine):
    with TestClient(create_app(lambda: engine)) as client:
        yield client


def test_health(client):
    assert client.get("/health").json() == {
        "status": "ready",
        "preferred_engine_available": True,
    }


def test_translate(client, engine):
    response = client.post("/v1/translate", json={"text": " Hola. "})
    assert response.status_code == 200
    assert response.json() == {
        "text": "Hello.",
        "engine": "opus",
        "processing_seconds": 0.01,
    }
    assert engine.calls == ["Hola."]


@pytest.mark.parametrize("payload", [{}, {"text": "  "}, {"text": "a" * 5001}])
def test_invalid_input_returns_422(client, engine, payload):
    assert client.post("/v1/translate", json=payload).status_code == 422
    assert engine.calls == []


@pytest.mark.parametrize(
    ("text", "expected"),
    [
        ("Hola. ¿Qué tal? Bien", ["Hola.", "¿Qué tal?", "Bien"]),
        ("Uso Node.js 3.5 hoy.", ["Uso Node.js 3.5 hoy."]),
        ("Uno.\n\nDos!  ", ["Uno.", "Dos!"]),
    ],
)
def test_split_sentences(text, expected):
    assert split_sentences(text) == expected
