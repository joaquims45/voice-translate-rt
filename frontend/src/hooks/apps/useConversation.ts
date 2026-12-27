import { useCallback, useEffect, useRef, useState } from "react";

import { encodeWav } from "@/helpers/wav";
import { LevelMeter } from "@/lib/levelMeter";
import { Segmenter, type SEGMENTER_DEFAULTS } from "@/lib/segmenter";
import { microphoneError, MISSING_MICROPHONE, openMicrophone } from "@/utils/microphone";

// Runs in the audio thread; only groups samples and hands them over.
const WORKLET = `
registerProcessor("capture", class extends AudioWorkletProcessor {
  constructor() { super(); this.block = new Float32Array(1024); this.used = 0; }
  process([input]) {
    const samples = input[0];
    if (samples) {
      this.block.set(samples, this.used);
      this.used += samples.length;
      if (this.used >= this.block.length) {
        this.port.postMessage(this.block);
        this.block = new Float32Array(1024);
        this.used = 0;
      }
    }
    return true;
  }
});`;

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
  const session = useRef<{ close: (deliver: boolean) => void } | null>(null);
  const starting = useRef(false);
  const mounted = useRef(true);

  useEffect(() => {
    callbacks.current = options;
  });

  const start = useCallback(async () => {
    if (starting.current || session.current) return;
    starting.current = true;
    let stream: MediaStream | undefined;
    let context: AudioContext | undefined;
    const release = () => {
      meter.disconnect();
      stream?.getTracks().forEach((track) => track.stop());
      void context?.close();
    };
    try {
      const opened = await openMicrophone(callbacks.current.microphone, {
        echoCancellation: true,
        noiseSuppression: true,
        channelCount: 1,
      });
      stream = opened.stream;
      context = new AudioContext();
      const url = URL.createObjectURL(new Blob([WORKLET], { type: "text/javascript" }));
      await context.audioWorklet.addModule(url).finally(() => URL.revokeObjectURL(url));
      if (!mounted.current) return release();
      if (opened.missing) callbacks.current.onError(MISSING_MICROPHONE);

      const rate = context.sampleRate;
      const segmenter = new Segmenter(
        rate,
        (samples) => callbacks.current.onPhrase(encodeWav(samples, rate)),
        callbacks.current.segmenter,
      );
      const capture = new AudioWorkletNode(context, "capture", { numberOfOutputs: 0 });
      capture.port.onmessage = (event: MessageEvent<Float32Array>) => {
        if (callbacks.current.isMuted()) segmenter.reset();
        else segmenter.push(event.data);
        setSpeaking(segmenter.speaking);
      };
      context.createMediaStreamSource(stream).connect(capture);
      meter.connect(context, stream);

      session.current = {
        close(deliver) {
          capture.port.onmessage = null;
          if (deliver) segmenter.flush();
          release();
          session.current = null;
        },
      };
      setListening(true);
    } catch (error) {
      release();
      callbacks.current.onError(microphoneError(error));
    } finally {
      starting.current = false;
    }
  }, [meter]);

  const stop = useCallback(() => {
    session.current?.close(true);
    setListening(false);
    setSpeaking(false);
  }, []);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      session.current?.close(false);
    };
  }, []);

  return { listening, speaking, meter, start, stop };
}
