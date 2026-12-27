import io
import threading
from contextlib import asynccontextmanager
from typing import Annotated, Literal

import soundfile as sf
from fastapi import FastAPI, File, Form, HTTPException, Response, UploadFile
from fastapi import Path as PathParam
from fastapi.responses import FileResponse, JSONResponse
from pydantic import BaseModel, Field, StringConstraints

from .config import Settings
from .engine import ChatterboxEngine, InvalidVoiceError
from .voices import (
    VOICE_NAME_PATTERN,
    InvalidSampleError,
    VoiceExistsError,
    delete_voice,
    find_voice,
    list_voices,
    save_voice,
)

MAX_UPLOAD_BYTES = 25 * 1024 * 1024


class SynthesizeRequest(BaseModel):
    # The model stops at 1000 speech tokens (~40 s), so long texts must be split.
    text: Annotated[
        str, StringConstraints(strip_whitespace=True, min_length=1, max_length=300)
    ]
    # File name in the voices directory, without extension. Omit it to use the
    # voice bundled with the model.
    voice: Annotated[str, Field(pattern=VOICE_NAME_PATTERN)] | None = None
    language: Literal["en", "es"] = "en"
    exaggeration: Annotated[float, Field(ge=0.0, le=2.0)] = 0.5
    cfg_weight: Annotated[float, Field(ge=0.0, le=1.0)] = 0.5


def create_app(engine=None, settings: Settings | None = None) -> FastAPI:
    settings = settings or Settings()
    engine = engine or ChatterboxEngine(settings)

    @asynccontextmanager
    async def lifespan(_: FastAPI):
        # Load in the background: the first start downloads several GB and
        # /health must keep answering meanwhile.
        threading.Thread(target=engine.load, daemon=True).start()
        yield

    app = FastAPI(title="Voice Translate in Real Time - TTS", lifespan=lifespan)

    @app.get("/health")
    def health():
        return JSONResponse(
            status_code=200 if engine.ready else 503,
            content={
                "status": engine.status,
                "device": settings.device,
                "model": settings.model,
                "vram_peak_mb": engine.vram_peak_mb(),
            },
        )

    @app.post(
        "/v1/synthesize",
        response_class=Response,
        responses={200: {"content": {"audio/wav": {}}}},
    )
    def synthesize(request: SynthesizeRequest):
        if not engine.ready:
            raise HTTPException(503, f"Model is not ready (status: {engine.status})")

        voice_path = None
        if request.voice is not None:
            voice_path = find_voice(settings.voices_dir, request.voice)
            if voice_path is None:
                raise HTTPException(404, f"Voice '{request.voice}' not found")

        try:
            result = engine.synthesize(
                text=request.text,
                language=request.language,
                voice_path=voice_path,
                exaggeration=request.exaggeration,
                cfg_weight=request.cfg_weight,
            )
        except InvalidVoiceError:
            raise HTTPException(
                422, f"Voice '{request.voice}' is not a usable audio file"
            ) from None

        buffer = io.BytesIO()
        sf.write(
            buffer, result.samples, result.sample_rate, format="WAV", subtype="PCM_16"
        )
        return Response(
            buffer.getvalue(),
            media_type="audio/wav",
            headers={
                "X-Generation-Seconds": f"{result.generation_seconds:.3f}",
                "X-Audio-Seconds": f"{result.audio_seconds:.3f}",
            },
        )

    @app.get("/v1/voices")
    def get_voices():
        return {"voices": list_voices(settings.voices_dir)}

    @app.post("/v1/voices", status_code=201)
    def post_voice(
        name: Annotated[str, Form(pattern=VOICE_NAME_PATTERN)],
        consent: Annotated[
            bool, Form(description="The speaker agreed to have their voice cloned")
        ],
        file: Annotated[UploadFile, File()],
    ):
        if not consent:
            raise HTTPException(422, "The consent of the speaker is required")
        if file.size > MAX_UPLOAD_BYTES:
            raise HTTPException(413, "Audio file is larger than 25 MB")
        try:
            save_voice(settings.voices_dir, name, file.file)
        except VoiceExistsError:
            raise HTTPException(409, f"Voice '{name}' already exists") from None
        except InvalidSampleError as exc:
            raise HTTPException(422, str(exc)) from None
        return {"name": name}

    @app.get("/v1/voices/{name}/audio", response_class=FileResponse)
    def get_voice_audio(name: Annotated[str, PathParam(pattern=VOICE_NAME_PATTERN)]):
        path = find_voice(settings.voices_dir, name)
        if path is None:
            raise HTTPException(404, f"Voice '{name}' not found")
        # A deleted voice must not stay in the browser cache.
        return FileResponse(path, headers={"Cache-Control": "no-store"})

    @app.delete("/v1/voices/{name}", status_code=204)
    def remove_voice(name: Annotated[str, PathParam(pattern=VOICE_NAME_PATTERN)]):
        if not delete_voice(settings.voices_dir, name):
            raise HTTPException(404, f"Voice '{name}' not found")

    return app


app = create_app()
