import { useEffect, useState } from "react";

import { listEntries, onHistoryChange, type HistoryEntry } from "@/services/historyDb";

/** The saved translations, kept up to date. */
export function useHistory() {
  const [entries, setEntries] = useState<HistoryEntry[] | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let current = 0;
    async function load() {
      const request = ++current;
      try {
        const all = await listEntries();
        if (request === current) setEntries(all);
      } catch {
        if (request === current) setFailed(true);
      }
    }
    void load();
    const stop = onHistoryChange(load);
    return () => {
      current = -1;
      stop();
    };
  }, []);

  return { entries, failed };
}
