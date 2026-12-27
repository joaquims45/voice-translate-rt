import type { Meeting } from "@/types";

export interface TranscriptProps {
  meeting: Meeting;
  /** Keep the newest line in sight. */
  follow?: boolean;
  onRename: (id: number, name: string) => void;
}
