from app.meeting import split_by_speaker


def words(text):
    """One word per second."""
    return [
        {"start": float(i), "end": i + 0.8, "text": word}
        for i, word in enumerate(text.split())
    ]


def split(text, *segments):
    keys = ("start", "end", "speaker")
    runs = split_by_speaker(words(text), [dict(zip(keys, s)) for s in segments])
    return [(run.speaker, run.text) for run in runs]


def test_each_word_goes_to_who_was_speaking():
    assert split("Are you ready? Yes, I am.", (0, 3, 0), (3, 6, 1)) == [
        (0, "Are you ready?"),
        (1, "Yes, I am."),
    ]


def test_boundary_moves_to_the_end_of_the_sentence():
    expected = [(0, "Are you ready now?"), (1, "Yes, I am here.")]
    assert split("Are you ready now? Yes, I am here.", (0, 3, 0), (3, 8, 1)) == expected
    assert split("Are you ready now? Yes, I am here.", (0, 5, 0), (5, 8, 1)) == expected


def test_boundary_stays_when_no_sentence_ends_nearby():
    assert split("one two three four five six", (0, 3, 0), (3, 6, 1)) == [
        (0, "one two three"),
        (1, "four five six"),
    ]


def test_a_single_word_does_not_break_a_sentence():
    segments = (0, 2, 0), (2, 3, 1), (3, 5, 0)
    assert split("we should ship it today", *segments) == [
        (0, "we should ship it today")
    ]


def test_without_segments_nobody_is_identified():
    assert split("a well -known issue") == [(None, "a well-known issue")]
    assert split("") == []


def test_words_outside_every_segment_go_to_the_nearest():
    assert split("hello there", (5, 6, 3)) == [(3, "hello there")]
