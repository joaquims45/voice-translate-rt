import { describe, expect, test } from "vitest";

import { Segmenter } from "./segmenter";

describe("Segmenter", () => {
  const RATE = 1000;
  // [seconds, level] pairs, in blocks of 20 ms. From 0.1 up it is speech, with a
  // brief gap every half second.
  function phrases(...audio: [number, number][]): number[] {
    const found: number[] = [];
    const segmenter = new Segmenter(RATE, (s) => found.push(s.length / RATE));
    for (const [seconds, level] of audio) {
      for (let i = 0; i < Math.round(seconds * 50); i++) {
        const volume = level >= 0.1 && i % 25 === 24 ? 0.02 : level;
        segmenter.push(new Float32Array(20).map((_, k) => (k % 2 ? volume : -volume)));
      }
    }
    return found;
  }

  test("splits on pauses and keeps the audio before the speech", () => {
    const found = phrases([2, 0.001], [2, 0.1], [1, 0.001], [3, 0.1], [1, 0.001]);
    expect(found).toHaveLength(2);
    expect(found[0]).toBeCloseTo(0.4 + 2 + 0.7, 1);
  });

  test("a short hesitation does not split the phrase", () => {
    expect(phrases([1, 0.1], [0.4, 0.001], [1, 0.1], [1, 0.001])).toHaveLength(1);
  });

  test("ignores silence, short noises and constant background noise", () => {
    expect(phrases([5, 0.001])).toEqual([]);
    expect(phrases([1, 0.001], [0.1, 0.5], [2, 0.001])).toEqual([]);
    expect(phrases([1, 0.02], [2, 0.12], [1, 0.02])).toHaveLength(1);
    // Noise that starts later, such as a fan, is soon taken as background.
    expect(phrases([5, 0.001], [40, 0.03], [2, 0.12], [1, 0.03])).toHaveLength(2);
  });

  test("long speech is cut at a brief pause, or at the limit", () => {
    expect(phrases([13, 0.1], [0.3, 0.001], [2, 0.1], [1, 0.001])).toHaveLength(2);
    expect(phrases([30, 0.1], [1, 0.001]).every((s) => s <= 25.1)).toBe(true);
  });
});
