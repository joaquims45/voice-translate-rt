import { openDB, type DBSchema, type IDBPDatabase } from "idb";

import type { Meeting, Turn } from "@/types";

/** A finished translation. */
export type HistoryEntry = Pick<Turn, "id" | "createdAt" | "voice" | "source" | "target"> &
  Required<Pick<Turn, "audio" | "duration">>;

interface Schema extends DBSchema {
  turns: { key: string; value: HistoryEntry; indexes: { createdAt: number } };
  meetings: { key: string; value: Meeting; indexes: { startedAt: number } };
}

let connection: Promise<IDBPDatabase<Schema>> | null = null;

function open(): Promise<IDBPDatabase<Schema>> {
  connection ??= openDB<Schema>("voice-translate-rt", 2, {
    upgrade(db, version) {
      if (version < 1) {
        db.createObjectStore("turns", { keyPath: "id" }).createIndex("createdAt", "createdAt");
      }
      db.createObjectStore("meetings", { keyPath: "id" }).createIndex("startedAt", "startedAt");
    },
    blocking(_current, _blocked, event) {
      // Another tab has a newer version and needs this one out of the way.
      (event.target as IDBDatabase).close();
      connection = null;
    },
    terminated() {
      connection = null;
    },
  }).catch((error: unknown) => {
    // So that the next attempt tries to open it again.
    connection = null;
    throw error;
  });
  return connection;
}

const listeners = new Set<() => void>();

export function onHistoryChange(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

const changed = () => listeners.forEach((listener) => listener());

export async function addEntry(turn: Turn): Promise<void> {
  const { id, createdAt, voice, source, target, audio, duration } = turn;
  if (!audio || !duration) return;
  const entry = { id, createdAt, voice, source, target, audio, duration };
  await (await open()).put("turns", entry);
  changed();
}

/** Newest first. */
export async function listEntries(): Promise<HistoryEntry[]> {
  return (await (await open()).getAllFromIndex("turns", "createdAt")).reverse();
}

export async function deleteEntry(id: string): Promise<void> {
  await (await open()).delete("turns", id);
  changed();
}

export async function clearEntries(): Promise<void> {
  await (await open()).clear("turns");
  changed();
}

/** Texts and names only: neither the audio nor the voices are stored. */
export async function saveMeeting(meeting: Meeting): Promise<void> {
  await (await open()).put("meetings", meeting);
  changed();
}

export async function getMeeting(id: string): Promise<Meeting | undefined> {
  return (await open()).get("meetings", id);
}

/** Newest first. */
export async function listMeetings(): Promise<Meeting[]> {
  return (await (await open()).getAllFromIndex("meetings", "startedAt")).reverse();
}

export async function deleteMeeting(id: string): Promise<void> {
  await (await open()).delete("meetings", id);
  changed();
}
