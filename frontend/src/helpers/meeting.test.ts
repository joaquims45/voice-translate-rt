import { expect, test } from "vitest";

import { ME, type Meeting, type MeetingLine } from "@/types";
import { addLines, groupLines, meetingText, personName, renamePerson } from "./meeting";

const line = (at: number, person: number | null, text = "x"): MeetingLine => ({
  id: String(at),
  at,
  person,
  source: `${text}-en`,
  target: text,
});
const EMPTY: Meeting = { id: "m", startedAt: 0, people: [], lines: [] };

test("orders lines by when they were said and adds the people", () => {
  const meeting = addLines(addLines(EMPTY, [line(5, 1)]), [line(2, ME), line(7, null)]);
  expect(meeting.lines.map((l) => l.at)).toEqual([2, 5, 7]);
  expect(meeting.people).toEqual([
    { id: 1, name: "Persona 1" },
    { id: ME, name: "Vos" },
  ]);
  expect(personName(meeting.people, null)).toBe("Sin identificar");
});

test("renames, and merges when the name is already taken", () => {
  const meeting = addLines(EMPTY, [line(1, 1), line(2, 2)]);
  const renamed = renamePerson(meeting, 1, " Ana ");
  expect(personName(renamed.people, 1)).toBe("Ana");
  expect(renamePerson(renamed, 1, "  ")).toBe(renamed);

  const merged = renamePerson(renamed, 2, "ana");
  expect(merged.people).toEqual([{ id: 1, name: "Ana" }]);
  expect(merged.lines.map((l) => l.person)).toEqual([1, 1]);
});

test("groups consecutive lines of the same person", () => {
  const lines = [line(0, 1), line(10, 1), line(20, 2), line(30, 1), line(60_000, 1)];
  expect(groupLines(lines).map((b) => b.length)).toEqual([2, 1, 1, 1]);
});

test("exports the text with both languages", () => {
  const text = meetingText(addLines(EMPTY, [line(0, 1, "Hola."), line(5, 1, "Chau.")]));
  expect(text).toContain("Persona 1\nHola. Chau.\n(Hola.-en Chau.-en)\n");
});
