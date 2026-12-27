import { expect, test } from "vitest";

import { DEFAULT_SETTINGS } from "@/services/settingsStorage";
import { appReducer } from "./AppReducer";

const STATE = { settings: DEFAULT_SETTINGS, notice: null };

test("changes only the given settings", () => {
  const next = appReducer(STATE, { type: "settings", changes: { voice: "mi_voz" } });
  expect(next.settings).toEqual({ ...DEFAULT_SETTINGS, voice: "mi_voz" });
  expect(STATE.settings.voice).toBe("");
});

test("shows the last notice until it is dismissed", () => {
  const notice = { kind: "error", text: "Algo falló" } as const;
  const shown = appReducer(STATE, { type: "notify", notice });
  expect(shown.notice).toBe(notice);
  expect(appReducer(shown, { type: "dismiss" }).notice).toBeNull();
});
