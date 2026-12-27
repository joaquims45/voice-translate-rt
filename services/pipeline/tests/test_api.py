import base64
import json

import httpx
import pytest
from fastapi.testclient import TestClient

from app.config import Settings
from app.main import create_app

from .test_units import make_wav


PEOPLE = {
    "segments": [
        {"start": 0.0, "end": 1.0, "speaker": 0},
        {"start": 1.0, "end": 2.0, "speaker": 1},
    ],
    "speakers": [
        {"embedding": [1.0, 0.0], "seconds": 1.0},
        {"embedding": [0.0, 1.0], "seconds": 1.0},
    ],
}
MEETING_WORDS = [
    {"start": 0.1, "end": 0.8, "text": "Ready?"},
    {"start": 1.1, "end": 1.8, "text": "Yes."},
]


class FakeServices:
    """Answers for the three services; tests override single responses."""

    def __init__(self):
        self.overrides = {}
        self.synthesized = []
        self.checked = 0
        self.check_fails = False
        self.heard = [{"start": 0.0, "end": 0.9, "text": "Hello."}]

    def __call__(self, request: httpx.Request) -> httpx.Response:
        host = request.url.host
        override = self.overrides.get(host)
        if isinstance(override, Exception):
            raise override
        if override is not None:
            return override
        if request.url.path == "/health":
            return httpx.Response(200, json={"status": "ready"})
        if host == "speakers":
            return httpx.Response(200, json=PEOPLE)
        if host == "stt" and b"phrase.wav" in request.content:
            return httpx.Response(200, json={"words": MEETING_WORDS})
        if host == "stt" and b"generated.wav" in request.content:
            self.checked += 1
            if self.check_fails:
                return httpx.Response(500)
            return httpx.Response(200, json={"text": "", "words": self.heard})
        if host == "stt":
            return httpx.Response(200, json={"text": "Hola.", "audio_seconds": 1.0})
        if host == "translate":
            body = json.loads(request.content)
            if body["source"] == "en":
                return httpx.Response(200, json={"text": f"es:{body['text']}"})
            assert body == {"text": "Hola.", "source": "es"}
            return httpx.Response(200, json={"text": "Hello."})
        self.synthesized.append(json.loads(request.content))
        return httpx.Response(200, content=make_wav(24000))


@pytest.fixture
def services():
    return FakeServices()


@pytest.fixture
def client(services):
    settings = Settings(
        "http://stt", "http://translate", "http://speakers", "http://tts"
    )
    with TestClient(create_app(settings, httpx.MockTransport(services))) as client:
        yield client


def post(client, path="/v1/speech-translate", **data):
    return client.post(
        path, files={"file": ("a.wav", b"audio")}, data=data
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
        {"text": "Hello.", "voice": "mi_voz", "language": "en", "cfg_weight": 0.5}
    ]


def test_long_text_is_synthesized_in_chunks(client, services):
    text = " ".join(["This is one sentence of the text."] * 20)
    services.overrides["translate"] = httpx.Response(200, json={"text": text})
    response = post(client)
    assert response.status_code == 200
    assert len(services.synthesized) == 20
    assert response.json()["audio_seconds"] == pytest.approx(20 + 19 * 0.15)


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


def stream(client, **data):
    response = post(client, "/v1/speech-translate/stream", **data)
    return response, [json.loads(line) for line in response.text.splitlines()]


def test_stream_sends_one_audio_per_sentence(client, services):
    text = "This is the first sentence. This is the second sentence."
    services.overrides["translate"] = httpx.Response(200, json={"text": text})
    response, events = stream(client, voice="mi_voz")
    assert response.status_code == 200
    assert [e["type"] for e in events] == [
        "transcription", "translation", "audio", "audio", "done"
    ]
    assert events[0]["text"] == "Hola."
    assert events[1]["text"] == text
    assert base64.b64decode(events[2]["audio_base64"])[:4] == b"RIFF"
    assert [s["voice"] for s in services.synthesized] == ["mi_voz", "mi_voz"]
    # Only very short texts get a higher value.
    assert [s["cfg_weight"] for s in services.synthesized] == [0.0, 0.0]


def test_stream_transcription_failure_has_http_status(client, services):
    services.overrides["stt"] = httpx.Response(
        200, json={"text": "", "audio_seconds": 1.0}
    )
    assert stream(client)[0].status_code == 422


def test_stream_reports_later_failures_as_event(client, services):
    services.overrides["tts"] = httpx.Response(404, json={"detail": "Voice not found"})
    response, events = stream(client)
    assert response.status_code == 200
    assert [e["type"] for e in events] == ["transcription", "translation", "error"]
    assert events[-1]["status"] == 404
    assert events[-1]["detail"] == {"service": "tts", "error": "Voice not found"}


def test_repeated_short_text_is_trimmed(client, services):
    services.heard = [
        {"start": 0.0, "end": 0.4, "text": "Hello,"},
        {"start": 0.5, "end": 0.9, "text": "hello."},
    ]
    assert post(client).json()["audio_seconds"] < 0.7


def test_audio_is_kept_when_it_cannot_be_checked(client, services):
    services.check_fails = True
    response = post(client)
    assert response.status_code == 200
    assert response.json()["audio_seconds"] == 1.0


def test_long_texts_are_not_checked(client, services):
    text = "This sentence is long enough not to need any checking."
    services.overrides["translate"] = httpx.Response(200, json={"text": text})
    assert post(client).status_code == 200
    assert services.checked == 0


def test_audio_without_words_is_generated_once_more(client, services):
    services.heard = []
    assert post(client).status_code == 200
    assert len(services.synthesized) == 2


def test_meeting_translation_by_speaker(client):
    response = post(client, "/v1/meeting-translate")
    assert response.status_code == 200
    body = response.json()
    assert [(s["speaker"], s["translated_text"]) for s in body["segments"]] == [
        (0, "es:Ready?"),
        (1, "es:Yes."),
    ]
    assert body["speakers"] == PEOPLE["speakers"]


def test_meeting_without_identification(client, services):
    whole = [(None, "Ready? Yes.")]

    def translated(**data):
        body = post(client, "/v1/meeting-translate", **data).json()
        assert body["speakers"] == []
        return [(s["speaker"], s["source_text"]) for s in body["segments"]]

    assert translated(identify="false") == whole
    # The subtitles keep working if that service is down.
    services.overrides["speakers"] = httpx.ConnectError("down")
    assert translated() == whole


def test_meeting_silence_is_not_an_error(client, services):
    services.overrides["stt"] = httpx.Response(200, json={"words": []})
    response = post(client, "/v1/meeting-translate")
    assert response.status_code == 200
    assert response.json()["segments"] == []
