import re
import subprocess
import tempfile
from pathlib import Path
from typing import BinaryIO

import soundfile as sf

VOICE_EXTENSIONS = (".wav", ".flac", ".mp3", ".m4a")
# A strict pattern also prevents path traversal.
VOICE_NAME_PATTERN = r"^[A-Za-z0-9_-]{1,64}$"

MIN_SECONDS = 5
MAX_SECONDS = 60
MIN_PEAK = 0.02


class VoiceExistsError(Exception):
    pass


class InvalidSampleError(Exception):
    """The message is safe to show to the user."""


def find_voice(voices_dir: Path, name: str) -> Path | None:
    for extension in VOICE_EXTENSIONS:
        path = voices_dir / f"{name}{extension}"
        if path.is_file():
            return path
    return None


def list_voices(voices_dir: Path) -> list[str]:
    return sorted(
        {
            p.stem
            for p in voices_dir.iterdir()
            if p.suffix in VOICE_EXTENSIONS and re.match(VOICE_NAME_PATTERN, p.stem)
        }
    )


def save_voice(voices_dir: Path, name: str, audio: BinaryIO) -> None:
    """Convert any audio format to WAV and store it as a new voice."""
    if find_voice(voices_dir, name):
        raise VoiceExistsError(name)

    with tempfile.TemporaryDirectory() as directory:
        source = Path(directory, "source")
        converted = Path(directory, "converted.wav")
        source.write_bytes(audio.read())
        try:
            subprocess.run(
                [
                    "ffmpeg", "-nostdin", "-v", "error", "-i", str(source), "-vn",
                    # The model relies mostly on the first seconds, so they
                    # should not be wasted on silence.
                    "-af", "silenceremove=start_periods=1:start_threshold=-45dB",
                    "-t", str(MAX_SECONDS), "-ac", "1", "-ar", "24000",
                    "-c:a", "pcm_s16le", str(converted),
                ],
                check=True,
                capture_output=True,
                timeout=60,
            )
            samples, sample_rate = sf.read(converted)
        except (subprocess.SubprocessError, sf.SoundFileError):
            raise InvalidSampleError("The file is not a usable audio file") from None

        if len(samples) == 0 or abs(samples).max() < MIN_PEAK:
            raise InvalidSampleError("The recording is silent or too quiet")
        if len(samples) / sample_rate < MIN_SECONDS:
            raise InvalidSampleError(
                f"The sample must have at least {MIN_SECONDS} seconds of audio"
            )
        try:
            # "x" fails instead of overwriting if the name was taken meanwhile.
            with (voices_dir / f"{name}.wav").open("xb") as target:
                target.write(converted.read_bytes())
        except FileExistsError:
            raise VoiceExistsError(name) from None


def delete_voice(voices_dir: Path, name: str) -> bool:
    path = find_voice(voices_dir, name)
    if path is None:
        return False
    path.unlink()
    return True
