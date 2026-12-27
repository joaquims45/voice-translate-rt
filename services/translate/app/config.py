import os
from dataclasses import dataclass, field
from pathlib import Path


@dataclass(frozen=True)
class Settings:
    models_dir: Path = field(
        default_factory=lambda: Path(os.getenv("TRANSLATE_MODELS_DIR", "/models"))
    )
    threads: int = field(
        default_factory=lambda: int(os.getenv("TRANSLATE_THREADS", "4"))
    )
    # OpenAI-compatible server. Leave it empty to use only OPUS-MT.
    llm_url: str = field(default_factory=lambda: os.getenv("LLM_URL", ""))
