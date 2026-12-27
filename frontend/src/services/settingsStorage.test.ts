import { expect, test } from "vitest";

import { DEFAULT_SETTINGS, parseSettings } from "./settingsStorage";

test.each([null, "", "{broken", "null", "3", "[]"])("damaged settings %j", (text) => {
  expect(parseSettings(text)).toEqual(DEFAULT_SETTINGS);
});

test("keeps what is valid and drops the rest", () => {
  const text = JSON.stringify({
    voice: "mi_voz",
    mode: "nope",
    volume: 4,
    saveHistory: false,
    constructor: "x",
  });
  expect(parseSettings(text)).toEqual({
    ...DEFAULT_SETTINGS,
    voice: "mi_voz",
    saveHistory: false,
  });
});
