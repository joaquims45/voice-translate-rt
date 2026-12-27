import { expect, test } from "vitest";

import { readLines } from "./lines";

test("readLines joins lines that arrive in pieces", async () => {
  const bytes = new TextEncoder().encode('{"a":"ñ"}\n{"b":2}\nlast');
  const stream = new ReadableStream<Uint8Array<ArrayBuffer>>({
    start(controller) {
      bytes.forEach((byte) => controller.enqueue(Uint8Array.of(byte)));
      controller.close();
    },
  });
  const lines: string[] = [];
  for await (const line of readLines(stream)) lines.push(line);
  expect(lines).toEqual(['{"a":"ñ"}', '{"b":2}', "last"]);
});
