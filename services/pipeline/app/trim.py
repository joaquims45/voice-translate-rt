"""Remove what the voice model says after finishing a short text.

It often repeats short texts ("Hello. Hello.") or keeps talking. Generating
again does not help, because with some voices it happens half of the times.
"""

import array
import io
import re
import wave
from difflib import SequenceMatcher

# Longer texts have not shown the problem.
MAX_CHARS = 40

FRAME_SECONDS = 0.01
FADE_SECONDS = 0.01


def _letters(text: str) -> str:
    return "".join(re.findall(r"\w", text.lower()))


def words_to_keep(text: str, words: list[str]) -> int:
    """How many of the words heard correspond to the text.

    Compares letters instead of counting words, since the recognizer may write
    "good bye" for "goodbye" or mishear a word.
    """
    expected = _letters(text)
    best, best_score = len(words), 0.0
    for count in range(1, len(words) + 1):
        heard = _letters("".join(words[:count]))
        score = SequenceMatcher(None, expected, heard, autojunk=False).ratio()
        if score > best_score:
            best, best_score = count, score
    return best


def trim_extra_speech(wav: bytes, text: str, words: list[dict]) -> bytes:
    keep = words_to_keep(text, [w["text"] for w in words])
    if keep == len(words):
        return wav

    with wave.open(io.BytesIO(wav)) as source:
        params = source.getparams()
        samples = array.array("h", source.readframes(params.nframes))

    # The word times are approximate: cut at the quietest point around them.
    frame = int(params.framerate * FRAME_SECONDS)
    first = int(max(0.0, words[keep - 1]["end"] - 0.1) * params.framerate)
    last = int((words[keep]["start"] + 0.1) * params.framerate)
    starts = range(first, min(last, len(samples) - frame), frame)
    if not starts:
        return wav
    cut = min(starts, key=lambda i: sum(abs(x) for x in samples[i : i + frame]))

    samples = samples[: cut + frame]
    fade = min(int(params.framerate * FADE_SECONDS), len(samples))
    for i in range(fade):
        samples[-1 - i] = samples[-1 - i] * i // fade

    output = io.BytesIO()
    with wave.open(output, "wb") as target:
        target.setparams(params)
        target.writeframes(samples.tobytes())
    return output.getvalue()
