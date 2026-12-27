import { ME, type Meeting, type MeetingLine, type Person } from "@/types";
import { formatDate, formatTime } from "./format";

export const UNKNOWN_PERSON = "Sin identificar";

export const defaultName = (id: number) => (id === ME ? "Vos" : `Persona ${id}`);

export function personName(people: Person[], id: number | null): string {
  return people.find((p) => p.id === id)?.name ?? UNKNOWN_PERSON;
}

/** Keeps the order in which things were said, whatever the order of arrival. */
export function addLines(meeting: Meeting, added: MeetingLine[]): Meeting {
  const known = new Set(meeting.people.map((p) => p.id));
  const people = [...meeting.people];
  for (const { person } of added) {
    if (person === null || known.has(person)) continue;
    known.add(person);
    people.push({ id: person, name: defaultName(person) });
  }
  const lines = [...meeting.lines, ...added].sort((a, b) => a.at - b.at);
  return { ...meeting, people, lines };
}

/** Somebody else with that name, to merge both. */
export function sameName(people: Person[], id: number, name: string): Person | undefined {
  const wanted = name.trim().toLowerCase();
  return people.find((p) => p.id !== id && p.name.toLowerCase() === wanted);
}

/**
 * Giving a person the name of another one merges them: it is how to fix a voice
 * that was taken for two people.
 */
export function renamePerson(meeting: Meeting, id: number, name: string): Meeting {
  const trimmed = name.trim();
  if (!trimmed) return meeting;
  const other = sameName(meeting.people, id, trimmed);
  if (!other) {
    const people = meeting.people.map((p) => (p.id === id ? { ...p, name: trimmed } : p));
    return { ...meeting, people };
  }
  return {
    ...meeting,
    people: meeting.people.filter((p) => p.id !== id),
    lines: meeting.lines.map((line) => (line.person === id ? { ...line, person: other.id } : line)),
  };
}

const SAME_BLOCK_MS = 30_000;

/** Consecutive lines of the same person, to show the name only once. */
export function groupLines(lines: MeetingLine[]): MeetingLine[][] {
  const blocks: MeetingLine[][] = [];
  for (const line of lines) {
    const first = blocks.at(-1)?.[0];
    if (first && first.person === line.person && line.at - first.at < SAME_BLOCK_MS) {
      blocks.at(-1)!.push(line);
    } else {
      blocks.push([line]);
    }
  }
  return blocks;
}

export function meetingText({ startedAt, people, lines }: Meeting): string {
  const blocks = groupLines(lines).map((block) => {
    const { at, person } = block[0]!;
    const join = (key: "source" | "target") => block.map((line) => line[key]).join(" ");
    return `[${formatTime(at)}] ${personName(people, person)}\n${join("target")}\n(${join("source")})`;
  });
  return [`Reunión del ${formatDate(startedAt)}`, ...blocks].join("\n\n") + "\n";
}
