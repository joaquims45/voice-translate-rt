import { useCallback, useEffect, useState } from "react";

interface DocumentPictureInPicture {
  requestWindow: (options: { width: number; height: number }) => Promise<Window>;
}

const api = () =>
  (window as { documentPictureInPicture?: DocumentPictureInPicture }).documentPictureInPicture;

/** A small window that stays on top of the others, such as that of the meeting. */
export function useFloatingWindow() {
  const [floating, setFloating] = useState<Window | null>(null);

  /** Must be called from a user action. */
  const open = useCallback(async () => {
    const opened = await api()!.requestWindow({ width: 520, height: 260 });
    opened.document.documentElement.lang = "es";
    opened.document.title = "Subtítulos";
    // The styles of the page do not reach the new window.
    document.querySelectorAll('style:not([data-emotion]), link[rel="stylesheet"]').forEach((node) => {
      const copy = node.cloneNode(true);
      // The new document has no address of its own to complete this one.
      if (node instanceof HTMLLinkElement) (copy as HTMLLinkElement).href = node.href;
      opened.document.head.append(copy);
    });
    opened.addEventListener("pagehide", () => setFloating(null));
    setFloating(opened);
  }, []);

  const close = useCallback(() => {
    floating?.close();
    setFloating(null);
  }, [floating]);

  useEffect(() => () => floating?.close(), [floating]);

  return { supported: api() !== undefined, floating, open, close };
}
