import styled from "@emotion/styled";
import { Dialog } from "radix-ui";

import { appear, fade } from "@/styles/theme/animations";

export const Overlay = styled(Dialog.Overlay)`
  position: fixed;
  inset: 0;
  z-index: 20;
  display: grid;
  place-items: center;
  padding: 16px;
  overflow-y: auto;
  background: rgb(0 0 0 / 0.7);
  animation: ${fade} 0.15s;
`;

export const Content = styled(Dialog.Content)`
  width: min(480px, 100%);
  padding: 24px;
  border: 1px solid var(--line);
  border-radius: 24px;
  background: var(--surface);
  box-shadow: var(--shadow);
  animation: ${appear} 0.2s;

  &:focus {
    outline: none;
  }
`;

export const Header = styled.div`
  display: flex;
  align-items: start;
  justify-content: space-between;
  gap: 16px;

  h2 {
    padding-top: 6px;
    font-size: 1.375rem;
  }
`;

export const Description = styled(Dialog.Description)`
  margin-top: 6px;
  color: var(--muted);
`;

export const Actions = styled.div`
  display: flex;
  flex-wrap: wrap;
  justify-content: flex-end;
  gap: 10px;
  margin-top: 24px;
`;
