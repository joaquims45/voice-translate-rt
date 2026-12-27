import styled from "@emotion/styled";

import { appear } from "@/styles/theme/animations";
import { PHONE } from "@/styles/media";

export const Card = styled.article`
  padding: 20px 20px 12px;
  border: 1px solid var(--line);
  border-radius: 20px;
  background: var(--surface);
  animation: ${appear} 0.25s;

  ${PHONE} {
    padding: 16px 16px 8px;
  }
`;

export const Source = styled.p`
  color: var(--muted);
  font-size: 0.9375rem;
  overflow-wrap: anywhere;
`;

export const Target = styled.p`
  margin-top: 4px;
  font-size: 1.25rem;
  font-weight: 520;
  line-height: 1.4;
  letter-spacing: -0.01em;
  overflow-wrap: anywhere;
`;

export const ErrorText = styled.p`
  margin-top: 8px;
  color: var(--danger);
  font-size: 0.9375rem;
`;

export const Footer = styled.footer`
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 4px;
  min-height: 48px;
  margin-top: 8px;
`;

export const Meta = styled.p`
  flex: 1;
  min-width: 140px;
  color: var(--muted);
  font-size: 0.8125rem;

  button + & {
    margin-left: 8px;
  }
`;
