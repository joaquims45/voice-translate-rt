import re

# Limit of a single request to the TTS service.
MAX_CHUNK_CHARS = 300

# Shorter sentences are joined to the next one: very short inputs produce worse
# speech. Low enough for the first audio to be ready soon.
MIN_CHUNK_CHARS = 25

# From the most natural place to pause to the least.
SEPARATORS = (r"(?<=[.!?…])\s+", r"(?<=[,;:])\s+", r"\s+")


def split_text(
    text: str, limit: int = MAX_CHUNK_CHARS, minimum: int = MIN_CHUNK_CHARS
) -> list[str]:
    """Split text into sentences, each one to be synthesized on its own.

    Sentences longer than `limit` are divided and those shorter than `minimum`
    are joined to a neighbour.
    """
    chunks: list[str] = []
    for sentence in re.split(SEPARATORS[0], text.strip()):
        for piece in _split(sentence, limit, 1):
            if (
                chunks
                and min(len(chunks[-1]), len(piece)) < minimum
                and len(chunks[-1]) + 1 + len(piece) <= limit
            ):
                chunks[-1] += f" {piece}"
            else:
                chunks.append(piece)
    return chunks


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
