import io
import threading
from contextlib import asynccontextmanager
from pathlib import Path
from typing import Annotated, Literal

import soundfile as sf
from fastapi import FastAPI, HTTPException, Response
from fastapi.responses import JSONResponse
from pydantic import BaseModel, Field, StringConstraints

from .config import Settings
from .engine import ChatterboxEngine, InvalidVoiceError

VOICE_EXTENSIONS = (".wav", ".flac", ".mp3", ".m4a")


class SynthesizeRequest(BaseModel):
    # The model stops at 1000 speech tokens (~40 s), so long texts must be split.
    text: Annotated[
        str, StringConstraints(strip_whitespace=True, min_length=1, max_length=300)
    ]
    # File name in the voices directory, without extension. Omit it to use the
    # voice bundled with the model. The pattern also prevents path traversal.
    voice: Annotated[str, Field(pattern=r"^[A-Za-z0-9_-]{1,64}$")] | None = None
    language: Literal["en", "es"] = "en"
    exaggeration: Annotated[float, Field(ge=0.0, le=2.0)] = 0.5
    cfg_weight: Annotated[float, Field(ge=0.0, le=1.0)] = 0.5


def find_voice(voices_dir: Path, name: str) -> Path | None:
    for extension in VOICE_EXTENSIONS:
        path = voices_dir / f"{name}{extension}"
        if path.is_file():
            return path
    return None


def create_app(engine=None, settings: Settings | None = None) -> FastAPI:
    settings = settings or Settings()
    engine = engine or ChatterboxEngine(settings)

    @asynccontextmanager
    async def lifespan(_: FastAPI):
        # Load in the background: the first start downloads several GB and
        # /health must keep answering meanwhile.
        threading.Thread(target=engine.load, daemon=True).start()
        yield

    app = FastAPI(title="VOXERA TTS", lifespan=lifespan)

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

    return app


app = create_app()
