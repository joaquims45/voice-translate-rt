import styled from "@emotion/styled";
import { RadioGroup } from "radix-ui";

export const Root = styled(RadioGroup.Root)`
  display: inline-flex;
  padding: 4px;
  border-radius: 999px;
  background: var(--surface-2);
`;

export const Item = styled(RadioGroup.Item)`
  min-height: 34px;
  padding: 0 16px;
  border: 0;
  border-radius: 999px;
  background: none;
  color: var(--muted);
  font-size: 0.875rem;
  font-weight: 560;
  white-space: nowrap;
  transition: background 0.15s, color 0.15s;

  &:hover:not(:disabled) {
    color: var(--text);
  }

  &[data-state="checked"] {
    background: var(--surface-3);
    color: var(--text);
  }

  &:disabled:not([data-state="checked"]) {
    opacity: 0.5;
  }
`;
