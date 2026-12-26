import io
import wave

PAUSE_SECONDS = 0.15


def join_wavs(wavs: list[bytes]) -> tuple[bytes, float]:
    """Join WAV files of the same format; return the result and its duration."""
    output = io.BytesIO()
    frames = 0
    with wave.open(output, "wb") as target:
        for index, data in enumerate(wavs):
            with wave.open(io.BytesIO(data)) as source:
                if index == 0:
                    target.setparams(source.getparams())
                else:
                    pause = int(source.getframerate() * PAUSE_SECONDS)
                    frame_size = source.getsampwidth() * source.getnchannels()
                    target.writeframes(bytes(pause * frame_size))
                    frames += pause
                target.writeframes(source.readframes(source.getnframes()))
                frames += source.getnframes()
                rate = source.getframerate()
    return output.getvalue(), frames / rate
