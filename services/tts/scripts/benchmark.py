"""Generate three test phrases through the running API and report the speed."""

import argparse
import json
import sys
import urllib.error
import urllib.request
from pathlib import Path

PHRASES = {
    "presentation": (
        "Hello, my name is Joaquin. I am a software developer from Argentina, "
        "and I enjoy building products with artificial intelligence."
    ),
    "technical": (
        "In my current project I use Node.js to build the backend services. "
        "Each service publishes events to a queue, so a slow consumer never "
        "blocks the main API."
    ),
    "interview": (
        "One challenge I faced was a memory leak in production. I profiled the "
        "service, found a cache that never expired, and fixed it the same day."
    ),
}


def synthesize(
    url: str, text: str, voice: str | None, cfg_weight: float
) -> tuple[bytes, float, float]:
    request = urllib.request.Request(
        f"{url}/v1/synthesize",
        data=json.dumps(
            {"text": text, "voice": voice, "cfg_weight": cfg_weight}
        ).encode(),
        headers={"Content-Type": "application/json"},
    )
    with urllib.request.urlopen(request, timeout=600) as response:
        return (
            response.read(),
            float(response.headers["X-Generation-Seconds"]),
            float(response.headers["X-Audio-Seconds"]),
        )


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--voice", help="voice name; omit to use the bundled voice")
    parser.add_argument(
        "--cfg-weight",
        type=float,
        default=0.5,
        help="use 0 to reduce the accent carried over from the reference voice",
    )
    parser.add_argument("--url", default="http://127.0.0.1:8000")
    parser.add_argument("--output", type=Path, default=Path("/data/outputs"))
    args = parser.parse_args()

    try:
        # The first request includes one-off GPU warm-up, so it is not measured.
        synthesize(args.url, "Warming up.", args.voice, args.cfg_weight)

        print(f"{'phrase':<14}{'generation':>12}{'audio':>9}{'RTF':>7}")
        for name, text in PHRASES.items():
            wav, generation, audio = synthesize(args.url, text, args.voice, args.cfg_weight)
            filename = f"{args.voice or 'default'}_{name}_cfg{args.cfg_weight:g}.wav"
            (args.output / filename).write_bytes(wav)
            print(
                f"{name:<14}{generation:>11.2f}s{audio:>8.2f}s{generation / audio:>7.2f}"
            )

        with urllib.request.urlopen(f"{args.url}/health") as response:
            print(f"Peak VRAM: {json.load(response)['vram_peak_mb']} MB")
    except urllib.error.HTTPError as exc:
        sys.exit(f"HTTP {exc.code}: {exc.read().decode()}")
    except urllib.error.URLError as exc:
        sys.exit(f"Could not reach the API at {args.url}: {exc.reason}")

    print("RTF = generation time / audio duration. Below 1 is faster than real time.")


if __name__ == "__main__":
    main()
