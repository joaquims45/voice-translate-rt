import { useEffect, useRef, useState } from "react";

import { LevelMeter } from "@/lib/levelMeter";
import { microphoneError, MISSING_MICROPHONE, openMicrophone } from "@/utils/microphone";

interface Options {
  microphone: string;
  onOpened: () => void;
  onError: (message: string) => void;
}

/** Opens the microphone only to show its volume. Nothing is recorded. */
export function useMicrophoneTest(options: Options) {
  const [testing, setTesting] = useState(false);
  const [meter] = useState(() => new LevelMeter());
  const callbacks = useRef(options);

  useEffect(() => {
    callbacks.current = options;
  });

  useEffect(() => {
    if (!testing) return;
    let cancelled = false;
    let release = () => {};
    openMicrophone(options.microphone).then(
      ({ stream, missing }) => {
        const context = new AudioContext();
        release = () => {
          meter.disconnect();
          stream.getTracks().forEach((track) => track.stop());
          void context.close();
        };
        if (cancelled) return release();
        meter.connect(context, stream);
        callbacks.current.onOpened();
        if (missing) callbacks.current.onError(MISSING_MICROPHONE);
      },
      (error: unknown) => {
        if (cancelled) return;
        setTesting(false);
        callbacks.current.onError(microphoneError(error));
      },
    );
    return () => {
      cancelled = true;
      release();
    };
  }, [testing, meter, options.microphone]);

  return { testing, meter, toggle: () => setTesting((on) => !on) };
}
