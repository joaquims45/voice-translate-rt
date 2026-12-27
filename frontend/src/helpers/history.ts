import type { HistoryEntry } from "@/services/historyDb";
import { voiceLabel } from "./format";

const simplify = (text: string) =>
  text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();

/** Entries with every word of the query, ignoring accents and case. */
export function searchEntries(entries: HistoryEntry[], query: string): HistoryEntry[] {
  const words = simplify(query).split(/\s+/).filter(Boolean);
  return entries.filter(({ source, target, voice }) => {
    const text = simplify(`${source} ${target} ${voiceLabel(voice)}`);
    return words.every((word) => text.includes(word));
  });
}

function dayLabel(date: Date, now: Date): string {
  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  if (date.toDateString() === now.toDateString()) return "Hoy";
  if (date.toDateString() === yesterday.toDateString()) return "Ayer";
  const text = date.toLocaleDateString("es", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: date.getFullYear() === now.getFullYear() ? undefined : "numeric",
  });
  return text[0]!.toUpperCase() + text.slice(1);
}

/** Groups consecutive entries of the same day. */
export function groupByDay(entries: HistoryEntry[], now = new Date()) {
  const days: { label: string; entries: HistoryEntry[] }[] = [];
  for (const entry of entries) {
    const label = dayLabel(new Date(entry.createdAt), now);
    const last = days.at(-1);
    if (last?.label === label) last.entries.push(entry);
    else days.push({ label, entries: [entry] });
  }
  return days;
}
