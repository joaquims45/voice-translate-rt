import re

# Limit of a single request to the TTS service.
MAX_CHUNK_CHARS = 300

# From the most natural place to pause to the least.
SEPARATORS = (r"(?<=[.!?…])\s+", r"(?<=[,;:])\s+", r"\s+")


def split_text(text: str, limit: int = MAX_CHUNK_CHARS) -> list[str]:
    """Split text into chunks of at most `limit` characters.

    Sentences are kept together while they fit, because very short inputs
    produce worse speech and each request adds overhead.
    """
    return _split(text.strip(), limit, 0)


def _split(text: str, limit: int, level: int) -> list[str]:
    if len(text) <= limit:
        return [text] if text else []
    if level == len(SEPARATORS):
        return [text[i : i + limit] for i in range(0, len(text), limit)]

    chunks: list[str] = []
    for part in re.split(SEPARATORS[level], text):
        for piece in _split(part, limit, level + 1):
            if chunks and len(chunks[-1]) + 1 + len(piece) <= limit:
                chunks[-1] += f" {piece}"
            else:
                chunks.append(piece)
    return chunks
