import array
import io
import wave

import pytest

from app.trim import trim_extra_speech, words_to_keep

RATE = 1000


@pytest.mark.parametrize(
    ("text", "heard", "expected"),
    [
        ("Hello.", ["Hello."], 1),
        ("Hello.", ["Hello,", "hello."], 1),
        ("Hello.", ["Hello,", "hello,", "you", "know"], 1),
        ("Thanks!", ["Dance,", "dance."], 1),
        ("See you later.", ["See", "you", "later,", "later."], 3),
        ("Goodbye.", ["Good", "bye."], 2),
        ("Yes, yes, of course.", ["Yes,", "yes,", "of", "course."], 4),
        ("Yes, of course.", ["Of", "course."], 2),
        ("Hello.", [], 0),
    ],
)
def test_words_to_keep(text, heard, expected):
    assert words_to_keep(text, heard) == expected


def make_wav(*parts):
    """Build audio from (seconds, volume) pairs."""
    samples = array.array("h")
    for seconds, volume in parts:
        samples.extend([volume, -volume] * int(seconds * RATE / 2))
    output = io.BytesIO()
    with wave.open(output, "wb") as f:
        f.setnchannels(1)
        f.setsampwidth(2)
        f.setframerate(RATE)
        f.writeframes(samples.tobytes())
    return output.getvalue()


def test_cuts_in_the_pause_after_the_last_expected_word():
    wav = make_wav((0.5, 5000), (0.2, 0), (0.5, 5000))
    words = [
        {"start": 0.0, "end": 0.45, "text": "Hello,"},
        {"start": 0.75, "end": 1.2, "text": "hello."},
    ]
    with wave.open(io.BytesIO(trim_extra_speech(wav, "Hello.", words))) as f:
        assert 0.5 <= f.getnframes() / f.getframerate() <= 0.7


def test_correct_audio_is_not_touched():
    wav = make_wav((0.5, 5000), (0.2, 0))
    words = [{"start": 0.0, "end": 0.45, "text": "Hello."}]
    assert trim_extra_speech(wav, "Hello.", words) is wav
    assert trim_extra_speech(wav, "Hello.", []) is wav
