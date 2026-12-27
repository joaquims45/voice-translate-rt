import styled from "@emotion/styled";

import { PHONE } from "@/styles/media";

export const Container = styled.div`
  max-width: 920px;
  margin: 0 auto;
  padding: 40px 32px 48px;

  ${PHONE} {
    padding: 24px 16px 32px;
  }
`;

export const Header = styled.header`
  display: flex;
  flex-wrap: wrap;
  align-items: end;
  justify-content: space-between;
  gap: 16px;
  margin-bottom: 28px;

  h1 {
    font-size: 1.875rem;
  }

  p {
    margin-top: 6px;
    color: var(--muted);
  }
`;
