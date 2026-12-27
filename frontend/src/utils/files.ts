function download(file: Blob, name: string, extension: string, createdAt: number): void {
  const url = URL.createObjectURL(file);
  const link = document.createElement("a");
  link.href = url;
  // Local date and time, without characters that Windows rejects.
  const stamp = new Date(createdAt).toLocaleString("sv").replace(/[: ]/g, "-");
  link.download = `${name}_${stamp}.${extension}`;
  link.click();
  // The browser needs the address until the download starts.
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

export function downloadAudio(audio: Blob, createdAt: number): void {
  download(audio, "traduccion", "wav", createdAt);
}

export function downloadText(text: string, createdAt: number): void {
  download(new Blob([text], { type: "text/plain;charset=utf-8" }), "reunion", "txt", createdAt);
}
