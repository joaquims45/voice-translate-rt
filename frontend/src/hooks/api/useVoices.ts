import { useCallback, useEffect, useRef, useState } from "react";

import { listVoices } from "@/services/api";

interface Options {
  ready: boolean;
  onLoaded: (voices: string[]) => void;
  onError: (message: string) => void;
}

export function useVoices({ ready, onLoaded, onError }: Options) {
  const [voices, setVoices] = useState<string[]>([]);
  const callbacks = useRef({ onLoaded, onError });

  useEffect(() => {
    callbacks.current = { onLoaded, onError };
  });

  const refresh = useCallback(async () => {
    const all = await listVoices();
    setVoices(all);
    callbacks.current.onLoaded(all);
  }, []);

  useEffect(() => {
    if (ready) refresh().catch((e: Error) => callbacks.current.onError(e.message));
  }, [ready, refresh]);

  return { voices, refresh };
}
