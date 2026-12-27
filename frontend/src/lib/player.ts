import { PAUSE_SECONDS } from "@/constants";

/**
 * Plays WAV files one after another, in the order they are added. Each one
 * carries a label that tells what is being heard.
 */
export class Player<Label> {
  private context: AudioContext | null = null;
  private gain: GainNode | null = null;
  private last: Promise<void> = Promise.resolve();
  private nextStart = 0;
  private sources = new Map<AudioBufferSourceNode, Label>();
  private generation = 0;
  private volume = 1;
  private suspended = false;

  constructor(private readonly onChange: () => void) {}

  /** Browsers only allow sound after a user action: call this from one. */
  unlock(): void {
    if (!this.context) {
      this.context = new AudioContext();
      this.gain = this.context.createGain();
      this.gain.gain.value = this.volume;
      this.gain.connect(this.context.destination);
    }
    if (!this.suspended) void this.context.resume();
  }

  get paused(): boolean {
    return this.suspended;
  }

  get playing(): boolean {
    return this.sources.size > 0 && !this.suspended;
  }

  /** What is being heard now, even if paused. */
  get current(): Label | null {
    const [first] = this.sources.values();
    return first ?? null;
  }

  setVolume(volume: number): void {
    this.volume = volume;
    if (this.gain) this.gain.gain.value = volume;
  }

  add(wav: Uint8Array<ArrayBuffer>, label: Label): void {
    this.unlock();
    const context = this.context!;
    const generation = this.generation;
    // decodeAudioData takes ownership of the buffer, hence the copy.
    const decoded = context.decodeAudioData(wav.slice().buffer);
    this.last = Promise.all([decoded, this.last])
      .then(([buffer]) => {
        if (generation !== this.generation) return;
        const source = context.createBufferSource();
        source.buffer = buffer;
        source.connect(this.gain!);
        source.onended = () => {
          this.sources.delete(source);
          this.onChange();
        };
        const start = Math.max(context.currentTime, this.nextStart);
        source.start(start);
        this.nextStart = start + buffer.duration + PAUSE_SECONDS;
        this.sources.set(source, label);
        this.onChange();
      })
      .catch(() => undefined);
  }

  pause(): void {
    this.suspended = true;
    void this.context?.suspend();
    this.onChange();
  }

  resume(): void {
    this.suspended = false;
    void this.context?.resume();
    this.onChange();
  }

  stop(): void {
    this.generation++;
    this.sources.forEach((_, source) => source.stop());
    this.sources.clear();
    this.nextStart = 0;
    if (this.suspended) this.resume();
  }
}
