import { useCallback, useEffect, useRef, useState } from "react";

import { NoSpeechError, streamTranslation } from "@/services/api";
import { Player } from "@/lib/player";
import { joinWavs } from "@/helpers/wav";

const PAUSE_SECONDS = 0.15;

export interface Turn {
  id: number;
  voice: string;
  source: string;
  target: string;
  /** Seconds from sending the audio until the first sound was ready. */
  firstAudio?: number;
  audioUrl?: string;
  error?: string;
}

/** Translates audio in order, one at a time, playing each sentence when ready. */
export function useTranslations(onError: (message: string) => void) {
  const [turns, setTurns] = useState<Turn[]>([]);
  const [pending, setPending] = useState(0);
  const [player] = useState(() => new Player());
  const queue = useRef<Promise<void>>(Promise.resolve());
  const nextId = useRef(0);
  const reportError = useRef(onError);

  useEffect(() => {
    reportError.current = onError;
  });
  useEffect(() => () => player.stop(), [player]);

  const run = useCallback(
    async (audio: Blob, voice: string, ignoreSilence: boolean) => {
      const id = nextId.current++;
      const wavs: Uint8Array<ArrayBuffer>[] = [];
      const update = (changes: Partial<Turn>) =>
        setTurns((all) => all.map((t) => (t.id === id ? { ...t, ...changes } : t)));
      let shown = false;
      try {
        await streamTranslation(audio, voice, (event) => {
          if (event.type === "transcription") {
            shown = true;
            setTurns((all) => [{ id, voice, source: event.text, target: "" }, ...all]);
          } else if (event.type === "translation") {
            update({ target: event.text });
          } else if (event.type === "audio") {
            if (wavs.length === 0) update({ firstAudio: event.seconds });
            wavs.push(event.wav);
            player.add(event.wav);
          }
        });
      } catch (e) {
        const { message } = e as Error;
        if (shown) update({ error: message });
        else if (!(ignoreSilence && e instanceof NoSpeechError)) reportError.current(message);
      }
      if (wavs.length > 0) {
        update({ audioUrl: URL.createObjectURL(joinWavs(wavs, PAUSE_SECONDS)) });
      }
    },
    [player],
  );

  const translate = useCallback(
    (audio: Blob, voice: string, ignoreSilence = false) => {
      setPending((n) => n + 1);
      queue.current = queue.current
        .then(() => run(audio, voice, ignoreSilence))
        .finally(() => setPending((n) => n - 1));
    },
    [run],
  );

  return { turns, pending, player, translate };
}
