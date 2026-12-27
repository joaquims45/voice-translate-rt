from contextlib import asynccontextmanager
from typing import Annotated

from fastapi import FastAPI
from pydantic import BaseModel, StringConstraints

from .config import Settings
from .engine import Source, Translation, create_engine


class TranslateRequest(BaseModel):
    text: Annotated[
        str, StringConstraints(strip_whitespace=True, min_length=1, max_length=5000)
    ]
    source: Source = "es"


def create_app(engine_factory=None) -> FastAPI:
    engine_factory = engine_factory or (lambda: create_engine(Settings()))

    @asynccontextmanager
    async def lifespan(app: FastAPI):
        # OPUS-MT is part of the image and loads in moments, so the service can
        # answer from the start, even while the LLM is still loading.
        app.state.engine = engine_factory()
        yield

    app = FastAPI(title="Voice Translate in Real Time - Translate", lifespan=lifespan)

    @app.get("/health")
    def health():
        return {
            "status": "ready",
            "preferred_engine_available": app.state.engine.available(),
        }

    @app.post("/v1/translate")
    def translate(request: TranslateRequest) -> Translation:
        return app.state.engine.translate(request.text, request.source)

    return app


app = create_app()
