import styled from "@emotion/styled";

import { appear } from "@/styles/theme/animations";

/** Has its own row, so that it never covers a control. */
export const Region = styled.div`
  grid-area: notice;
`;

export const Card = styled.div`
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 6px 12px 6px 20px;
  border-bottom: 1px solid var(--line);
  background: var(--surface-2);
  font-size: 0.9375rem;
  animation: ${appear} 0.2s;

  p {
    flex: 1;
  }
`;
