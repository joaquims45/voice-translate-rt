import type { Track, Turn } from "@/types";

/** Turn a free-form name into one the API accepts: letters, digits, "_" and "-". */
export function toVoiceName(text: string): string {
  return text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .slice(0, 64);
}

export function formatClock(seconds: number): string {
  const whole = Math.floor(seconds);
  return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, "0")}`;
}

export function formatSeconds(seconds: number): string {
  return `${seconds.toFixed(1).replace(".", ",")} s`;
}

export function voiceLabel(voice: string): string {
  const text = voice.replace(/[_-]+/g, " ").trim();
  if (!text) return voice || "Voz genérica";
  return text[0]!.toUpperCase() + text.slice(1);
}

export function formatBytes(bytes: number): string {
  if (bytes < 1_000_000) return `${Math.round(bytes / 1000)} kB`;
  return `${(bytes / 1_000_000).toFixed(1).replace(".", ",")} MB`;
}

export function toTrack({ id, voice, target }: Pick<Turn, "id" | "voice" | "target">): Track {
  return { id, title: target, voice };
}

export function formatTime(date: number): string {
  return new Date(date).toLocaleTimeString("es", { hour: "2-digit", minute: "2-digit" });
}

export function formatDate(date: number): string {
  return new Date(date).toLocaleString("es", { dateStyle: "long", timeStyle: "short" });
}
