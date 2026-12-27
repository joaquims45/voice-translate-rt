import { useCallback, useEffect, useState } from "react";

// Chrome also lists the default devices under these names.
const ALIASES = ["", "default", "communications"];

/** The browser hides them until the user allows the microphone once. */
export function useMicrophones() {
  const [microphones, setMicrophones] = useState<MediaDeviceInfo[]>([]);

  const refresh = useCallback(async () => {
    const devices = await navigator.mediaDevices.enumerateDevices().catch(() => []);
    setMicrophones(
      devices.filter((d) => d.kind === "audioinput" && !ALIASES.includes(d.deviceId)),
    );
  }, []);

  useEffect(() => {
    void refresh();
    navigator.mediaDevices.addEventListener("devicechange", refresh);
    return () => navigator.mediaDevices.removeEventListener("devicechange", refresh);
  }, [refresh]);

  return { microphones, refresh };
}
