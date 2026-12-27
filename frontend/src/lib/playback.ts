import type { Track } from "@/types";
import { Player } from "./player";

export interface PlaybackState {
  /** "live" is a translation still arriving; "saved" can be rewound. */
  kind: "idle" | "live" | "saved";
  track: Track | null;
  playing: boolean;
  paused: boolean;
  position: number;
  duration: number;
}

const IDLE: PlaybackState = {
  kind: "idle",
  track: null,
  playing: false,
  paused: false,
  position: 0,
  duration: 0,
};

/**
 * Every sound of the application goes through here, so that only one is heard
 * at a time and the microphone can be ignored meanwhile.
 */
export class Playback {
  onError: () => void = () => undefined;

  private readonly live = new Player<Track>(() => this.update());
  /** The translation being played, also between two of its sentences. */
  private liveTrack: Track | null = null;
  private liveEnded = true;
  private saved: Track | null = null;
  private url = "";
  private generation = 0;
  private state = IDLE;
  private readonly listeners = new Set<() => void>();

  constructor(private readonly audio: HTMLAudioElement) {
    for (const event of ["play", "pause", "timeupdate", "durationchange", "ended"]) {
      audio.addEventListener(event, () => this.update());
    }
    audio.addEventListener("error", () => {
      if (this.saved) this.fail();
    });
  }

  readonly subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  };

  readonly getState = (): PlaybackState => this.state;

  /** Whether anything is coming out of the speakers. */
  get audible(): boolean {
    return this.live.playing || !this.audio.paused;
  }

  unlock(): void {
    this.live.unlock();
  }

  setVolume(volume: number): void {
    this.live.setVolume(volume);
    this.audio.volume = volume;
  }

  /**
   * A translation asks for a ticket when it is requested. If the user stops the
   * sound or plays something else, the ticket expires and it stays silent.
   */
  ticket(): number {
    return this.generation;
  }

  addLive(ticket: number, track: Track, wav: Uint8Array<ArrayBuffer>): void {
    if (ticket !== this.generation) return;
    this.audio.pause();
    this.liveTrack = track;
    this.liveEnded = false;
    this.live.add(wav, track);
    this.update();
  }

  /** No more audio for this translation. The whole of it can now be replayed. */
  endLive(ticket: number, track: Track, audio?: Blob): void {
    if (ticket !== this.generation) return;
    this.liveEnded = true;
    if (audio) this.load(track, audio);
    this.update();
  }

  play(track: Track, source: Blob | string): void {
    this.silenceLive();
    if (this.saved?.id !== track.id) this.load(track, source);
    this.start();
  }

  toggle(): void {
    if (this.state.kind === "live") {
      if (this.live.paused) this.live.resume();
      else this.live.pause();
    } else if (this.saved) {
      if (this.audio.paused) this.start();
      else this.audio.pause();
    }
  }

  seek(seconds: number): void {
    if (this.state.kind !== "saved") return;
    this.audio.currentTime = seconds;
    this.update();
  }

  /** Silence, but leave the last audio at hand. */
  hush(): void {
    this.silenceLive();
    this.audio.pause();
    this.update();
  }

  /** Silence and forget the audio. */
  close(): void {
    this.silenceLive();
    this.audio.pause();
    this.saved = null;
    this.audio.removeAttribute("src");
    this.release();
    this.update();
  }

  private silenceLive(): void {
    this.generation++;
    this.liveTrack = null;
    this.liveEnded = true;
    this.live.stop();
  }

  private load(track: Track, source: Blob | string): void {
    this.release();
    this.saved = track;
    this.url = typeof source === "string" ? "" : URL.createObjectURL(source);
    this.audio.src = typeof source === "string" ? source : this.url;
  }

  private release(): void {
    if (this.url) URL.revokeObjectURL(this.url);
    this.url = "";
  }

  private start(): void {
    this.audio.play().catch((error: Error) => {
      // Loading another audio interrupts this one: not a failure. Neither is
      // an unusable file, which already arrives as an "error" event.
      if (error.name === "NotAllowedError") this.fail();
    });
  }

  private fail(): void {
    this.close();
    this.onError();
  }

  private update(): void {
    if (this.liveEnded && !this.live.current) this.liveTrack = null;
    const liveTrack = this.live.current ?? this.liveTrack;
    if (liveTrack) {
      const { playing, paused } = this.live;
      this.state = { ...IDLE, kind: "live", track: liveTrack, playing, paused };
    } else if (this.saved) {
      const { paused, currentTime, duration } = this.audio;
      this.state = {
        kind: "saved",
        track: this.saved,
        playing: !paused,
        paused,
        position: currentTime,
        duration: Number.isFinite(duration) ? duration : 0,
      };
    } else {
      this.state = IDLE;
    }
    this.listeners.forEach((listener) => listener());
  }
}
