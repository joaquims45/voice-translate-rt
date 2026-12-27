from pathlib import Path

MAX_TERMS = 60
MAX_TERM_CHARS = 40


def _lines(path: Path) -> list[str]:
    try:
        return path.read_text(encoding="utf-8-sig").splitlines()
    except FileNotFoundError:
        return []


def _is_comment(line: str) -> bool:
    return line.lstrip().startswith("#")


def read_terms(path: Path) -> list[str]:
    """Read one term per line, skipping comments."""
    return [t for line in _lines(path) if (t := line.strip()) and not _is_comment(t)]


def load_glossary(path: Path) -> str | None:
    return ", ".join(read_terms(path)) or None


def write_terms(path: Path, terms: list[str]) -> None:
    """Replace the terms, keeping the comments at the top of the file."""
    header = []
    for line in _lines(path):
        if not _is_comment(line):
            break
        header.append(line)
    # Written aside and then renamed, so a transcription never reads half a file.
    temporary = path.with_suffix(".tmp")
    temporary.write_text("\n".join([*header, *terms]) + "\n", encoding="utf-8")
    temporary.replace(path)
