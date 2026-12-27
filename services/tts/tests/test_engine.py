import numpy as np
import pytest

from app.config import Settings
from app.engine import ChatterboxEngine, InvalidVoiceError


class FakeAudio:
    def squeeze(self, _):
        return self

    def cpu(self):
        return self

    def numpy(self):
        return np.zeros(10)


class FakeModel:
    sr = 24000

    def __init__(self):
        self.conds = "default"
        self.prepared = []
        self.used = []

    def prepare_conditionals(self, path, exaggeration):
        with open(path) as f:
            content = f.read()
        if content == "broken":
            raise ValueError
        self.prepared.append(content)
        self.conds = content

    def generate(self, text, **_):
        self.used.append(self.conds)
        return FakeAudio()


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
