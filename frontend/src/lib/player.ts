const PAUSE_SECONDS = 0.15;

/** Plays WAV files one after another, in the order they are added. */
export class Player {
  private context: AudioContext | null = null;
  private last: Promise<void> = Promise.resolve();
  private nextStart = 0;
  private sources = new Set<AudioBufferSourceNode>();
  private generation = 0;

  /** Browsers only allow sound after a user action: call this from one. */
  unlock(): void {
    this.context ??= new AudioContext();
    void this.context.resume();
  }

  get playing(): boolean {
    return this.sources.size > 0;
  }

  add(wav: Uint8Array<ArrayBuffer>): void {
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
        source.connect(context.destination);
        source.onended = () => this.sources.delete(source);
        const start = Math.max(context.currentTime, this.nextStart);
        source.start(start);
        this.nextStart = start + buffer.duration + PAUSE_SECONDS;
        this.sources.add(source);
      })
      .catch(() => undefined);
  }

  stop(): void {
    this.generation++;
    this.sources.forEach((source) => source.stop());
    this.sources.clear();
    this.nextStart = 0;
  }
}
