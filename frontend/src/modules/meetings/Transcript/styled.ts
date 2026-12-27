import styled from "@emotion/styled";

import { PHONE } from "@/styles/media";
import { appear } from "@/styles/theme/animations";

export const People = styled.ul`
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-bottom: 8px;
`;

export const PersonButton = styled.button`
  display: inline-flex;
  align-items: center;
  gap: 8px;
  min-height: 36px;
  max-width: 100%;
  padding: 0 14px;
  border: 0;
  border-radius: 999px;
  background: var(--surface-2);
  font-size: 0.9375rem;
  overflow-wrap: anywhere;

  &:hover {
    background: var(--surface-3);
  }

  svg {
    color: var(--muted);
  }
`;

export const Dot = styled.span`
  flex: none;
  width: 10px;
  height: 10px;
  border-radius: 50%;
`;

export const Hint = styled.p`
  margin-bottom: 24px;
  color: var(--muted);
  font-size: 0.875rem;
`;

export const Lines = styled.ol`
  display: grid;
  gap: 24px;
  /* So that the line being followed is not stuck to the edge. */
  padding-bottom: 24px;
`;

export const Block = styled.li`
  display: grid;
  grid-template-columns: 148px minmax(0, 1fr);
  gap: 4px 20px;
  animation: ${appear} 0.25s;

  ${PHONE} {
    grid-template-columns: minmax(0, 1fr);
  }
`;

export const Who = styled.p`
  font-weight: 620;
  overflow-wrap: anywhere;

  time {
    display: block;
    color: var(--muted);
    font-size: 0.8125rem;
    font-weight: 400;
  }

  ${PHONE} {
    time {
      display: inline;
      margin-left: 8px;
    }
  }
`;

export const Target = styled.p`
  font-size: 1.125rem;
  line-height: 1.45;
  overflow-wrap: anywhere;
`;

export const Source = styled.p`
  margin-top: 4px;
  color: var(--muted);
  font-size: 0.875rem;
  overflow-wrap: anywhere;
`;
