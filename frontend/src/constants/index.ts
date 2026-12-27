import type { SEGMENTER_DEFAULTS } from "@/lib/segmenter";
import type { Pause } from "@/types";

export const APP_NAME = "Voice Translate in Real Time";

/** Longest recording in turn mode. */
export const MAX_SECONDS = 60;

export const SAMPLE_MIN_SECONDS = 5;
export const SAMPLE_MAX_SECONDS = 30;

export const SETTINGS_KEY = "voice-translate-rt:settings";

/** Silence between the sentences of a translation. */
export const PAUSE_SECONDS = 0.15;

/** What the service that tells voices apart needs. */
export const MEETING_SAMPLE_RATE = 16_000;

/**
 * Measured with recorded meetings: quieter than a microphone, and people do not
 * leave long pauses. Short phrases also bring the subtitles sooner.
 */
export const MEETING_SEGMENTER: Partial<typeof SEGMENTER_DEFAULTS> = {
  silenceSeconds: 0.6,
  longSeconds: 5,
  longSilenceSeconds: 0.2,
  maxSeconds: 8,
  minLevel: 0.002,
};

export const PAUSES: Record<Pause, Partial<typeof SEGMENTER_DEFAULTS>> = {
  short: { silenceSeconds: 0.5 },
  normal: {},
  // Somebody who pauses often should not be cut in long phrases either.
  long: { silenceSeconds: 1.2, longSilenceSeconds: 0.6 },
};
