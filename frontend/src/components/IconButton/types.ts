import type { ComponentProps, ReactNode } from "react";

export interface IconButtonProps extends Omit<ComponentProps<"button">, "aria-label"> {
  /** Read by screen readers and shown when hovering. */
  label: string;
  children: ReactNode;
}
