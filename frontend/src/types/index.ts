/** What the server is doing with the audio being translated. */
export type Stage = "transcribing" | "translating" | "generating";

export interface Turn {
  id: string;
  createdAt: number;
  voice: string;
  source: string;
  target: string;
  /** Seconds from sending the audio until the first sound was ready. */
  firstAudio?: number;
  audio?: Blob;
  /** Length of the audio, in seconds. */
  duration?: number;
  error?: string;
  /** The original recording, kept only while the turn may need a retry. */
  request?: Blob;
}

export type Mode = "turns" | "conversation";
export type Pause = "short" | "normal" | "long";

export interface Settings {
  /** Empty for the generic voice. */
  voice: string;
  mode: Mode;
  headphones: boolean;
  pause: Pause;
  /** Device id, or empty for the default microphone. */
  microphone: string;
  saveHistory: boolean;
  volume: number;
}

/** What the player shows about an audio. */
export interface Track {
  id: string;
  title: string;
  voice: string;
}

export interface Notice {
  text: string;
  kind: "error" | "info";
}
