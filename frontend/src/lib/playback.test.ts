import { afterEach, beforeEach, expect, test, vi } from "vitest";

import { Playback } from "./playback";

class FakeAudio extends EventTarget {
  paused = true;
  currentTime = 0;
  duration = 2;
  volume = 1;
  src = "";
  play() {
    this.paused = false;
    this.dispatchEvent(new Event("play"));
    return Promise.resolve();
  }
  pause() {
    this.paused = true;
    this.dispatchEvent(new Event("pause"));
  }
  removeAttribute() {
    this.src = "";
  }
}

let sources: { onended: () => void }[] = [];

class FakeContext {
  currentTime = 0;
  resume = () => Promise.resolve();
  suspend = () => Promise.resolve();
  decodeAudioData = () => Promise.resolve({ duration: 1 });
  createGain = () => ({ gain: { value: 1 }, connect() {} });
  createBufferSource() {
    const source = { onended() {}, connect() {}, start() {}, stop() {} };
    sources.push(source);
    return source;
  }
}

const A = { id: "a", title: "One", voice: "" };
const B = { id: "b", title: "Two", voice: "" };
const WAV = new Uint8Array(4);
const settle = () => new Promise((resolve) => setTimeout(resolve));

let audio: FakeAudio;
let playback: Playback;

beforeEach(() => {
  sources = [];
  vi.stubGlobal("AudioContext", FakeContext);
  audio = new FakeAudio();
  playback = new Playback(audio as unknown as HTMLAudioElement);
});
afterEach(() => vi.unstubAllGlobals());

test("saved audio counts as audible, so the microphone is ignored", () => {
  expect(playback.audible).toBe(false);
  playback.play(A, "/sample.wav");
  expect(playback.audible).toBe(true);
  expect(playback.getState()).toMatchObject({ kind: "saved", track: A, playing: true });
  playback.toggle();
  expect(playback.audible).toBe(false);
});

test("a live translation can be replayed when it ends", async () => {
  const ticket = playback.ticket();
  playback.addLive(ticket, A, WAV);
  await settle();
  expect(playback.audible).toBe(true);
  sources[0]!.onended();
  // Waiting for the next sentence.
  expect(playback.getState()).toMatchObject({ kind: "live", playing: false });
  playback.endLive(ticket, A, new Blob(["x"]));
  expect(playback.getState()).toMatchObject({ kind: "saved", track: A, playing: false });
});

test("pausing a live translation is kept when more audio arrives", async () => {
  const ticket = playback.ticket();
  playback.addLive(ticket, A, WAV);
  await settle();
  playback.toggle();
  playback.addLive(ticket, A, WAV);
  await settle();
  expect(playback.audible).toBe(false);
  expect(playback.getState()).toMatchObject({ kind: "live", paused: true });
});

test("playing something else silences the rest of the translation", async () => {
  const ticket = playback.ticket();
  playback.addLive(ticket, A, WAV);
  await settle();
  playback.play(B, "/b.wav");
  playback.addLive(ticket, A, WAV);
  playback.endLive(ticket, A, new Blob(["x"]));
  await settle();
  expect(playback.getState()).toMatchObject({ kind: "saved", track: B, playing: true });
  expect(sources).toHaveLength(1);
});

test("a new translation interrupts a saved audio", async () => {
  playback.play(B, "/b.wav");
  playback.addLive(playback.ticket(), A, WAV);
  await settle();
  expect(audio.paused).toBe(true);
  expect(playback.getState()).toMatchObject({ kind: "live", track: A });
});

test("an unusable file is reported once and closed", () => {
  playback.onError = vi.fn();
  playback.play(A, "/broken.wav");
  audio.dispatchEvent(new Event("error"));
  audio.dispatchEvent(new Event("error"));
  expect(playback.onError).toHaveBeenCalledOnce();
  expect(playback.getState().kind).toBe("idle");
});
