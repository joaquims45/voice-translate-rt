import styled from "@emotion/styled";

export const Region = styled.div`
  position: fixed;
  right: 16px;
  bottom: 96px;
  z-index: 10;
`;

export const Card = styled.div`
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px 12px;
  max-width: calc(100vw - 32px);
  padding: 12px 12px 12px 18px;
  border: 1px solid var(--line);
  border-radius: 20px;
  background: var(--surface-2);
  box-shadow: var(--shadow);
`;
