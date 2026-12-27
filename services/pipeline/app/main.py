import asyncio
import base64
import json
import logging
import time
from collections.abc import AsyncIterator
from contextlib import asynccontextmanager
from typing import Annotated

import httpx
from fastapi import FastAPI, File, Form, HTTPException, UploadFile
from fastapi.responses import JSONResponse, StreamingResponse
from pydantic import BaseModel

from .audio import join_wavs
from .config import Settings
from .meeting import split_by_speaker
from .text import MIN_CHUNK_CHARS, split_text
from .trim import MAX_CHARS as MAX_CHECKED_CHARS
from .trim import trim_extra_speech

logger = logging.getLogger("uvicorn.error")

# With less guidance than this, the voice model often repeats very short texts
# ("Hello. Hello."). Accent matters little in them.
SHORT_TEXT_CFG_WEIGHT = 0.5

SpeechFile = Annotated[UploadFile, File(description="Spanish speech, up to 25 MB")]
Voice = Annotated[str | None, Form()]
# 0 reduces the Spanish accent carried over from the reference voice.
CfgWeight = Annotated[float, Form(ge=0.0, le=1.0)]


class Timings(BaseModel):
    transcribe: float
    translate: float
    synthesize: float
    total: float


class MeetingSegment(BaseModel):
    start: float
    end: float
    # Position in `speakers`, or null if the voice could not be identified.
    speaker: int | None
    source_text: str
    translated_text: str


class MeetingSpeaker(BaseModel):
    embedding: list[float]
    seconds: float


class MeetingTranslation(BaseModel):
    segments: list[MeetingSegment]
    speakers: list[MeetingSpeaker]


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

    async def transcribe(file: UploadFile) -> dict:
        response = await call(
            app.state.client,
            "stt",
            f"{settings.stt_url}/v1/transcribe",
            files={"file": (file.filename or "audio", file.file)},
            data={"language": "es"},
        )
        transcription = response.json()
        if not transcription["text"]:
            raise HTTPException(422, "No speech was detected in the audio")
        return transcription

    async def translate(text: str, source: str = "es") -> str:
        response = await call(
            app.state.client,
            "translate",
            f"{settings.translate_url}/v1/translate",
            json={"text": text, "source": source},
        )
        translated = response.json()["text"]
        if not translated.strip():
            raise HTTPException(502, "The translate service returned no text")
        return translated

    async def diarize(audio: bytes) -> dict:
        try:
            response = await call(
                app.state.client,
                "speakers",
                f"{settings.speakers_url}/v1/diarize",
                files={"file": ("phrase.wav", audio)},
            )
        except HTTPException as exc:
            # Subtitles without names are better than none.
            logger.warning("Could not identify the speakers: %s", exc.detail)
            return {"segments": [], "speakers": []}
        return response.json()

    async def words_heard(wav: bytes) -> list[dict]:
        response = await call(
            app.state.client,
            "stt",
            f"{settings.stt_url}/v1/transcribe",
            files={"file": ("generated.wav", wav)},
            data={"language": "en", "words": "true"},
        )
        return response.json()["words"]

    async def synthesize_chunk(
        text: str, voice: str | None, cfg_weight: float
    ) -> bytes:
        response = await call(
            app.state.client,
            "tts",
            f"{settings.tts_url}/v1/synthesize",
            json={
                "text": text,
                "voice": voice or None,
                "language": "en",
                "cfg_weight": cfg_weight,
            },
        )
        return response.content

    async def synthesize_short(
        text: str, voice: str | None, cfg_weight: float
    ) -> bytes:
        """Listen to the result, since the voice model often fails here."""
        if len(text) < MIN_CHUNK_CHARS:
            cfg_weight = max(cfg_weight, SHORT_TEXT_CFG_WEIGHT)
        wav = await synthesize_chunk(text, voice, cfg_weight)
        try:
            words = await words_heard(wav)
            if not words:
                # Only noise came out. Rare enough for one more attempt to do.
                wav = await synthesize_chunk(text, voice, cfg_weight)
                words = await words_heard(wav)
        except HTTPException as exc:
            # Imperfect audio is better than none.
            logger.warning("Could not check the generated audio: %s", exc.detail)
            return wav
        return trim_extra_speech(wav, text, words)

    async def synthesize(
        text: str, voice: str | None, cfg_weight: float
    ) -> AsyncIterator[bytes]:
        """Yield one WAV file per sentence, as soon as each one is ready."""
        for chunk in split_text(text):
            short = len(chunk) <= MAX_CHECKED_CHARS
            generate = synthesize_short if short else synthesize_chunk
            yield await generate(chunk, voice, cfg_weight)

    @app.post("/v1/speech-translate")
    async def speech_translate(
        file: SpeechFile, voice: Voice = None, cfg_weight: CfgWeight = 0.0
    ) -> SpeechTranslation:
        started = time.perf_counter()
        transcription = await transcribe(file)
        transcribed = time.perf_counter()
        translated_text = await translate(transcription["text"])
        translated = time.perf_counter()
        wavs = [wav async for wav in synthesize(translated_text, voice, cfg_weight)]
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

    @app.post(
        "/v1/speech-translate/stream",
        response_class=StreamingResponse,
        responses={200: {"content": {"application/x-ndjson": {}}}},
    )
    async def speech_translate_stream(
        file: SpeechFile, voice: Voice = None, cfg_weight: CfgWeight = 0.0
    ):
        """Same translation, sent as one JSON event per line as it progresses.

        Events: `transcription`, `translation`, one `audio` per sentence and
        `done`; or `error` if something fails midway. `seconds` counts from the
        start of the request.
        """
        started = time.perf_counter()
        # Done before answering, so its failures still get a proper HTTP status.
        transcription = await transcribe(file)

        def event(type: str, **data) -> str:
            seconds = round(time.perf_counter() - started, 3)
            return json.dumps({"type": type, "seconds": seconds, **data}) + "\n"

        async def events() -> AsyncIterator[str]:
            yield event("transcription", text=transcription["text"])
            try:
                translated_text = await translate(transcription["text"])
                yield event("translation", text=translated_text)
                async for wav in synthesize(translated_text, voice, cfg_weight):
                    yield event("audio", audio_base64=base64.b64encode(wav).decode())
                yield event("done")
            except HTTPException as exc:
                yield event("error", status=exc.status_code, detail=exc.detail)

        return StreamingResponse(events(), media_type="application/x-ndjson")

    @app.post("/v1/meeting-translate")
    async def meeting_translate(
        file: Annotated[
            UploadFile, File(description="English speech, as a mono WAV at 16 kHz")
        ],
        identify: Annotated[
            bool, Form(description="Tell apart the people who speak")
        ] = True,
    ) -> MeetingTranslation:
        """Translate a phrase of a meeting to Spanish, by speaker.

        Speakers are numbered from zero in each request. To recognise them from
        one phrase to the next, compare their embeddings.
        """
        audio = await file.read()

        async def no_speakers() -> dict:
            return {"segments": [], "speakers": []}

        response, people = await asyncio.gather(
            call(
                app.state.client,
                "stt",
                f"{settings.stt_url}/v1/transcribe",
                files={"file": ("phrase.wav", audio)},
                data={"language": "en", "words": "true", "glossary": "true"},
            ),
            diarize(audio) if identify else no_speakers(),
        )
        runs = split_by_speaker(response.json()["words"], people["segments"])
        segments = [
            MeetingSegment(
                start=run.words[0]["start"],
                end=run.words[-1]["end"],
                speaker=run.speaker,
                source_text=run.text,
                translated_text=await translate(run.text, "en"),
            )
            for run in runs
        ]
        return MeetingTranslation(segments=segments, speakers=people["speakers"])

    return app


app = create_app()
