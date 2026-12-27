import { expect, test } from "vitest";

import { currentStep } from "./steps";

const IDLE = { speaking: false, listening: false, stage: null, sounding: false };

test.each([
  [{}, null],
  [{ listening: true }, "Escuchando"],
  [{ stage: "transcribing" }, "Transcribiendo"],
  [{ stage: "generating", listening: true }, "Generando voz"],
  [{ stage: "generating", sounding: true }, "Hablando"],
  [{ speaking: true, sounding: true, stage: "translating" }, "Escuchando"],
] as const)("%j -> %s", (activity, step) => {
  expect(currentStep({ ...IDLE, ...activity })).toBe(step);
});
