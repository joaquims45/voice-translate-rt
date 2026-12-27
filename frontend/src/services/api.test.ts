import { describe, expect, test } from "vitest";

import { errorMessage } from "./api";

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
