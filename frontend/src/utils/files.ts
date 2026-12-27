export function downloadAudio(audio: Blob, createdAt: number): void {
  const url = URL.createObjectURL(audio);
  const link = document.createElement("a");
  link.href = url;
  // Local date and time, without characters that Windows rejects.
  const stamp = new Date(createdAt).toLocaleString("sv").replace(/[: ]/g, "-");
  link.download = `traduccion_${stamp}.wav`;
  link.click();
  // The browser needs the address until the download starts.
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}
