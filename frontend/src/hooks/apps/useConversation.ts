import { useCallback, useEffect, useRef, useState } from "react";

import { LevelMeter } from "@/lib/levelMeter";
import { capturePhrases, type PhraseCapture } from "@/lib/phraseCapture";
import type { SEGMENTER_DEFAULTS } from "@/lib/segmenter";
import { microphoneError, MISSING_MICROPHONE, openMicrophone } from "@/utils/microphone";

interface Options {
  microphone: string;
  segmenter: Partial<typeof SEGMENTER_DEFAULTS>;
  onPhrase: (audio: Blob) => void;
  onError: (message: string) => void;
  /** While true, the microphone is ignored. */
  isMuted: () => boolean;
}

/** Listens continuously and delivers each phrase when the speaker pauses. */
export function useConversation(options: Options) {
  const [listening, setListening] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const [meter] = useState(() => new LevelMeter());
  const callbacks = useRef(options);
  const session = useRef<PhraseCapture | null>(null);
  const starting = useRef(false);
  const mounted = useRef(true);

  useEffect(() => {
    callbacks.current = options;
  });

  const start = useCallback(async () => {
    if (starting.current || session.current) return;
    starting.current = true;
    try {
      const { stream, missing } = await openMicrophone(callbacks.current.microphone, {
        echoCancellation: true,
        noiseSuppression: true,
        channelCount: 1,
      });
      const capture = await capturePhrases(stream, {
        segmenter: callbacks.current.segmenter,
        meter,
        isMuted: () => callbacks.current.isMuted(),
        onPhrase: (audio) => callbacks.current.onPhrase(audio),
        onSpeaking: setSpeaking,
      });
      if (!mounted.current) return capture.close(false);
      if (missing) callbacks.current.onError(MISSING_MICROPHONE);
      session.current = capture;
      setListening(true);
    } catch (error) {
      callbacks.current.onError(microphoneError(error));
    } finally {
      starting.current = false;
    }
  }, [meter]);

  const stop = useCallback(() => {
    session.current?.close(true);
    session.current = null;
    setListening(false);
    setSpeaking(false);
  }, []);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      session.current?.close(false);
      session.current = null;
    };
  }, []);

  return { listening, speaking, meter, start, stop };
}
