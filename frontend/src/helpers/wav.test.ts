import { expect, test } from "vitest";

import { encodeWav, joinWavs, raiseVolume } from "./wav";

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

test("raiseVolume helps quiet speech without distorting", () => {
  expect(raiseVolume(new Float32Array([0.01, -0.01]))[0]).toBeCloseTo(0.1);
  // One loud click limits how much the rest can be raised.
  expect(Math.max(...raiseVolume(new Float32Array([0.5, ...Array(999).fill(0)])))).toBeCloseTo(0.95);
  const loud = new Float32Array([0.5, -0.5]);
  expect(raiseVolume(loud)).toBe(loud);
  const silence = new Float32Array(4);
  expect(raiseVolume(silence)).toBe(silence);
});
