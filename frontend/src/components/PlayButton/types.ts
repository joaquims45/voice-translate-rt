import type { Track } from "@/types";

export interface PlayButtonProps {
  track: Track;
  source: Blob | string;
  /** What is played, for screen readers: "Reproducir <name>". */
  name: string;
}
