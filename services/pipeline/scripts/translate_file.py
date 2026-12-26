"""Translate a Spanish recording and save the English audio."""

import argparse
import base64
import sys
from pathlib import Path

import httpx


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("audio", type=Path)
    parser.add_argument("--voice", help="voice name; omit to use the bundled voice")
    parser.add_argument("--cfg-weight", type=float, default=0.0)
    parser.add_argument("--url", default="http://127.0.0.1:8000")
    parser.add_argument("--output", type=Path, default=Path("/data/outputs"))
    args = parser.parse_args()

    data = {"cfg_weight": str(args.cfg_weight)}
    if args.voice:
        data["voice"] = args.voice
    with args.audio.open("rb") as audio:
        response = httpx.post(
            f"{args.url}/v1/speech-translate",
            files={"file": (args.audio.name, audio)},
            data=data,
            timeout=600,
        )
    if not response.is_success:
        sys.exit(f"HTTP {response.status_code}: {response.text}")

    result = response.json()
    path = args.output / f"{args.audio.stem}_en.wav"
    path.write_bytes(base64.b64decode(result["audio_base64"]))

    print(f"ES {result['source_text']}\nEN {result['translated_text']}\n")
    for stage, seconds in result["timings"].items():
        print(f"{stage:<11}{seconds:>7.2f}s")
    print(
        f"\n{result['source_audio_seconds']:.1f}s in, "
        f"{result['audio_seconds']:.1f}s out -> {path}"
    )


if __name__ == "__main__":
    main()
