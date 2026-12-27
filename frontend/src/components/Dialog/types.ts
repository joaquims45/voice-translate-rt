import type { ReactNode } from "react";

export interface DialogProps {
  title: string;
  description?: string;
  /** While true, it cannot be closed. */
  busy?: boolean;
  onClose: () => void;
  children: ReactNode;
}
