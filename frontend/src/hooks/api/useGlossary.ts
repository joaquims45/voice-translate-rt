import { useCallback, useEffect, useState } from "react";

import { getGlossary, saveGlossary } from "@/services/api";

export function useGlossary(ready: boolean) {
  const [terms, setTerms] = useState<string[] | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!ready) return;
    let cancelled = false;
    getGlossary().then(
      (all) => {
        if (cancelled) return;
        setTerms(all);
        setError("");
      },
      (e: Error) => !cancelled && setError(e.message),
    );
    return () => {
      cancelled = true;
    };
  }, [ready]);

  const save = useCallback(async (changed: string[]) => {
    setTerms(await saveGlossary(changed));
  }, []);

  return { terms, error, save };
}
