import { useEffect, useState } from "react";

import { listMeetings, onHistoryChange } from "@/services/historyDb";
import type { Meeting } from "@/types";

/** The saved meetings, kept up to date. Null while they load; empty if they cannot be read. */
export function useMeetings(): Meeting[] | null {
  const [meetings, setMeetings] = useState<Meeting[] | null>(null);

  useEffect(() => {
    let current = 0;
    async function load() {
      const request = ++current;
      const all = await listMeetings().catch(() => []);
      if (request === current) setMeetings(all);
    }
    void load();
    const stop = onHistoryChange(load);
    return () => {
      current = -1;
      stop();
    };
  }, []);

  return meetings;
}
