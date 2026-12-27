import threading
from contextlib import asynccontextmanager
from typing import Annotated, Literal

from fastapi import FastAPI, File, Form, HTTPException, UploadFile
from fastapi.responses import JSONResponse
from pydantic import AfterValidator, BaseModel, Field, StringConstraints

from .config import Settings
from .engine import InvalidAudioError, Transcription, WhisperEngine
from .glossary import MAX_TERM_CHARS, MAX_TERMS, read_terms, write_terms

MAX_UPLOAD_BYTES = 25 * 1024 * 1024


def _not_a_comment(term: str) -> str:
    if term.startswith("#"):
        raise ValueError("A term cannot start with #")
    return term


Term = Annotated[
    str,
    StringConstraints(
        strip_whitespace=True,
        min_length=1,
        max_length=MAX_TERM_CHARS,
        pattern=r"^[^\x00-\x1f\x7f\u0085\u2028\u2029]+$",
    ),
    AfterValidator(_not_a_comment),
]


class Glossary(BaseModel):
    terms: Annotated[list[Term], Field(max_length=MAX_TERMS)]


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
            bool, Form(description="Add the time of each word")
        ] = False,
        # When checking generated speech, hints would hide its mistakes.
        glossary: Annotated[
            bool | None, Form(description="By default, only used without `words`")
        ] = None,
    ) -> Transcription:
        if not engine.ready:
            raise HTTPException(503, f"Model is not ready (status: {engine.status})")
        if file.size > MAX_UPLOAD_BYTES:
            raise HTTPException(413, "Audio file is larger than 25 MB")
        try:
            use_glossary = not words if glossary is None else glossary
            return engine.transcribe(file.file, language, words, use_glossary)
        except InvalidAudioError:
            raise HTTPException(422, "The file is not a usable audio file") from None

    @app.get("/v1/glossary")
    def get_glossary():
        return {"terms": read_terms(settings.glossary)}

    @app.put("/v1/glossary")
    def put_glossary(glossary: Glossary) -> Glossary:
        # Without repetitions, in the same order.
        terms = list(dict.fromkeys(glossary.terms))
        write_terms(settings.glossary, terms)
        return Glossary(terms=terms)

    return app


app = create_app()
