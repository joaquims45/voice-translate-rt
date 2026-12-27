import { useCallback, useEffect, useRef, useState } from "react";

import { LevelMeter } from "@/lib/levelMeter";
import { microphoneError, MISSING_MICROPHONE, openMicrophone } from "@/utils/microphone";

interface Options {
  maxSeconds: number;
  microphone: string;
  onRecorded: (audio: Blob, seconds: number) => void;
  onError: (message: string) => void;
}

export function useRecorder({ maxSeconds, microphone, onRecorded, onError }: Options) {
  const [recording, setRecording] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [meter] = useState(() => new LevelMeter());
  const recorder = useRef<MediaRecorder | null>(null);
  const starting = useRef(false);
  const mounted = useRef(true);
  const callbacks = useRef({ microphone, onRecorded, onError });

  useEffect(() => {
    callbacks.current = { microphone, onRecorded, onError };
  });

  const stop = useCallback(() => {
    if (recorder.current?.state === "recording") recorder.current.stop();
  }, []);

  const start = useCallback(async () => {
    if (starting.current || recorder.current) return;
    starting.current = true;
    try {
      const { stream, missing } = await openMicrophone(callbacks.current.microphone);
      const context = new AudioContext();
      const release = () => {
        meter.disconnect();
        stream.getTracks().forEach((track) => track.stop());
        void context.close();
      };
      if (!mounted.current) return release();
      if (missing) callbacks.current.onError(MISSING_MICROPHONE);
      meter.connect(context, stream);

      const chunks: Blob[] = [];
      const started = performance.now();
      const current = new MediaRecorder(stream);
      current.ondataavailable = (event) => chunks.push(event.data);
      current.onstop = () => {
        release();
        recorder.current = null;
        if (!mounted.current) return;
        setRecording(false);
        callbacks.current.onRecorded(
          new Blob(chunks, { type: current.mimeType }),
          (performance.now() - started) / 1000,
        );
      };
      current.start();
      recorder.current = current;
      setSeconds(0);
      setRecording(true);
    } catch (error) {
      callbacks.current.onError(microphoneError(error));
    } finally {
      starting.current = false;
    }
  }, [meter]);

  useEffect(() => {
    if (!recording) return;
    const started = performance.now();
    const timer = setInterval(() => {
      const elapsed = (performance.now() - started) / 1000;
      setSeconds(elapsed);
      if (elapsed >= maxSeconds) stop();
    }, 200);
    return () => clearInterval(timer);
  }, [recording, maxSeconds, stop]);

  // Release the microphone if the component goes away while recording.
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      stop();
    };
  }, [stop]);

  return { recording, seconds, meter, start, stop };
}
