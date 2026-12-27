/** How alike two voices must be to belong to the same person. */
const SAME_PERSON = 0.35;
/** A short phrase describes a voice poorly, so it needs less to match... */
const PROBABLY_SAME_PERSON = 0.2;
/** ...and is not enough to add somebody new. */
const MIN_SECONDS = 2;
/** So that one long speech does not fix the voice for good. */
const MAX_WEIGHT_SECONDS = 8;

const length = (v: number[]) => Math.hypot(...v);
const similarity = (a: number[], b: number[]) =>
  a.reduce((sum, x, i) => sum + x * b[i]!, 0) / (length(a) * length(b) || 1);

/**
 * Recognises people from one phrase to the next by their voice. The thresholds
 * were measured with recorded meetings (see AGENTS.md). Nothing is stored: it
 * is forgotten when the meeting ends.
 */
export class SpeakerBook {
  private voices = new Map<number, number[]>();
  private next = 1;

  /** Returns a number for the person, or null if it is not clear who it is. */
  identify(embedding: number[], seconds: number): number | null {
    let best: number | null = null;
    let score = -1;
    for (const [id, voice] of this.voices) {
      const alike = similarity(embedding, voice);
      if (alike > score) [best, score] = [id, alike];
    }

    if (seconds < MIN_SECONDS) return score >= PROBABLY_SAME_PERSON ? best : null;
    const weighted = embedding.map((x) => x * Math.min(seconds, MAX_WEIGHT_SECONDS));
    if (best !== null && score >= SAME_PERSON) {
      this.add(best, weighted);
      return best;
    }
    const id = this.next++;
    this.voices.set(id, weighted);
    return id;
  }

  /** Two numbers turned out to be the same person. */
  merge(from: number, into: number): void {
    const voice = this.voices.get(from);
    if (!voice || from === into) return;
    this.voices.delete(from);
    if (this.voices.has(into)) this.add(into, voice);
    else this.voices.set(into, voice);
  }

  private add(id: number, weighted: number[]): void {
    const voice = this.voices.get(id)!;
    this.voices.set(
      id,
      voice.map((x, i) => x + weighted[i]!),
    );
  }
}
