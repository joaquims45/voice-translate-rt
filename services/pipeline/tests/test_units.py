import io
import wave

import pytest

from app.audio import join_wavs
from app.text import split_text


def make_wav(frames, rate=24000):
    buffer = io.BytesIO()
    with wave.open(buffer, "wb") as f:
        f.setnchannels(1)
        f.setsampwidth(2)
        f.setframerate(rate)
        f.writeframes(b"\x01\x00" * frames)
    return buffer.getvalue()


@pytest.mark.parametrize(
    ("text", "expected"),
    [
        ("", []),
        ("One. Two.", ["One. Two."]),
        ("First one. Second one.", ["First one.", "Second one."]),
        ("alpha beta, gamma delta", ["alpha beta,", "gamma delta"]),
        ("alpha beta gamma", ["alpha beta", "gamma"]),
        ("a" * 25, ["a" * 12, "a" * 12, "a"]),
    ],
)
def test_split_text(text, expected):
    assert split_text(text, limit=12, minimum=5) == expected


def test_each_sentence_is_a_chunk_unless_it_is_short():
    assert split_text(
        "This sentence is long enough. This other one is as well. Right? Thanks."
    ) == ["This sentence is long enough.", "This other one is as well. Right? Thanks."]
    assert split_text("Hi. This sentence is long enough.") == [
        "Hi. This sentence is long enough."
    ]


def test_split_text_keeps_every_word_within_the_limit():
    text = "This is a sentence, with a clause; and more words. " * 40
    chunks = split_text(text)
    assert all(len(c) <= 300 for c in chunks)
    assert " ".join(chunks).split() == text.split()


def test_join_wavs_adds_pauses():
    audio, seconds = join_wavs([make_wav(24000), make_wav(12000)])
    with wave.open(io.BytesIO(audio)) as f:
        assert f.getnframes() == 24000 + 3600 + 12000
        assert f.getframerate() == 24000
    assert seconds == pytest.approx(1.65)
