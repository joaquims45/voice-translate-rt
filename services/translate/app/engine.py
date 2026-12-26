import re
import time
from dataclasses import dataclass

from .config import Settings

# Requires whitespace after the punctuation, so "Node.js" and "3.5" stay whole.
SENTENCE_END = re.compile(r"(?<=[.!?…])\s+")


@dataclass
class Translation:
    text: str
    processing_seconds: float


def split_sentences(text: str) -> list[str]:
    return [s for s in SENTENCE_END.split(text.strip()) if s]


class OpusEngine:
    """Spanish to English translation with OPUS-MT on the CPU."""

    def __init__(self, settings: Settings):
        # Imported here so the API can be tested without the model.
        import ctranslate2
        import sentencepiece

        self._translator = ctranslate2.Translator(
            str(settings.model_dir),
            device="cpu",
            compute_type="int8",
            intra_threads=settings.threads,
        )
        self._source = sentencepiece.SentencePieceProcessor(
            model_file=str(settings.model_dir / "source.spm")
        )
        self._target = sentencepiece.SentencePieceProcessor(
            model_file=str(settings.model_dir / "target.spm")
        )

    def translate(self, text: str) -> Translation:
        started = time.perf_counter()
        # The model was trained on single sentences and may drop part of a
        # longer input, so each sentence is translated on its own.
        tokens = [
            self._source.encode(sentence, out_type=str) + ["</s>"]
            for sentence in split_sentences(text)
        ]
        results = self._translator.translate_batch(tokens, beam_size=4)
        translated = " ".join(self._target.decode(r.hypotheses[0]) for r in results)
        return Translation(translated, round(time.perf_counter() - started, 3))
