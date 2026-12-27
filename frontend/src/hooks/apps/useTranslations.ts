import { useCallback, useEffect, useRef, useState } from "react";

import { PAUSE_SECONDS } from "@/constants";
import { toTrack } from "@/helpers/format";
import { joinedSeconds, joinWavs } from "@/helpers/wav";
import { NoSpeechError, streamTranslation } from "@/services/api";
import { playback } from "@/services/playback";
import type { Stage, Turn } from "@/types";

interface Options {
  onError: (message: string) => void;
  onFinished: (turn: Turn) => void;
}

/** Translates audio in order, one at a time, playing each sentence when ready. */
export function useTranslations(options: Options) {
  const [turns, setTurns] = useState<Turn[]>([]);
  const [pending, setPending] = useState(0);
  const [stage, setStage] = useState<Stage | null>(null);
  const queue = useRef<Promise<void>>(Promise.resolve());
  const callbacks = useRef(options);

  useEffect(() => {
    callbacks.current = options;
  });

  const run = useCallback(
    async (first: Turn, request: Blob, ticket: number, ignoreSilence: boolean) => {
      const wavs: Uint8Array<ArrayBuffer>[] = [];
      let turn = first;
      /** Shows the turn if it was not there yet. */
      const update = (changes: Partial<Turn>) => {
        const next = { ...turn, ...changes };
        turn = next;
        setTurns((all) =>
          all.some((t) => t.id === next.id)
            ? all.map((t) => (t.id === next.id ? next : t))
            : [...all, next],
        );
      };

      setStage("transcribing");
      let error: unknown;
      try {
        await streamTranslation(request, turn.voice, (event) => {
          if (event.type === "transcription") {
            update({ source: event.text });
            setStage("translating");
          } else if (event.type === "translation") {
            update({ target: event.text });
            setStage("generating");
          } else if (event.type === "audio") {
            if (wavs.length === 0) update({ firstAudio: event.seconds });
            wavs.push(event.wav);
            playback.addLive(ticket, toTrack(turn), event.wav);
          }
        });
      } catch (e) {
        error = e;
      }
      setStage(null);

      if (error instanceof NoSpeechError) {
        if (!ignoreSilence) callbacks.current.onError(error.message);
      } else if (error) {
        update({ error: (error as Error).message, request });
      }
      if (wavs.length > 0) {
        update({
          audio: joinWavs(wavs, PAUSE_SECONDS),
          duration: joinedSeconds(wavs, PAUSE_SECONDS),
        });
      }
      playback.endLive(ticket, toTrack(turn), turn.audio);
      if (!error) callbacks.current.onFinished(turn);
    },
    [],
  );

  const enqueue = useCallback(
    (turn: Turn, request: Blob, ignoreSilence: boolean) => {
      const ticket = playback.ticket();
      setPending((n) => n + 1);
      queue.current = queue.current
        .then(() => run(turn, request, ticket, ignoreSilence))
        // One failure must not block the phrases that come after it.
        .catch(() => callbacks.current.onError("No se pudo completar la traducción."))
        .finally(() => setPending((n) => n - 1));
    },
    [run],
  );

  const translate = useCallback(
    (audio: Blob, voice: string, ignoreSilence = false) => {
      const id = crypto.randomUUID();
      const turn = { id, createdAt: Date.now(), voice, source: "", target: "" };
      enqueue(turn, audio, ignoreSilence);
    },
    [enqueue],
  );

  const retry = useCallback(
    (failed: Turn) => {
      if (!failed.request) return;
      const { id, createdAt, voice, source, request } = failed;
      const turn: Turn = { id, createdAt, voice, source, target: "" };
      setTurns((all) => all.map((t) => (t.id === id ? turn : t)));
      enqueue(turn, request, false);
    },
    [enqueue],
  );

  return { turns, pending, stage, translate, retry };
}
