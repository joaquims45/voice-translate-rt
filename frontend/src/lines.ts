/** Read a stream as text lines. A line may arrive split into several pieces. */
export async function* readLines(
  stream: ReadableStream<Uint8Array<ArrayBuffer>>,
): AsyncGenerator<string> {
  const reader = stream.pipeThrough(new TextDecoderStream()).getReader();
  let pending = "";
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      const lines = (pending + value).split("\n");
      pending = lines.pop()!;
      yield* lines.filter(Boolean);
    }
    if (pending) yield pending;
  } finally {
    // Also reached when the caller stops early, so the server stops working.
    await reader.cancel().catch(() => undefined);
  }
}
