"""Compare Whisper models on Spanish phrases with English technical terms.

By default the audio is synthesized by the TTS service. Synthetic speech is
cleaner than a real microphone, so use --samples for a realistic result: a
directory of recordings, each with a .txt file of the same name holding the
exact words.
"""

import argparse
import json
import re
import sys
import time
import unicodedata
import urllib.request
from pathlib import Path

from faster_whisper import WhisperModel

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
from app.engine import build_prompt  # noqa: E402
from app.glossary import load_glossary  # noqa: E402

PHRASES = {
    "presentacion": (
        "Hola, me llamo Joaquín, soy desarrollador de software y vivo en Argentina."
    ),
    "tecnica": (
        "En el backend usamos Node.js con una cola de mensajes, "
        "y hacemos el deploy con Docker."
    ),
    "entrevista": (
        "El mayor desafío fue encontrar un memory leak en producción "
        "sin cortar el servicio."
    ),
    "rioplatense": (
        "Che, si vos querés, mañana revisamos el pull request y lo mergeamos."
    ),
    "tests": (
        "Escribimos los tests con Jest y los corremos en GitHub Actions "
        "antes de cada release."
    ),
    "frontend": (
        "El frontend está hecho en React con TypeScript y consume una API REST."
    ),
    "datos": "Guardamos la sesión en Redis y los datos en PostgreSQL.",
    "cotidiana": (
        "Ayer fui al supermercado y después cociné una tarta de verduras."
    ),
}


def words(text: str) -> list[str]:
    # Case, punctuation and accents are ignored: they do not change the meaning
    # enough to matter when comparing models.
    text = unicodedata.normalize("NFD", text.lower())
    text = "".join(c for c in text if not unicodedata.combining(c))
    return re.findall(r"\w+", text)


def word_errors(expected: list[str], actual: list[str]) -> int:
    row = list(range(len(actual) + 1))
    for i, a in enumerate(expected, 1):
        previous, row[0] = row[0], i
        for j, b in enumerate(actual, 1):
            previous, row[j] = row[j], min(
                row[j] + 1, row[j - 1] + 1, previous + (a != b)
            )
    return row[-1]


def synthesize_samples(url: str, voice: str | None, output: Path) -> Path:
    output.mkdir(parents=True, exist_ok=True)
    for name, text in PHRASES.items():
        request = urllib.request.Request(
            f"{url}/v1/synthesize",
            data=json.dumps({"text": text, "voice": voice, "language": "es"}).encode(),
            headers={"Content-Type": "application/json"},
        )
        with urllib.request.urlopen(request, timeout=300) as response:
            (output / f"{name}.wav").write_bytes(response.read())
        (output / f"{name}.txt").write_text(text, encoding="utf-8")
    return output


def main() -> None:
    parser = argparse.ArgumentParser(
        description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter
    )
    parser.add_argument("--models", nargs="+", default=["small", "large-v3-turbo"])
    parser.add_argument("--samples", type=Path, help="directory with your recordings")
    parser.add_argument("--voice", help="TTS voice for the synthetic samples")
    parser.add_argument(
        "--glossary", type=Path, default=Path("/config/glossary.txt")
    )
    parser.add_argument("--tts-url", default="http://tts:8000")
    args = parser.parse_args()

    directory = args.samples or synthesize_samples(
        args.tts_url, args.voice, Path("/data/outputs/stt_samples")
    )
    samples = [
        (next(p for p in sorted(directory.glob(f"{t.stem}.*")) if p != t), t)
        for t in sorted(directory.glob("*.txt"))
    ]
    if not samples:
        parser.error(f"no .txt references found in {directory}")

    prompt = build_prompt(load_glossary(args.glossary), "es")
    for name in args.models:
        model = WhisperModel(name, device="cuda", compute_type="int8_float16")
        # Warm up so the first phrase is not penalized.
        list(model.transcribe(str(samples[0][0]), language="es")[0])

        print(f"\n== {name}")
        errors = total = 0
        elapsed = audio = 0.0
        for path, reference in samples:
            expected = words(reference.read_text(encoding="utf-8"))
            started = time.perf_counter()
            segments, info = model.transcribe(
                str(path), language="es", vad_filter=True, initial_prompt=prompt
            )
            text = " ".join(s.text.strip() for s in segments)
            elapsed += time.perf_counter() - started
            audio += info.duration
            phrase_errors = word_errors(expected, words(text))
            errors += phrase_errors
            total += len(expected)
            print(f"  {path.stem} ({phrase_errors} errors): {text}")
        print(f"  WER {errors / total:.1%} | {elapsed:.2f}s for {audio:.1f}s of audio")
        del model


if __name__ == "__main__":
    main()
