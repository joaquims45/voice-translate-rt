import { SETTINGS_KEY } from "@/constants";
import type { Settings } from "@/types";

export const DEFAULT_SETTINGS: Settings = {
  voice: "",
  mode: "turns",
  headphones: false,
  pause: "normal",
  microphone: "",
  saveHistory: true,
  volume: 1,
  meetingMicrophone: false,
};

const oneOf =
  (...values: string[]) =>
  (value: unknown) =>
    values.includes(value as string);
const isString = (value: unknown) => typeof value === "string";
const isBoolean = (value: unknown) => typeof value === "boolean";

const VALID: Record<keyof Settings, (value: unknown) => boolean> = {
  voice: isString,
  mode: oneOf("turns", "conversation"),
  headphones: isBoolean,
  pause: oneOf("short", "normal", "long"),
  microphone: isString,
  saveHistory: isBoolean,
  meetingMicrophone: isBoolean,
  volume: (value) => typeof value === "number" && value >= 0 && value <= 1,
};

/** Anything missing or damaged falls back to its default. */
export function parseSettings(text: string | null): Settings {
  let stored: unknown;
  try {
    stored = JSON.parse(text ?? "null");
  } catch {
    stored = null;
  }
  if (typeof stored !== "object" || stored === null) return DEFAULT_SETTINGS;
  const valid = Object.entries(stored).filter(
    ([key, value]) => Object.hasOwn(VALID, key) && VALID[key as keyof Settings](value),
  );
  return { ...DEFAULT_SETTINGS, ...Object.fromEntries(valid) };
}

export function loadSettings(): Settings {
  try {
    return parseSettings(localStorage.getItem(SETTINGS_KEY));
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function saveSettings(settings: Settings): void {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // Without storage the settings last until the page is closed.
  }
}
