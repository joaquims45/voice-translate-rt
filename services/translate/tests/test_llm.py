import httpx
import pytest

from app.engine import LlmEngine, Translation


class FakeOpus:
    def translate(self, text, source):
        return Translation("Fallback.", "opus", 0.01)


def make_engine(handler):
    client = httpx.Client(
        base_url="http://llm", transport=httpx.MockTransport(handler)
    )
    return LlmEngine(client, FakeOpus())


def answer(content, finish_reason="stop"):
    choice = {"message": {"content": content}, "finish_reason": finish_reason}
    return httpx.Response(200, json={"choices": [choice]})


def test_llm_translation():
    result = make_engine(lambda _: answer(" Good\nmorning. ")).translate("Buen día.", "es")
    assert (result.text, result.engine) == ("Good morning.", "llm")


def test_marks_are_removed():
    result = make_engine(lambda _: answer("<speech>Hola.</speech>")).translate("Hi.", "en")
    assert (result.text, result.engine) == ("Hola.", "llm")


@pytest.mark.parametrize(
    "response",
    [
        httpx.Response(503, json={"error": "loading"}),
        httpx.Response(200, text="not json"),
        httpx.Response(200, json={"unexpected": True}),
        answer(""),
        answer(None),
        answer("Good", finish_reason="length"),
        answer("Sure! Here is a long explanation. " * 10),
    ],
)
def test_unusable_answers_fall_back_to_opus(response):
    result = make_engine(lambda _: response).translate("Buen día.", "es")
    assert (result.text, result.engine) == ("Fallback.", "opus")


def test_direction_changes_the_instructions():
    seen = []

    def handler(request):
        seen.append(request.content.decode())
        return answer("Hola.")

    engine = make_engine(handler)
    engine.translate("Hi.", "en")
    engine.translate("Hola.", "es")
    assert "into Spanish" in seen[0] and "into Spanish" not in seen[1]


def test_unreachable_llm_falls_back_to_opus():
    def fail(request):
        raise httpx.ConnectError("down")

    engine = make_engine(fail)
    assert engine.translate("Hola.", "es").engine == "opus"
    assert engine.available() is False
