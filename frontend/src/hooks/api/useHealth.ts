import { useEffect, useState } from "react";

import { isReady } from "@/services/api";

/** Asks often while the models load, and now and then afterwards. */
export function useHealth(): boolean {
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    let cancelled = false;
    async function check() {
      const ok = await isReady();
      if (cancelled) return;
      setReady(ok);
      timer = setTimeout(check, ok ? 30_000 : 3_000);
    }
    void check();
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, []);

  return ready;
}
