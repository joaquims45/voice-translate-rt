import numpy as np
import pytest

from app.config import Settings
from app.engine import ChatterboxEngine, InvalidVoiceError


class FakeAudio:
    def __init__(self, seconds):
        self.seconds = seconds

    def squeeze(self, _):
        return self

    def cpu(self):
        return self

    def numpy(self):
        return np.zeros(int(self.seconds * FakeModel.sr))


class FakeModel:
    sr = 24000

    def __init__(self):
        self.conds = "default"
        self.prepared = []
        self.used = []
        self.durations = []

    def prepare_conditionals(self, path, exaggeration):
        with open(path) as f:
            content = f.read()
        if content == "broken":
            raise ValueError
        self.prepared.append(content)
        self.conds = content

    def generate(self, text, **_):
        self.used.append(self.conds)
        return FakeAudio(self.durations.pop(0) if self.durations else 0.5)


@pytest.fixture
def engine():
    engine = ChatterboxEngine(Settings())
    engine._model = FakeModel()
    engine._default_conds = "default"
    return engine


def speak(engine, path):
    engine.synthesize("Hi", "en", path, 0.5, 0.5)


def test_voice_is_prepared_once_and_not_mixed_up(engine, tmp_path):
    a, b = tmp_path / "a.wav", tmp_path / "b.wav"
    a.write_text("voice a")
    b.write_text("voice b")
    for path in (a, a, None, a, b, a):
        speak(engine, path)
    assert engine._model.used == [
        "voice a", "voice a", "default", "voice a", "voice b", "voice a"
    ]
    assert engine._model.prepared == ["voice a", "voice b", "voice a"]


def test_replaced_voice_is_prepared_again(engine, tmp_path):
    path = tmp_path / "a.wav"
    path.write_text("old")
    speak(engine, path)
    path.write_text("replacement")
    speak(engine, path)
    assert engine._model.used == ["old", "replacement"]


def test_broken_voice(engine, tmp_path):
    path = tmp_path / "a.wav"
    path.write_text("broken")
    with pytest.raises(InvalidVoiceError):
        speak(engine, path)


@pytest.mark.parametrize(
    ("text", "durations", "attempts", "expected"),
    [
        ("Hello.", [1.0], 1, 1.0),
        ("Hello.", [1.9, 1.0], 2, 1.0),
        ("Hello.", [1.9, 3.0, 1.7, 1.0], 3, 1.7),
        ("A sentence that is long enough to be reliable.", [9.0, 1.0], 1, 9.0),
    ],
)
def test_short_texts_that_take_too_long_are_repeated(
    engine, text, durations, attempts, expected
):
    engine._model.durations = list(durations)
    result = engine.synthesize(text, "en", None, 0.5, 0.5)
    assert result.audio_seconds == pytest.approx(expected)
    assert len(engine._model.used) == attempts
