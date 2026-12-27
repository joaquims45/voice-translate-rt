import pytest
from fastapi.testclient import TestClient

from app.config import Settings
from app.main import create_app
from test_api import FakeEngine

HEADER = "# Primera línea\n# Segunda línea\n"


@pytest.fixture
def path(tmp_path):
    path = tmp_path / "glossary.txt"
    path.write_text(HEADER + "Docker\nReact\n", encoding="utf-8")
    return path


@pytest.fixture
def client(path):
    with TestClient(create_app(FakeEngine(), Settings(glossary=path))) as client:
        yield client


def test_read_and_replace(client, path):
    assert client.get("/v1/glossary").json() == {"terms": ["Docker", "React"]}
    response = client.put(
        "/v1/glossary", json={"terms": [" diseño ", "React", "diseño"]}
    )
    assert response.json() == {"terms": ["diseño", "React"]}
    assert path.read_text(encoding="utf-8") == HEADER + "diseño\nReact\n"
    assert [p.name for p in path.parent.iterdir()] == ["glossary.txt"]


def test_missing_file(client, path):
    path.unlink()
    assert client.get("/v1/glossary").json() == {"terms": []}
    assert client.put("/v1/glossary", json={"terms": ["Vue"]}).status_code == 200
    assert client.get("/v1/glossary").json() == {"terms": ["Vue"]}


@pytest.mark.parametrize(
    "terms",
    [[""], ["a" * 41], ["two\nlines"], ["# comment"], ["x"] * 61, "Docker"],
)
def test_invalid_terms_leave_the_file_alone(client, path, terms):
    before = path.read_bytes()
    assert client.put("/v1/glossary", json={"terms": terms}).status_code == 422
    assert path.read_bytes() == before
