import styled from "@emotion/styled";

export const Base = styled.button`
  display: inline-grid;
  place-items: center;
  width: 40px;
  height: 40px;
  border: 0;
  border-radius: 50%;
  background: none;
  color: var(--muted);
  transition: background 0.15s, color 0.15s;

  &:hover:not(:disabled) {
    background: var(--surface-3);
    color: var(--text);
  }

  &:disabled {
    opacity: 0.45;
  }
`;
