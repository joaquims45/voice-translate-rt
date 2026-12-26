import { describe, expect, test } from "vitest";

import { errorMessage } from "./api";
import { base64ToBlob, formatClock, formatSeconds, toVoiceName } from "./format";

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

test("base64ToBlob keeps the bytes", async () => {
  const blob = base64ToBlob(btoa("RIFF\x00\xff"), "audio/wav");
  expect([...new Uint8Array(await blob.arrayBuffer())]).toEqual([82, 73, 70, 70, 0, 255]);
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
