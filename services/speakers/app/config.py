import os
from dataclasses import dataclass, field
from pathlib import Path


@dataclass(frozen=True)
class Settings:
    models_dir: Path = field(
        default_factory=lambda: Path(os.getenv("SPEAKERS_MODELS_DIR", "/models"))
    )
    threads: int = field(
        default_factory=lambda: int(os.getenv("SPEAKERS_THREADS", "4"))
    )
