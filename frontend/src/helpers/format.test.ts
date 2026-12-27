import { expect, test } from "vitest";

import { formatClock, formatSeconds, toVoiceName } from "./format";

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
