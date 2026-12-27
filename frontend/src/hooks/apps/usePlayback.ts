import { useSyncExternalStore } from "react";

import type { PlaybackState } from "@/lib/playback";
import { playback } from "@/services/playback";

/** Renders again only when the selected value changes. */
export function usePlayback<T>(select: (state: PlaybackState) => T): T {
  return useSyncExternalStore(playback.subscribe, () => select(playback.getState()));
}
