import os
from dataclasses import dataclass, field


@dataclass(frozen=True)
class Settings:
    stt_url: str = field(
        default_factory=lambda: os.getenv("STT_URL", "http://stt:8000")
    )
    translate_url: str = field(
        default_factory=lambda: os.getenv("TRANSLATE_URL", "http://translate:8000")
    )
    speakers_url: str = field(
        default_factory=lambda: os.getenv("SPEAKERS_URL", "http://speakers:8000")
    )
    tts_url: str = field(
        default_factory=lambda: os.getenv("TTS_URL", "http://tts:8000")
    )
