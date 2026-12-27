from contextlib import asynccontextmanager
from typing import Annotated

from fastapi import FastAPI, File, HTTPException, UploadFile

from .config import Settings
from .engine import Diarization, InvalidAudioError, SpeakerEngine

MAX_UPLOAD_BYTES = 5 * 1024 * 1024


def create_app(engine_factory=None) -> FastAPI:
    engine_factory = engine_factory or (lambda: SpeakerEngine(Settings()))

    @asynccontextmanager
    async def lifespan(app: FastAPI):
        # The models are part of the image and load in moments.
        app.state.engine = engine_factory()
        yield

    app = FastAPI(title="Voice Translate in Real Time - Speakers", lifespan=lifespan)

    @app.get("/health")
    def health():
        return {"status": "ready"}

    @app.post("/v1/diarize")
    def diarize(
        file: Annotated[UploadFile, File(description="Mono WAV at 16 kHz")],
    ) -> Diarization:
        """Who speaks when, with a description of each voice. Nothing is stored."""
        if file.size > MAX_UPLOAD_BYTES:
            raise HTTPException(413, "Audio file is larger than 5 MB")
        try:
            return app.state.engine.diarize(file.file)
        except InvalidAudioError:
            raise HTTPException(422, "The audio must be a mono WAV at 16 kHz") from None

    return app


app = create_app()
