import { expect, test } from "vitest";

import { SpeakerBook } from "./speakerBook";

const ANA = [1, 0, 0];
const BRUNO = [0, 1, 0];

test("recognises each person when they speak again", () => {
  const book = new SpeakerBook();
  expect(book.identify(ANA, 5)).toBe(1);
  expect(book.identify(BRUNO, 5)).toBe(2);
  expect(book.identify([0.9, 0.2, 0.3], 5)).toBe(1);
  expect(book.identify([0.1, 0.8, 0.4], 5)).toBe(2);
});

test("a short phrase never adds a person", () => {
  const book = new SpeakerBook();
  expect(book.identify(ANA, 1)).toBeNull();
  expect(book.identify(ANA, 5)).toBe(1);
  expect(book.identify(BRUNO, 1)).toBeNull();
  // Not very alike, but the only candidate.
  expect(book.identify([0.3, 0, 0.95], 1)).toBe(1);
});

test("after merging, both voices are the same person", () => {
  const book = new SpeakerBook();
  book.identify(ANA, 5);
  book.identify(BRUNO, 5);
  book.merge(2, 1);
  expect(book.identify(BRUNO, 5)).toBe(1);
  expect(book.identify(ANA, 5)).toBe(1);
  expect(book.identify([0, 0, 1], 5)).toBe(3);
});
