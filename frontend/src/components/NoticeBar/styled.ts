import styled from "@emotion/styled";

import { appear } from "@/styles/theme/animations";
import { PHONE } from "@/styles/media";

export const Region = styled.div`
  position: fixed;
  top: 16px;
  right: 16px;
  z-index: 40;
  width: min(420px, calc(100vw - 32px));

  ${PHONE} {
    top: 8px;
    right: 16px;
  }
`;

export const Card = styled.div`
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 8px 8px 8px 16px;
  border: 1px solid var(--line);
  border-radius: 16px;
  background: var(--surface-2);
  box-shadow: var(--shadow);
  font-size: 0.9375rem;
  animation: ${appear} 0.2s;

  p {
    flex: 1;
  }
`;
