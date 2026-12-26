import { describe, expect, test } from "vitest";

import { errorMessage } from "./api";
import { formatClock, formatSeconds, toVoiceName } from "./format";
import { readLines } from "./lines";
import { Segmenter } from "./segmenter";
import { encodeWav, joinWavs } from "./wav";

test.each([
  ["Mi voz", "mi_voz"],
  ["  Joaquín Núñez ", "joaquin_nunez"],
  ["../../etc", "etc"],
  ["¡!", ""],
  ["a".repeat(80), "a".repeat(64)],
])("toVoiceName(%s)", (input, expected) => {
  expect(toVoiceName(input)).toBe(expected);
});

test("formats", () => {
  expect(formatClock(0)).toBe("0:00");
  expect(formatClock(65.9)).toBe("1:05");
  expect(formatSeconds(3.97)).toBe("4,0 s");
});

describe("errorMessage", () => {
  test.each([
    [422, { detail: "No speech was detected in the audio" }, /no se detectó voz/i],
    [404, { detail: { service: "tts", error: "Voice 'x' not found" } }, /ya no existe/i],
    [503, { detail: "The tts service is unreachable" }, /cargando/i],
    [409, { detail: "Voice 'x' already exists" }, /ya existe/i],
    [413, null, /25 MB/],
    [422, { detail: [{ msg: "field required" }] }, /error 422/],
    [500, null, /error 500/],
  ])("%i %j", (status, body, expected) => {
    expect(errorMessage(status, body)).toMatch(expected);
  });
});

test("readLines joins lines that arrive in pieces", async () => {
  const bytes = new TextEncoder().encode('{"a":"ñ"}\n{"b":2}\nlast');
  const stream = new ReadableStream<Uint8Array<ArrayBuffer>>({
    start(controller) {
      bytes.forEach((byte) => controller.enqueue(Uint8Array.of(byte)));
      controller.close();
    },
  });
  const lines: string[] = [];
  for await (const line of readLines(stream)) lines.push(line);
  expect(lines).toEqual(['{"a":"ñ"}', '{"b":2}', "last"]);
});

test("joinWavs adds pauses between files", async () => {
  const wav = async (value: number) =>
    new Uint8Array(await encodeWav(new Float32Array(100).fill(value), 1000).arrayBuffer());
  const joined = await joinWavs([await wav(1), await wav(-1)], 0.05).arrayBuffer();
  const view = new DataView(joined);
  expect(joined.byteLength).toBe(44 + 250 * 2);
  expect(view.getUint32(24, true)).toBe(1000);
  expect(view.getUint32(40, true)).toBe(500);
  expect(new Int16Array(joined, 44)[99]).toBe(32767);
  expect(new Int16Array(joined, 44)[120]).toBe(0);
  expect(new Int16Array(joined, 44)[150]).toBe(-32767);
});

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
