import styled from "@emotion/styled";

import { appear } from "@/styles/theme/animations";
import { PHONE } from "@/styles/media";

export const Bar = styled.section`
  grid-area: player;
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1.4fr) minmax(0, 1fr);
  align-items: center;
  gap: 24px;
  padding: 12px 20px;
  border-top: 1px solid var(--line);
  background: var(--surface);
  animation: ${appear} 0.2s;

  ${PHONE} {
    grid-template-columns: minmax(0, 1fr) auto auto;
    gap: 0 12px;
    padding: 8px 12px 4px;
  }
`;

export const Info = styled.div`
  display: flex;
  align-items: center;
  gap: 12px;
  min-width: 0;

  div {
    min-width: 0;
  }

  p {
    overflow: hidden;
    font-size: 0.9375rem;
    font-weight: 560;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  p + p {
    color: var(--muted);
    font-size: 0.8125rem;
    font-weight: 400;
  }
`;

export const Controls = styled.div`
  display: flex;
  align-items: center;
  gap: 14px;

  ${PHONE} {
    display: contents;
  }
`;

export const Progress = styled.div`
  display: flex;
  flex: 1;
  align-items: center;
  gap: 10px;
  color: var(--muted);
  font-size: 0.75rem;
  font-variant-numeric: tabular-nums;

  ${PHONE} {
    grid-column: 1 / -1;
    grid-row: 2;
  }
`;

export const Side = styled.div`
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 10px;

  > div {
    display: flex;
    flex: 0 1 130px;
    align-items: center;
    gap: 10px;
    color: var(--muted);
  }

  ${PHONE} {
    > div {
      display: none;
    }
  }
`;
