import threading
import time
from dataclasses import dataclass
from typing import BinaryIO

from .config import Settings

SAMPLE_RATE = 16000

# How different two voices of the same phrase must be to count as two people.
CLUSTER_THRESHOLD = 0.6


class InvalidAudioError(Exception):
    """The file is not a mono WAV at 16 kHz."""


@dataclass
class Segment:
    start: float
    end: float
    # Position in the list of speakers. Only meaningful within this audio.
    speaker: int


@dataclass
class Speaker:
    # Describes the voice: the closer two of them are, the more alike they sound.
    embedding: list[float]
    seconds: float


@dataclass
class Diarization:
    segments: list[Segment]
    speakers: list[Speaker]
    processing_seconds: float


class SpeakerEngine:
    """Tells who speaks when, on the CPU. It does not remember any voice."""

    def __init__(self, settings: Settings):
        # Imported here so the API can be tested without the models.
        import sherpa_onnx as sherpa

        embedding = sherpa.SpeakerEmbeddingExtractorConfig(
            model=str(settings.models_dir / "embedding.onnx"),
            num_threads=settings.threads,
        )
        segmentation = sherpa.OfflineSpeakerSegmentationModelConfig(
            pyannote=sherpa.OfflineSpeakerSegmentationPyannoteModelConfig(
                model=str(settings.models_dir / "segmentation.onnx")
            ),
            num_threads=settings.threads,
        )
        self._extractor = sherpa.SpeakerEmbeddingExtractor(embedding)
        self._diarizer = sherpa.OfflineSpeakerDiarization(
            sherpa.OfflineSpeakerDiarizationConfig(
                segmentation=segmentation,
                embedding=embedding,
                clustering=sherpa.FastClusteringConfig(
                    num_clusters=-1, threshold=CLUSTER_THRESHOLD
                ),
                min_duration_on=0.3,
                min_duration_off=0.5,
            )
        )
        self._lock = threading.Lock()

    def diarize(self, audio: BinaryIO) -> Diarization:
        import numpy as np
        import soundfile

        started = time.perf_counter()
        try:
            samples, rate = soundfile.read(audio, dtype="float32")
        except soundfile.LibsndfileError as exc:
            raise InvalidAudioError from exc
        if rate != SAMPLE_RATE or samples.ndim != 1 or len(samples) == 0:
            raise InvalidAudioError

        with self._lock:
            found = self._diarizer.process(samples).sort_by_start_time()
            speakers: list[Speaker] = []
            numbers: dict[int, int] = {}
            for label in dict.fromkeys(s.speaker for s in found):
                voice = np.concatenate(
                    [
                        samples[int(s.start * SAMPLE_RATE) : int(s.end * SAMPLE_RATE)]
                        for s in found
                        if s.speaker == label
                    ]
                )
                embedding = self._embed(voice)
                # Too little audio to describe the voice.
                if embedding is None:
                    continue
                numbers[label] = len(speakers)
                speakers.append(
                    Speaker(embedding, round(len(voice) / SAMPLE_RATE, 2))
                )

        segments = [
            Segment(round(s.start, 2), round(s.end, 2), numbers[s.speaker])
            for s in found
            if s.speaker in numbers
        ]
        elapsed = round(time.perf_counter() - started, 3)
        return Diarization(segments, speakers, elapsed)

    def _embed(self, samples) -> list[float] | None:
        import numpy as np

        stream = self._extractor.create_stream()
        stream.accept_waveform(SAMPLE_RATE, samples)
        stream.input_finished()
        if not self._extractor.is_ready(stream):
            return None
        vector = np.asarray(self._extractor.compute(stream))
        length = np.linalg.norm(vector)
        if not np.isfinite(length) or length == 0:
            return None
        return [round(float(x), 5) for x in vector / length]
