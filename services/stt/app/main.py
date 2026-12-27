import threading
from contextlib import asynccontextmanager
from typing import Annotated, Literal

from fastapi import FastAPI, File, Form, HTTPException, UploadFile
from fastapi.responses import JSONResponse

from .config import Settings
from .engine import InvalidAudioError, Transcription, WhisperEngine

MAX_UPLOAD_BYTES = 25 * 1024 * 1024


def create_app(engine=None, settings: Settings | None = None) -> FastAPI:
    settings = settings or Settings()
    engine = engine or WhisperEngine(settings)

    @asynccontextmanager
    async def lifespan(_: FastAPI):
        # Load in the background so /health answers during the first download.
        threading.Thread(target=engine.load, daemon=True).start()
        yield

    app = FastAPI(title="Voice Translate in Real Time - STT", lifespan=lifespan)

    @app.get("/health")
    def health():
        return JSONResponse(
            status_code=200 if engine.ready else 503,
            content={
                "status": engine.status,
                "device": settings.device,
                "model": settings.model,
            },
        )

    @app.post("/v1/transcribe", response_model_exclude_none=True)
    def transcribe(
        file: Annotated[UploadFile, File()],
        language: Annotated[Literal["es", "en"], Form()] = "es",
        words: Annotated[
            bool, Form(description="Add the time of each word; ignores the glossary")
        ] = False,
    ) -> Transcription:
        if not engine.ready:
            raise HTTPException(503, f"Model is not ready (status: {engine.status})")
        if file.size > MAX_UPLOAD_BYTES:
            raise HTTPException(413, "Audio file is larger than 25 MB")
        try:
            return engine.transcribe(file.file, language, words)
        except InvalidAudioError:
            raise HTTPException(422, "The file is not a usable audio file") from None

    return app


app = create_app()
