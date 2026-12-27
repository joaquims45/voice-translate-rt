import styled from "@emotion/styled";

export const Bar = styled.div`
  position: sticky;
  top: 0;
  z-index: 5;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 10px;
  margin: -8px 0 24px;
  padding: 12px 0;
  background: var(--bg);
`;

export const Listening = styled.div`
  flex: 1 1 200px;
  min-width: 0;

  p {
    color: var(--muted);
    font-size: 0.875rem;
  }
`;

export const Waiting = styled.p`
  padding: 48px 0;
  color: var(--muted);
  text-align: center;
`;
