/** Measures the volume of a microphone, for drawing it. */
export class LevelMeter {
  private analyser: AnalyserNode | null = null;
  private samples = new Float32Array(1024);

  connect(context: AudioContext, stream: MediaStream): void {
    this.analyser = context.createAnalyser();
    this.analyser.fftSize = this.samples.length;
    context.createMediaStreamSource(stream).connect(this.analyser);
  }

  disconnect(): void {
    this.analyser = null;
  }

  /** From 0 to 1, with quiet speech already visible. */
  readonly read = (): number => {
    if (!this.analyser) return 0;
    this.analyser.getFloatTimeDomainData(this.samples);
    const power = this.samples.reduce((sum, x) => sum + x * x, 0) / this.samples.length;
    return Math.min(1, Math.sqrt(Math.sqrt(power)) * 1.5);
  };
}
