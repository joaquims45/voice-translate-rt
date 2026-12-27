import { encodeWav, raiseVolume } from "@/helpers/wav";
import type { LevelMeter } from "./levelMeter";
import { Segmenter, type SEGMENTER_DEFAULTS } from "./segmenter";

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
  segmenter: Partial<typeof SEGMENTER_DEFAULTS>;
  /** By default, that of the sound card. */
  sampleRate?: number;
  meter?: LevelMeter;
  /** Raise the volume of quiet phrases. */
  raise?: boolean;
  /** While true, the audio is ignored. */
  isMuted: () => boolean;
  onPhrase: (audio: Blob, seconds: number) => void;
  onSpeaking?: (speaking: boolean) => void;
}

export interface PhraseCapture {
  /** Also stops the stream. `deliver` sends what was being said. */
  close: (deliver: boolean) => void;
}

/** Splits a live stream into phrases, each one delivered as a WAV file. */
export async function capturePhrases(
  stream: MediaStream,
  { segmenter: options, sampleRate, meter, raise, isMuted, onPhrase, onSpeaking }: Options,
): Promise<PhraseCapture> {
  const context = new AudioContext({ sampleRate });
  const release = () => {
    meter?.disconnect();
    stream.getTracks().forEach((track) => track.stop());
    void context.close();
  };
  try {
    const url = URL.createObjectURL(new Blob([WORKLET], { type: "text/javascript" }));
    await context.audioWorklet.addModule(url).finally(() => URL.revokeObjectURL(url));
    // The user action that started this may have been spent choosing what to share.
    void context.resume();

    const rate = context.sampleRate;
    const segmenter = new Segmenter(
      rate,
      (samples) =>
        onPhrase(encodeWav(raise ? raiseVolume(samples) : samples, rate), samples.length / rate),
      options,
    );
    const capture = new AudioWorkletNode(context, "capture", {
      numberOfOutputs: 0,
      channelCount: 1,
      channelCountMode: "explicit",
    });
    capture.port.onmessage = (event: MessageEvent<Float32Array>) => {
      if (isMuted()) segmenter.reset();
      else segmenter.push(event.data);
      onSpeaking?.(segmenter.speaking);
    };
    context.createMediaStreamSource(stream).connect(capture);
    meter?.connect(context, stream);

    return {
      close(deliver) {
        capture.port.onmessage = null;
        if (deliver) segmenter.flush();
        release();
      },
    };
  } catch (error) {
    release();
    throw error;
  }
}
