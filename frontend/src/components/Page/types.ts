import type { ReactNode } from "react";

export interface PageProps {
  title: string;
  description?: string;
  /** Shown next to the title. */
  actions?: ReactNode;
  children: ReactNode;
}
