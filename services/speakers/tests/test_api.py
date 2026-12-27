import pytest
from fastapi.testclient import TestClient

from app import main
from app.engine import Diarization, InvalidAudioError, Segment, Speaker


class FakeEngine:
    def diarize(self, audio):
        if audio.read() == b"broken":
            raise InvalidAudioError
        return Diarization([Segment(0.0, 1.0, 0)], [Speaker([1.0, 0.0], 1.0)], 0.1)


@pytest.fixture
def client():
    with TestClient(main.create_app(FakeEngine)) as client:
        yield client


def post(client, content=b"audio"):
    return client.post("/v1/diarize", files={"file": ("a.wav", content)})


def test_health(client):
    assert client.get("/health").json() == {"status": "ready"}


def test_diarize(client):
    assert post(client).json() == {
        "segments": [{"start": 0.0, "end": 1.0, "speaker": 0}],
        "speakers": [{"embedding": [1.0, 0.0], "seconds": 1.0}],
        "processing_seconds": 0.1,
    }


def test_unusable_audio(client, monkeypatch):
    assert post(client, b"broken").status_code == 422
    monkeypatch.setattr(main, "MAX_UPLOAD_BYTES", 3)
    assert post(client).status_code == 413
