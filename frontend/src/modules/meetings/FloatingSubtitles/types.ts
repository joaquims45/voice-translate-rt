import type { Meeting } from "@/types";

export interface FloatingSubtitlesProps {
  window: Window;
  meeting: Meeting | null;
  active: boolean;
}
