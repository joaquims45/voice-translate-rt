from contextlib import asynccontextmanager
from typing import Annotated

from fastapi import FastAPI
from pydantic import BaseModel, StringConstraints

from .config import Settings
from .engine import OpusEngine, Translation


class TranslateRequest(BaseModel):
    text: Annotated[
        str, StringConstraints(strip_whitespace=True, min_length=1, max_length=5000)
    ]


def create_app(engine_factory=None) -> FastAPI:
    engine_factory = engine_factory or (lambda: OpusEngine(Settings()))

    @asynccontextmanager
    async def lifespan(app: FastAPI):
        # The model is part of the image and loads in moments, so the service
        # simply starts answering once it is ready.
        app.state.engine = engine_factory()
        yield

    app = FastAPI(title="VOXERA Translate", lifespan=lifespan)

    @app.get("/health")
    def health():
        return {"status": "ready"}

    @app.post("/v1/translate")
    def translate(request: TranslateRequest) -> Translation:
        return app.state.engine.translate(request.text)

    return app


app = create_app()
