"""Split what was said in a phrase among the people who said it."""

from dataclasses import dataclass

# The boundary between two people is approximate: if a sentence ends this many
# words before or after it, that is most likely the real one.
SNAP_WORDS = 2


@dataclass
class Run:
    """Consecutive words of the same person."""

    speaker: int | None
    words: list[dict]

    @property
    def text(self) -> str:
        text = ""
        for word in self.words:
            # Parts of a compound word come separately: "well", "-known".
            joined = not text or word["text"].startswith("-")
            text += word["text"] if joined else f" {word['text']}"
        return text


def _speaker_of(word: dict, segments: list[dict]) -> int | None:
    middle = (word["start"] + word["end"]) / 2

    def distance(segment: dict) -> float:
        return max(segment["start"] - middle, middle - segment["end"], 0)

    nearest = min(segments, key=distance, default=None)
    return nearest["speaker"] if nearest else None


def _ends_sentence(word: dict) -> bool:
    return word["text"].endswith((".", "?", "!", "…"))


def split_by_speaker(words: list[dict], segments: list[dict]) -> list[Run]:
    labels = [_speaker_of(word, segments) for word in words]
    # A single word attributed to somebody else, in the middle of what another
    # person says, is an error more often than an interruption.
    for i in range(1, len(labels) - 1):
        if labels[i - 1] == labels[i + 1]:
            labels[i] = labels[i - 1]

    for i in range(1, len(words)):
        before, after = labels[i - 1], labels[i]
        if before == after or _ends_sentence(words[i - 1]):
            continue
        for offset in range(1, SNAP_WORDS + 1):
            if i - offset >= 1 and _ends_sentence(words[i - offset - 1]):
                labels[i - offset : i] = [after] * offset
                break
            if i + offset < len(words) and _ends_sentence(words[i + offset - 1]):
                labels[i : i + offset] = [before] * offset
                break

    runs: list[Run] = []
    for word, label in zip(words, labels):
        if runs and runs[-1].speaker == label:
            runs[-1].words.append(word)
        else:
            runs.append(Run(label, [word]))
    return runs
