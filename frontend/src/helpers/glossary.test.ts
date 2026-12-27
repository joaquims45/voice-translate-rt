import { expect, test } from "vitest";

import { addTerms } from "./glossary";

test("adds several terms without repeating them", () => {
  expect(addTerms(["React"], " Docker, React ,, Node.js")).toEqual(["React", "Docker", "Node.js"]);
});

test.each([
  ["# nota", /#/],
  ["a".repeat(41), /40/],
  [Array.from({ length: 61 }, (_, i) => `t${i}`).join(), /60/],
])("rejects %j", (text, message) => {
  expect(addTerms([], text)).toMatch(message);
});
