import os
from dataclasses import dataclass, field
from pathlib import Path


@dataclass(frozen=True)
class Settings:
    device: str = field(default_factory=lambda: os.getenv("STT_DEVICE", "cuda"))
    model: str = field(default_factory=lambda: os.getenv("STT_MODEL", "large-v3-turbo"))
    compute_type: str = field(
        default_factory=lambda: os.getenv("STT_COMPUTE_TYPE", "int8_float16")
    )
    glossary: Path = field(
        default_factory=lambda: Path(os.getenv("STT_GLOSSARY", "/config/glossary.txt"))
    )
