import logging
import threading
import time
from dataclasses import dataclass
from pathlib import Path

import numpy as np

from .config import Settings

logger = logging.getLogger("uvicorn.error")

# With very short texts the model sometimes repeats them ("Hello. Hello.") or
# keeps talking. It shows in the duration, so those are generated again.
SHORT_TEXT_CHARS = 40
MAX_ATTEMPTS = 3


def longest_expected_seconds(text: str) -> float:
    return 0.8 + 0.08 * len(text)


class InvalidVoiceError(Exception):
    """The reference audio exists but cannot be used."""


@dataclass
class Synthesis:
    samples: np.ndarray
    sample_rate: int
    generation_seconds: float

    @property
    def audio_seconds(self) -> float:
        return len(self.samples) / self.sample_rate


class ChatterboxEngine:
    def __init__(self, settings: Settings):
        self.settings = settings
        self.status = "loading"
        self._model = None
        self._default_conds = None
        # Last voice used: (path, modification time, size) and its conditionals.
        self._voice_key = None
        self._voice_conds = None
        # The model stores the active voice as instance state, so only one
        # synthesis may run at a time.
        self._lock = threading.Lock()

    @property
    def ready(self) -> bool:
        return self.status == "ready"

    def load(self) -> None:
        try:
            # Imported here so the API can be tested without loading torch.
            import torch
            from chatterbox.mtl_tts import ChatterboxMultilingualTTS

            if self.settings.device == "cuda" and not torch.cuda.is_available():
                raise RuntimeError("TTS_DEVICE=cuda but no CUDA GPU is available")

            started = time.perf_counter()
            self._model = ChatterboxMultilingualTTS.from_pretrained(
                device=self.settings.device, t3_model=self.settings.model
            )
            self._default_conds = self._model.conds
            # The first synthesis is several seconds slower, so do it before the
            # service reports that it is ready.
            self._model.generate("Warming up.", language_id="en")
            self.status = "ready"
            logger.info("Model loaded in %.1fs", time.perf_counter() - started)
        except Exception:
            self.status = "error"
            logger.exception("Could not load the model")

    def vram_peak_mb(self) -> int | None:
        if not self.ready or self.settings.device != "cuda":
            return None
        import torch

        return round(torch.cuda.max_memory_reserved() / 1024**2)

    def synthesize(
        self,
        text: str,
        language: str,
        voice_path: Path | None,
        exaggeration: float,
        cfg_weight: float,
    ) -> Synthesis:
        with self._lock:
            started = time.perf_counter()
            if voice_path is None:
                self._model.conds = self._default_conds
            else:
                self._use_voice(voice_path, exaggeration)

            samples = None
            for _ in range(MAX_ATTEMPTS if len(text) <= SHORT_TEXT_CHARS else 1):
                audio = self._model.generate(
                    text,
                    language_id=language,
                    exaggeration=exaggeration,
                    cfg_weight=cfg_weight,
                )
                attempt = audio.squeeze(0).cpu().numpy()
                if samples is None or len(attempt) < len(samples):
                    samples = attempt
                if len(samples) / self._model.sr <= longest_expected_seconds(text):
                    break
            return Synthesis(
                samples=samples,
                sample_rate=self._model.sr,
                generation_seconds=time.perf_counter() - started,
            )

    def _use_voice(self, path: Path, exaggeration: float) -> None:
        """Activate a voice, reusing it when it was also the previous one."""
        try:
            stat = path.stat()
            key = (path, stat.st_mtime_ns, stat.st_size)
            if key != self._voice_key:
                self._model.prepare_conditionals(str(path), exaggeration=exaggeration)
                self._voice_key, self._voice_conds = key, self._model.conds
        except Exception as exc:
            logger.exception("Could not process the reference audio")
            raise InvalidVoiceError(path.name) from exc
        self._model.conds = self._voice_conds
