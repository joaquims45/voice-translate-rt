export const SEGMENTER_DEFAULTS = {
  /** Silence that ends a phrase. */
  silenceSeconds: 0.7,
  /** After this long, a shorter silence is enough... */
  longSeconds: 12,
  longSilenceSeconds: 0.25,
  /** ...and at this point the phrase is cut anyway. */
  maxSeconds: 25,
  /** Sounds shorter than this are clicks or knocks, not speech. */
  minSpeechSeconds: 0.3,
  /** Audio kept from before the speech was noticed, so its start is not lost. */
  preRollSeconds: 0.4,
  minLevel: 0.01,
  noiseRatio: 3,
  /** The background noise is the lowest volume in this period. */
  noiseSeconds: 3,
};

/**
 * Splits a stream of audio blocks into phrases, by looking for pauses.
 *
 * It compares the volume with the background noise, which it keeps estimating.
 * It does not need to be exact: Whisper discards phrases without speech.
 */
export class Segmenter {
  private readonly options: typeof SEGMENTER_DEFAULTS;
  private blocks: Float32Array[] = [];
  private seconds = 0;
  private loudSeconds = 0;
  private quietSeconds = 0;
  private levels: number[] = [];
  private active = false;

  constructor(
    private readonly sampleRate: number,
    private readonly onPhrase: (samples: Float32Array) => void,
    options: Partial<typeof SEGMENTER_DEFAULTS> = {},
  ) {
    this.options = { ...SEGMENTER_DEFAULTS, ...options };
  }

  get speaking(): boolean {
    return this.active && this.loudSeconds >= this.options.minSpeechSeconds;
  }

  push(block: Float32Array): void {
    const o = this.options;
    const duration = block.length / this.sampleRate;
    const level = Math.sqrt(block.reduce((sum, x) => sum + x * x, 0) / block.length);
    // Speech always has brief gaps between sounds, so even while somebody is
    // talking the lowest recent volume is that of the background.
    this.levels.push(level);
    if (this.levels.length * duration > o.noiseSeconds) this.levels.shift();
    const noise = Math.min(...this.levels);
    const loud = level > Math.max(o.minLevel, noise * o.noiseRatio);

    this.blocks.push(block);
    this.seconds += duration;

    if (!this.active) {
      if (!loud) return this.trimPreRoll();
      this.active = true;
    }
    if (loud) {
      this.loudSeconds += duration;
      this.quietSeconds = 0;
    } else {
      this.quietSeconds += duration;
    }

    const pause = this.seconds > o.longSeconds ? o.longSilenceSeconds : o.silenceSeconds;
    if (this.quietSeconds >= pause || this.seconds >= o.maxSeconds) this.flush();
  }

  /** End the current phrase now. */
  flush(): void {
    const { blocks, speaking } = this;
    this.reset();
    if (!speaking) return;
    const samples = new Float32Array(blocks.reduce((sum, b) => sum + b.length, 0));
    let offset = 0;
    for (const block of blocks) {
      samples.set(block, offset);
      offset += block.length;
    }
    this.onPhrase(samples);
  }

  /** Discard the current phrase. */
  reset(): void {
    this.blocks = [];
    this.seconds = this.loudSeconds = this.quietSeconds = 0;
    this.active = false;
  }

  private trimPreRoll(): void {
    let first = this.blocks[0]!.length / this.sampleRate;
    while (this.seconds - first >= this.options.preRollSeconds) {
      this.blocks.shift();
      this.seconds -= first;
      first = this.blocks[0]!.length / this.sampleRate;
    }
  }
}
