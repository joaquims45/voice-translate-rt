import io

import numpy as np
import pytest
import soundfile as sf
from fastapi.testclient import TestClient

from app import main
from app.config import Settings
from app.main import create_app

from .test_api import FakeEngine


def make_audio(seconds=6.0, level=0.3, silence=0.0, format="WAV"):
    rate = 16000
    tone = level * np.sin(np.arange(int(seconds * rate)) * 2 * np.pi * 220 / rate)
    buffer = io.BytesIO()
    sf.write(
        buffer, np.concatenate([np.zeros(int(silence * rate)), tone]), rate, format=format
    )
    return buffer.getvalue()


@pytest.fixture
def client(tmp_path):
    with TestClient(create_app(FakeEngine(), Settings(voices_dir=tmp_path))) as client:
        yield client


def post(client, content=None, name="mi_voz", consent="true"):
    return client.post(
        "/v1/voices",
        files={"file": ("sample", content or make_audio())},
        data={"name": name, "consent": consent},
    )


def test_voice_lifecycle(client, tmp_path):
    assert client.get("/v1/voices").json() == {"voices": []}
    assert post(client, make_audio(format="OGG")).status_code == 201
    assert client.get("/v1/voices").json() == {"voices": ["mi_voz"]}
    info = sf.info(tmp_path / "mi_voz.wav")
    assert (info.samplerate, info.channels, info.format) == (24000, 1, "WAV")
    assert client.delete("/v1/voices/mi_voz").status_code == 204
    assert client.get("/v1/voices").json() == {"voices": []}
    assert client.delete("/v1/voices/mi_voz").status_code == 404


def test_voice_audio(client):
    assert client.get("/v1/voices/mi_voz/audio").status_code == 404
    post(client)
    response = client.get("/v1/voices/mi_voz/audio")
    assert response.status_code == 200
    assert response.content[:4] == b"RIFF"
    assert response.headers["cache-control"] == "no-store"
    assert client.get("/v1/voices/..%2Fsecret/audio").status_code in (404, 422)


def test_leading_silence_is_removed(client, tmp_path):
    assert post(client, make_audio(silence=3)).status_code == 201
    assert sf.info(tmp_path / "mi_voz.wav").duration == pytest.approx(6, abs=0.2)


def test_existing_voice_is_not_overwritten(client, tmp_path):
    (tmp_path / "mi_voz.m4a").write_bytes(b"original")
    assert post(client).status_code == 409
    assert [p.name for p in tmp_path.iterdir()] == ["mi_voz.m4a"]


@pytest.mark.parametrize(
    "arguments",
    [
        {"content": b"not audio"},
        {"content": make_audio(seconds=2)},
        {"content": make_audio(level=0.001)},
        {"consent": "false"},
        {"name": "../escape"},
        {"name": ""},
    ],
)
def test_invalid_samples_return_422(client, tmp_path, arguments):
    assert post(client, **arguments).status_code == 422
    assert list(tmp_path.iterdir()) == []


def test_large_file_returns_413(client, monkeypatch):
    monkeypatch.setattr(main, "MAX_UPLOAD_BYTES", 10)
    assert post(client).status_code == 413
