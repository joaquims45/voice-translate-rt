import asyncio
import base64
import time
from contextlib import asynccontextmanager
from typing import Annotated

import httpx
from fastapi import FastAPI, File, Form, HTTPException, UploadFile
from fastapi.responses import JSONResponse
from pydantic import BaseModel

from .audio import join_wavs
from .config import Settings
from .text import split_text


class Timings(BaseModel):
    transcribe: float
    translate: float
    synthesize: float
    total: float


class SpeechTranslation(BaseModel):
    source_text: str
    translated_text: str
    source_audio_seconds: float
    audio_seconds: float
    timings: Timings
    audio_base64: str


async def call(
    client: httpx.AsyncClient, service: str, url: str, **kwargs
) -> httpx.Response:
    """POST to a service and turn its failures into clear API errors."""
    try:
        response = await client.post(url, **kwargs)
    except httpx.TimeoutException:
        raise HTTPException(504, f"The {service} service timed out") from None
    except httpx.TransportError:
        raise HTTPException(503, f"The {service} service is unreachable") from None

    if response.is_success:
        return response
    if response.status_code >= 500 and response.status_code != 503:
        raise HTTPException(502, f"The {service} service failed")
    # Client errors (unknown voice, unusable audio...) and "still loading" are
    # meaningful to the caller, so they pass through.
    try:
        detail = response.json()["detail"]
    except (ValueError, KeyError, TypeError):
        detail = "unexpected response"
    raise HTTPException(response.status_code, {"service": service, "error": detail})


def create_app(
    settings: Settings | None = None,
    transport: httpx.AsyncBaseTransport | None = None,
) -> FastAPI:
    settings = settings or Settings()

    @asynccontextmanager
    async def lifespan(app: FastAPI):
        timeout = httpx.Timeout(300, connect=5)
        async with httpx.AsyncClient(timeout=timeout, transport=transport) as client:
            app.state.client = client
            yield

    app = FastAPI(title="Voice Translate in Real Time - Pipeline", lifespan=lifespan)

    @app.get("/health")
    async def health():
        async def status(url: str) -> str:
            try:
                response = await app.state.client.get(f"{url}/health", timeout=3)
                return response.json()["status"]
            except (httpx.HTTPError, ValueError, KeyError):
                return "unreachable"

        names = ("stt", "translate", "tts")
        urls = (settings.stt_url, settings.translate_url, settings.tts_url)
        services = dict(zip(names, await asyncio.gather(*map(status, urls))))
        ready = all(s == "ready" for s in services.values())
        return JSONResponse(
            status_code=200 if ready else 503,
            content={"status": "ready" if ready else "waiting", "services": services},
        )

    @app.post("/v1/speech-translate")
    async def speech_translate(
        file: Annotated[UploadFile, File(description="Spanish speech, up to 25 MB")],
        voice: Annotated[str | None, Form()] = None,
        # 0 reduces the Spanish accent carried over from the reference voice.
        cfg_weight: Annotated[float, Form(ge=0.0, le=1.0)] = 0.0,
    ) -> SpeechTranslation:
        client = app.state.client
        started = time.perf_counter()

        response = await call(
            client,
            "stt",
            f"{settings.stt_url}/v1/transcribe",
            files={"file": (file.filename or "audio", file.file)},
            data={"language": "es"},
        )
        transcription = response.json()
        transcribed = time.perf_counter()
        if not transcription["text"]:
            raise HTTPException(422, "No speech was detected in the audio")

        response = await call(
            client,
            "translate",
            f"{settings.translate_url}/v1/translate",
            json={"text": transcription["text"]},
        )
        translated_text = response.json()["text"]
        translated = time.perf_counter()

        wavs = []
        for chunk in split_text(translated_text):
            response = await call(
                client,
                "tts",
                f"{settings.tts_url}/v1/synthesize",
                json={
                    "text": chunk,
                    "voice": voice or None,
                    "language": "en",
                    "cfg_weight": cfg_weight,
                },
            )
            wavs.append(response.content)
        if not wavs:
            raise HTTPException(502, "The translate service returned no text")
        audio, audio_seconds = join_wavs(wavs)
        finished = time.perf_counter()

        return SpeechTranslation(
            source_text=transcription["text"],
            translated_text=translated_text,
            source_audio_seconds=transcription["audio_seconds"],
            audio_seconds=round(audio_seconds, 3),
            timings=Timings(
                transcribe=round(transcribed - started, 3),
                translate=round(translated - transcribed, 3),
                synthesize=round(finished - translated, 3),
                total=round(finished - started, 3),
            ),
            audio_base64=base64.b64encode(audio).decode(),
        )

    return app


app = create_app()
