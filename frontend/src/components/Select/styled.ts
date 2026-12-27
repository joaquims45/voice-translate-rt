import styled from "@emotion/styled";
import { Select } from "radix-ui";

import { fade } from "@/styles/theme/animations";

export const Trigger = styled(Select.Trigger)`
  display: inline-flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  min-height: 42px;
  max-width: 100%;
  padding: 0 14px 0 16px;
  border: 1px solid var(--edge);
  border-radius: 999px;
  background: var(--surface);
  font-size: 0.9375rem;

  > span {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  &:hover:not(:disabled) {
    background: var(--surface-2);
  }

  &:disabled {
    color: var(--muted);
    border-color: var(--line);
  }
`;

export const Content = styled(Select.Content)`
  z-index: 30;
  min-width: var(--radix-select-trigger-width);
  max-width: min(420px, 92vw);
  max-height: var(--radix-select-content-available-height);
  padding: 6px;
  border: 1px solid var(--line);
  border-radius: 16px;
  background: var(--surface-2);
  box-shadow: var(--shadow);
  animation: ${fade} 0.12s;
`;

export const Item = styled(Select.Item)`
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  min-height: 40px;
  padding: 0 12px;
  border-radius: 10px;
  font-size: 0.9375rem;
  cursor: pointer;

  &[data-highlighted] {
    outline: none;
    background: var(--surface-3);
  }
`;
