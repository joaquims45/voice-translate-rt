import styled from "@emotion/styled";

export const Panel = styled.main`
  display: flex;
  flex-direction: column;
  gap: 12px;
  height: 100vh;
  padding: 14px 18px;
  overflow-y: auto;
  font-size: clamp(1rem, 4.2vw, 1.75rem);
  line-height: 1.35;

  /* Few lines stay next to the bottom, where the new ones appear. */
  > :first-child {
    margin-top: auto;
  }

  b {
    margin-right: 0.5em;
    font-weight: 620;
  }
`;

export const Waiting = styled.p`
  color: var(--muted);
`;
