import os
from dataclasses import dataclass, field
from pathlib import Path


@dataclass(frozen=True)
class Settings:
    device: str = field(default_factory=lambda: os.getenv("TTS_DEVICE", "cuda"))
    model: str = field(default_factory=lambda: os.getenv("TTS_MODEL", "v3"))
    voices_dir: Path = field(
        default_factory=lambda: Path(os.getenv("VOICES_DIR", "/data/voices"))
    )
