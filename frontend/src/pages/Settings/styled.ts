import styled from "@emotion/styled";

import { PHONE } from "@/styles/media";

export const Block = styled.section`
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1.9fr);
  gap: 16px 40px;
  padding: 28px 0;
  border-top: 1px solid var(--line);

  h2 {
    font-size: 1.0625rem;
  }

  ${PHONE} {
    grid-template-columns: minmax(0, 1fr);
  }
`;

export const Hint = styled.p`
  margin-top: 6px;
  color: var(--muted);
  font-size: 0.875rem;
`;

export const Fields = styled.div`
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  align-content: start;
  justify-items: start;
  gap: 16px;

  > * {
    max-width: 100%;
  }

  > form,
  > ul,
  > canvas,
  > div:last-child:not([role]) {
    width: 100%;
  }
`;
