import { openDB, type DBSchema, type IDBPDatabase } from "idb";

import type { Turn } from "@/types";

/** A finished translation. */
export type HistoryEntry = Pick<Turn, "id" | "createdAt" | "voice" | "source" | "target"> &
  Required<Pick<Turn, "audio" | "duration">>;

interface Schema extends DBSchema {
  turns: { key: string; value: HistoryEntry; indexes: { createdAt: number } };
}

let connection: Promise<IDBPDatabase<Schema>> | null = null;

function open(): Promise<IDBPDatabase<Schema>> {
  connection ??= openDB<Schema>("voice-translate-rt", 1, {
    upgrade(db) {
      db.createObjectStore("turns", { keyPath: "id" }).createIndex("createdAt", "createdAt");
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
