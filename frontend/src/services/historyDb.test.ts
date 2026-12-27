import "fake-indexeddb/auto";
import { beforeEach, expect, test, vi } from "vitest";

import type { Turn } from "@/types";
import {
  addEntry,
  clearEntries,
  deleteEntry,
  deleteMeeting,
  getMeeting,
  listEntries,
  listMeetings,
  onHistoryChange,
  saveMeeting,
} from "./historyDb";

const turn = (id: string, createdAt: number): Turn => ({
  id,
  createdAt,
  voice: "",
  source: "Hola",
  target: "Hello",
  audio: new Blob(["sound"]),
  duration: 1.5,
  firstAudio: 3,
});

beforeEach(clearEntries);

test("lists the newest first, with its audio", async () => {
  await addEntry(turn("a", 1));
  await addEntry(turn("c", 3));
  await addEntry(turn("b", 2));
  const entries = await listEntries();
  expect(entries.map((e) => e.id)).toEqual(["c", "b", "a"]);
  expect(await entries[0]!.audio.text()).toBe("sound");
});

test("a turn without audio is not saved", async () => {
  await addEntry({ ...turn("a", 1), audio: undefined });
  expect(await listEntries()).toEqual([]);
});

test("deletes one and tells who is listening", async () => {
  await addEntry(turn("a", 1));
  await addEntry(turn("b", 2));
  const listener = vi.fn();
  const stop = onHistoryChange(listener);
  await deleteEntry("a");
  stop();
  await clearEntries();
  expect(listener).toHaveBeenCalledOnce();
});

test("lack of space reaches the caller", async () => {
  const put = vi.spyOn(IDBObjectStore.prototype, "put").mockImplementation(() => {
    throw new DOMException("Full", "QuotaExceededError");
  });
  await expect(addEntry(turn("a", 1))).rejects.toThrow("Full");
  put.mockRestore();
  expect(await listEntries()).toEqual([]);
});

test("the history survives the upgrade that adds meetings", async () => {
  // A database of its own, as the module keeps the other one open.
  vi.resetModules();
  vi.stubGlobal("indexedDB", new IDBFactory());
  await new Promise<void>((resolve) => {
    const request = indexedDB.open("voice-translate-rt", 1);
    request.onupgradeneeded = () => {
      const store = request.result.createObjectStore("turns", { keyPath: "id" });
      store.createIndex("createdAt", "createdAt");
      store.put({ id: "old", createdAt: 1 });
    };
    request.onsuccess = () => {
      request.result.close();
      resolve();
    };
  });
  const db = await import("./historyDb");
  expect((await db.listEntries()).map((e) => e.id)).toEqual(["old"]);
  expect(await db.listMeetings()).toEqual([]);
  vi.unstubAllGlobals();
});

test("meetings", async () => {
  const meeting = (id: string, startedAt: number) => ({ id, startedAt, people: [], lines: [] });
  await saveMeeting(meeting("a", 1));
  await saveMeeting(meeting("b", 2));
  expect((await listMeetings()).map((m) => m.id)).toEqual(["b", "a"]);
  await deleteMeeting("a");
  expect(await getMeeting("a")).toBeUndefined();
  await deleteMeeting("b");
});
