import type { Step } from "@/helpers/steps";

export interface StepsProps {
  current: Step | null;
  /** Aligned to the left and, on a phone, showing only the current step. */
  compact?: boolean;
}
