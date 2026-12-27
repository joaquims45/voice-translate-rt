import { useCallback, useEffect, useRef, useState } from "react";

import { MEETING_SAMPLE_RATE, MEETING_SEGMENTER } from "@/constants";
import { addLines, renamePerson, sameName } from "@/helpers/meeting";
import { LevelMeter } from "@/lib/levelMeter";
import { capturePhrases, type PhraseCapture } from "@/lib/phraseCapture";
import { SEGMENTER_DEFAULTS } from "@/lib/segmenter";
import { SpeakerBook } from "@/lib/speakerBook";
import { translateMeeting } from "@/services/api";
import { ME, type Meeting, type MeetingLine } from "@/types";
import { NoAudioError, openMeetingAudio } from "@/utils/meetingAudio";
import { microphoneError, MISSING_MICROPHONE, openMicrophone } from "@/utils/microphone";

interface Options {
  /** Device id of the microphone, or null not to listen to the user. */
  microphone: string | null;
  /** Whether the application itself is making a sound. */
  isSounding: () => boolean;
  onChange: (meeting: Meeting) => void;
  onError: (message: string) => void;
}

/** Subtitles for what is heard in a tab, a window or the whole computer. */
export function useMeeting(options: Options) {
  const [meeting, setMeeting] = useState<Meeting | null>(null);
  const [active, setActive] = useState(false);
  const [pending, setPending] = useState(0);
  const [meter] = useState(() => new LevelMeter());
  const callbacks = useRef(options);
  const current = useRef<Meeting | null>(null);
  const book = useRef(new SpeakerBook());
  const captures = useRef<PhraseCapture[]>([]);
  const starting = useRef(false);
  const mounted = useRef(true);
  const queue = useRef<Promise<void>>(Promise.resolve());

  useEffect(() => {
    callbacks.current = options;
  });

  const change = useCallback((next: Meeting) => {
    current.current = next;
    setMeeting(next);
    callbacks.current.onChange(next);
  }, []);

  const translate = useCallback(
    async (id: string, audio: Blob, startedAt: number, mine: boolean) => {
      const { segments, speakers } = await translateMeeting(audio, !mine);
      // Another meeting may have started, or this one been closed.
      if (current.current?.id !== id || segments.length === 0) return;
      const people = speakers.map((s) => book.current.identify(s.embedding, s.seconds));
      const lines = segments.map(
        (s): MeetingLine => ({
          id: crypto.randomUUID(),
          at: startedAt + s.start * 1000,
          person: mine ? ME : s.speaker === null ? null : (people[s.speaker] ?? null),
          source: s.source_text,
          target: s.translated_text,
        }),
      );
      change(addLines(current.current, lines));
    },
    [change],
  );

  const stop = useCallback(() => {
    captures.current.forEach((capture) => capture.close(true));
    captures.current = [];
    setActive(false);
  }, []);

  /** Must be called from a user action: the browser asks what to share. */
  const start = useCallback(async () => {
    if (starting.current || captures.current.length > 0) return;
    starting.current = true;
    const id = crypto.randomUUID();
    const enqueue = (mine: boolean) => (audio: Blob, seconds: number) => {
      const startedAt = Date.now() - seconds * 1000;
      setPending((n) => n + 1);
      queue.current = queue.current
        .then(() => translate(id, audio, startedAt, mine))
        .catch((e: Error) => callbacks.current.onError(`Se perdió una frase. ${e.message}`))
        .finally(() => setPending((n) => n - 1));
    };

    try {
      const { stream, hearsItself } = await openMeetingAudio();
      const track = stream.getAudioTracks()[0]!;
      const capture = await capturePhrases(stream, {
        segmenter: MEETING_SEGMENTER,
        sampleRate: MEETING_SAMPLE_RATE,
        meter,
        raise: true,
        isMuted: () => hearsItself && callbacks.current.isSounding(),
        onPhrase: enqueue(false),
      });
      if (!mounted.current) return capture.close(false);
      captures.current = [capture];
      // The user stopped sharing from the browser, or closed the tab.
      track.addEventListener("ended", stop);

      book.current = new SpeakerBook();
      const created: Meeting = { id, startedAt: Date.now(), people: [], lines: [] };
      current.current = created;
      setMeeting(created);
      setActive(true);
    } catch (error) {
      if (error instanceof NoAudioError) {
        callbacks.current.onError(
          "No se compartió el audio. Volvé a empezar y activá la opción de compartir audio.",
        );
      } else if ((error as Error).name !== "NotAllowedError") {
        callbacks.current.onError("No se pudo escuchar la reunión en este navegador. Usá Chrome o Edge.");
      }
      return;
    } finally {
      starting.current = false;
    }

    const { microphone } = callbacks.current;
    if (microphone === null) return;
    try {
      const { stream, missing } = await openMicrophone(microphone, {
        echoCancellation: true,
        noiseSuppression: true,
        channelCount: 1,
      });
      const capture = await capturePhrases(stream, {
        segmenter: { ...MEETING_SEGMENTER, minLevel: SEGMENTER_DEFAULTS.minLevel },
        sampleRate: MEETING_SAMPLE_RATE,
        isMuted: () => callbacks.current.isSounding(),
        onPhrase: enqueue(true),
      });
      // It may have been stopped while the browser asked for permission.
      if (captures.current.length === 0) return capture.close(false);
      captures.current.push(capture);
      if (missing) callbacks.current.onError(MISSING_MICROPHONE);
    } catch (error) {
      callbacks.current.onError(`${microphoneError(error)} La reunión sigue sin tu voz.`);
    }
  }, [meter, stop, translate]);

  const rename = useCallback(
    (id: number, name: string) => {
      if (!current.current) return;
      const other = sameName(current.current.people, id, name);
      if (other) book.current.merge(id, other.id);
      change(renamePerson(current.current, id, name));
    },
    [change],
  );

  const close = useCallback(() => {
    stop();
    current.current = null;
    setMeeting(null);
  }, [stop]);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      captures.current.forEach((capture) => capture.close(false));
      captures.current = [];
    };
  }, []);

  return { meeting, active, pending, level: meter.read, start, stop, rename, close };
}
