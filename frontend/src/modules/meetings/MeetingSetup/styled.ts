import styled from "@emotion/styled";

import { PHONE } from "@/styles/media";

export const Guide = styled.dl`
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 20px 40px;
  max-width: 760px;
  margin: 0 0 28px;

  dt {
    font-weight: 620;
  }

  dd {
    margin: 4px 0 0;
    color: var(--muted);
  }

  ${PHONE} {
    grid-template-columns: 1fr;
  }
`;

export const Start = styled.div`
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 16px 28px;
`;

export const Note = styled.p`
  max-width: 68ch;
  margin-top: 24px;
  color: var(--muted);
  font-size: 0.875rem;
`;
