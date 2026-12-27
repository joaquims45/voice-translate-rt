import logging
import re
import threading
import time
from dataclasses import dataclass
from pathlib import Path
from typing import BinaryIO

from .config import Settings

logger = logging.getLogger("uvicorn.error")

SAMPLE_RATE = 16000

# Audio is only transcribed if it has this much clear speech. Whisper never
# answers "nothing": given breathing or background noise, it invents a sentence.
MIN_SPEECH_SECONDS = 0.25
SPEECH_PROBABILITY = 0.7
VAD_WINDOW = 512

# Sentences from the video subtitles Whisper was trained with. They are what it
# usually invents, and nobody says them in a conversation.
INVENTED = re.compile(
    r"gracias por ver( el| este)? v[ií]deo"
    r"|subt[ií]tulos (realizados )?por"
    r"|amara\.org"
    r"|suscr[ií]b[ae]te al canal"
    r"|thanks? (you )?for watching",
    re.IGNORECASE,
)


class InvalidAudioError(Exception):
    """The uploaded file cannot be decoded as audio."""


def load_glossary(path: Path) -> str | None:
    """Read one term per line, skipping comments, as a comma-separated list."""
    try:
        lines = path.read_text(encoding="utf-8-sig").splitlines()
    except FileNotFoundError:
        return None
    terms = [t for line in lines if (t := line.strip()) and not t.startswith("#")]
    return ", ".join(terms) or None


def build_prompt(glossary: str | None, language: str) -> str | None:
    """Present the glossary inside a sentence in the language being spoken.

    A bare list of English terms makes Whisper hear unclear Spanish as English:
    "Soy desarrollador fullstack" became "So it is a roll out of full stack".
    """
    if glossary is None:
        return None
    if language == "es":
        return f"Hola, esta es una charla en español sobre software. Hablamos de {glossary}."
    return f"Hello, this is a conversation about software. We talk about {glossary}."


def speech_seconds(probabilities) -> float:
    windows = sum(p > SPEECH_PROBABILITY for p in probabilities)
    return windows * VAD_WINDOW / SAMPLE_RATE


@dataclass
class Segment:
    start: float
    end: float
    text: str


@dataclass
class Word:
    start: float
    end: float
    text: str


@dataclass
class Transcription:
    text: str
    segments: list[Segment]
    audio_seconds: float
    processing_seconds: float
    words: list[Word] | None = None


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

    def transcribe(
        self, audio: BinaryIO, language: str, words: bool = False
    ) -> Transcription:
        from faster_whisper.audio import decode_audio

        started = time.perf_counter()
        try:
            samples = decode_audio(audio, sampling_rate=SAMPLE_RATE)
        except Exception as exc:
            logger.warning("Could not decode the uploaded audio: %s", exc)
            raise InvalidAudioError from exc
        if len(samples) == 0:
            raise InvalidAudioError

        audio_seconds = round(len(samples) / SAMPLE_RATE, 3)
        if not self._has_speech(samples):
            elapsed = round(time.perf_counter() - started, 3)
            return Transcription(
                "", [], audio_seconds, elapsed, words=[] if words else None
            )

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
                # When checking generated speech, hints would hide its mistakes.
                initial_prompt=None
                if words
                else build_prompt(load_glossary(self.settings.glossary), language),
                word_timestamps=words,
            )
            kept = [s for s in raw_segments if not INVENTED.search(s.text)]
        segments = [
            Segment(round(s.start, 2), round(s.end, 2), s.text.strip()) for s in kept
        ]
        word_list = None
        if words:
            word_list = [
                Word(round(w.start, 2), round(w.end, 2), w.word.strip())
                for s in kept
                for w in s.words
            ]
        return Transcription(
            text=" ".join(s.text for s in segments),
            segments=segments,
            audio_seconds=audio_seconds,
            processing_seconds=round(time.perf_counter() - started, 3),
            words=word_list,
        )

    def _has_speech(self, samples) -> bool:
        import numpy as np
        from faster_whisper.vad import get_vad_model

        padded = np.pad(samples, (0, -len(samples) % VAD_WINDOW))
        probabilities = np.asarray(get_vad_model()(padded)).reshape(-1)
        return speech_seconds(probabilities) >= MIN_SPEECH_SECONDS
