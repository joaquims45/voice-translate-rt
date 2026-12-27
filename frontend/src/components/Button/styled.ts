import styled from "@emotion/styled";

import type { ButtonProps } from "./types";

const VARIANTS = {
  primary: `
    background: var(--gradient);
    color: var(--on-gradient);
    &:hover:not(:disabled) { filter: brightness(1.08); }
  `,
  secondary: `
    background: var(--surface-3);
    color: var(--text);
    &:hover:not(:disabled) { background: #38312d; }
  `,
  quiet: `
    background: none;
    color: var(--muted);
    &:hover:not(:disabled) { background: var(--surface-2); color: var(--text); }
  `,
  danger: `
    background: #4a1d15;
    color: #ffd9d2;
    &:hover:not(:disabled) { background: #61271c; }
  `,
};

export const Base = styled.button<Required<Pick<ButtonProps, "variant">>>`
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  min-height: 40px;
  padding: 0 18px;
  border: 0;
  border-radius: 999px;
  font-size: 0.9375rem;
  font-weight: 560;
  white-space: nowrap;
  transition: background 0.15s, color 0.15s, filter 0.15s;
  ${({ variant }) => VARIANTS[variant]}

  &:disabled {
    background: var(--surface-2);
    color: var(--muted);
  }
`;
