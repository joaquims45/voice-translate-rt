import logging
import threading
import time
from dataclasses import dataclass
from pathlib import Path
from typing import BinaryIO

from .config import Settings

logger = logging.getLogger("uvicorn.error")

SAMPLE_RATE = 16000


class InvalidAudioError(Exception):
    """The uploaded file cannot be decoded as audio."""


def load_glossary(path: Path) -> str | None:
    """Read one term per line, skipping comments, as a Whisper hotwords string."""
    try:
        lines = path.read_text(encoding="utf-8-sig").splitlines()
    except FileNotFoundError:
        return None
    terms = [t for line in lines if (t := line.strip()) and not t.startswith("#")]
    return ", ".join(terms) or None


@dataclass
class Segment:
    start: float
    end: float
    text: str


@dataclass
class Transcription:
    text: str
    segments: list[Segment]
    audio_seconds: float
    processing_seconds: float


class WhisperEngine:
    def __init__(self, settings: Settings):
        self.settings = settings
        self.status = "loading"
        self._model = None
        # One transcription at a time keeps GPU memory use predictable.
        self._lock = threading.Lock()

    @property
    def ready(self) -> bool:
        return self.status == "ready"

    def load(self) -> None:
        try:
            # Imported here so the API can be tested without loading the model.
            import numpy as np
            from faster_whisper import WhisperModel

            started = time.perf_counter()
            self._model = WhisperModel(
                self.settings.model,
                device=self.settings.device,
                compute_type=self.settings.compute_type,
            )
            # Missing CUDA libraries only fail on first use, so run once now.
            segments, _ = self._model.transcribe(
                np.zeros(SAMPLE_RATE, dtype=np.float32), language="es"
            )
            list(segments)
            self.status = "ready"
            logger.info("Model loaded in %.1fs", time.perf_counter() - started)
        except Exception:
            self.status = "error"
            logger.exception("Could not load the model")

    def transcribe(self, audio: BinaryIO, language: str) -> Transcription:
        from faster_whisper.audio import decode_audio

        started = time.perf_counter()
        try:
            samples = decode_audio(audio, sampling_rate=SAMPLE_RATE)
        except Exception as exc:
            logger.warning("Could not decode the uploaded audio: %s", exc)
            raise InvalidAudioError from exc
        if len(samples) == 0:
            raise InvalidAudioError

        with self._lock:
            # Whisper invents sentences ("Gracias por ver el video") when a
            # 30-second window holds mostly silence. Removing pauses longer than
            # 0.5 s (the default is 2 s) avoids most of those windows.
            raw_segments, _ = self._model.transcribe(
                samples,
                language=language,
                vad_filter=True,
                vad_parameters={"min_silence_duration_ms": 500, "speech_pad_ms": 200},
                condition_on_previous_text=False,
                # Read every time so edits apply without a restart.
                hotwords=load_glossary(self.settings.glossary),
            )
            segments = [
                Segment(round(s.start, 2), round(s.end, 2), s.text.strip())
                for s in raw_segments
            ]
        return Transcription(
            text=" ".join(s.text for s in segments),
            segments=segments,
            audio_seconds=round(len(samples) / SAMPLE_RATE, 3),
            processing_seconds=round(time.perf_counter() - started, 3),
        )
