import { useCallback, useEffect, useRef, useState } from "react";

function microphoneError(error: unknown): string {
  const name = error instanceof DOMException ? error.name : "";
  if (name === "NotAllowedError") {
    return "El navegador no tiene permiso para usar el micrófono. Habilitalo desde el candado de la barra de direcciones.";
  }
  if (name === "NotFoundError") return "No se encontró ningún micrófono.";
  return "No se pudo usar el micrófono.";
}

interface Options {
  maxSeconds: number;
  onRecorded: (audio: Blob) => void;
  onError: (message: string) => void;
}

export function useRecorder({ maxSeconds, onRecorded, onError }: Options) {
  const [recording, setRecording] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const recorder = useRef<MediaRecorder | null>(null);
  const starting = useRef(false);
  const mounted = useRef(true);
  const callbacks = useRef({ onRecorded, onError });

  useEffect(() => {
    callbacks.current = { onRecorded, onError };
  });

  const stop = useCallback(() => {
    if (recorder.current?.state === "recording") recorder.current.stop();
  }, []);

  const start = useCallback(async () => {
    if (starting.current || recorder.current) return;
    starting.current = true;
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const release = () => stream.getTracks().forEach((track) => track.stop());
      if (!mounted.current) return release();

      const chunks: Blob[] = [];
      const current = new MediaRecorder(stream);
      current.ondataavailable = (event) => chunks.push(event.data);
      current.onstop = () => {
        release();
        recorder.current = null;
        if (!mounted.current) return;
        setRecording(false);
        callbacks.current.onRecorded(new Blob(chunks, { type: current.mimeType }));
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
  }, []);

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

  return { recording, seconds, start, stop };
}
