import { expect, test } from "vitest";

import type { HistoryEntry } from "@/services/historyDb";
import { groupByDay, searchEntries } from "./history";

const entry = (date: Date, source = "", target = "", voice = ""): HistoryEntry => ({
  id: date.toISOString() + source,
  createdAt: date.getTime(),
  voice,
  source,
  target,
  audio: new Blob(),
  duration: 1,
});

test("groupByDay", () => {
  const now = new Date(2026, 0, 1, 0, 30);
  const days = groupByDay(
    [
      entry(new Date(2026, 0, 1, 0, 10)),
      entry(new Date(2025, 11, 31, 23, 50)),
      entry(new Date(2025, 11, 31, 8, 0)),
      entry(new Date(2025, 11, 24, 8, 0)),
    ],
    now,
  );
  expect(days.map((d) => [d.label, d.entries.length])).toEqual([
    ["Hoy", 1],
    ["Ayer", 2],
    ["Miércoles, 24 de diciembre de 2025", 1],
  ]);
});

test("searchEntries ignores accents, case and word order", () => {
  const day = new Date(2026, 0, 1);
  const all = [
    entry(day, "La reunión es mañana", "The meeting is tomorrow"),
    entry(day, "Buenas", "Hello", "mi_voz"),
  ];
  const search = (query: string) => searchEntries(all, query).map((e) => e.target);
  expect(search("MANANA meeting")).toEqual(["The meeting is tomorrow"]);
  expect(search("mi voz")).toEqual(["Hello"]);
  expect(search("  ")).toHaveLength(2);
  expect(search("reunión buenas")).toEqual([]);
});
