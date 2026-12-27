import type { ComponentProps, ReactNode } from "react";

export interface TextFieldProps extends ComponentProps<"input"> {
  label: string;
  hideLabel?: boolean;
  error?: string;
  /** Shown inside the box, before the text. */
  icon?: ReactNode;
}
