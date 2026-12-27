import type { ReactNode } from "react";

import type { Turn } from "@/types";

export interface TurnCardProps {
  turn: Turn;
  /** Extra buttons, after the usual ones. */
  children?: ReactNode;
}
