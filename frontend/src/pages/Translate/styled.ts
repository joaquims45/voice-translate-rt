import styled from "@emotion/styled";

import { PHONE } from "@/styles/media";

export const Container = styled.div`
  display: flex;
  flex-direction: column;
  max-width: 920px;
  min-height: 100%;
  margin: 0 auto;
  padding: 20px 32px;

  ${PHONE} {
    padding: 12px 16px 16px;
  }
`;

export const Toolbar = styled.div`
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 12px 16px;

  > :last-child {
    margin-left: auto;
  }

  ${PHONE} {
    > :last-child {
      margin-left: 0;
    }
  }
`;

export const Turns = styled.ol`
  display: grid;
  gap: 12px;
  padding: 24px 0 32px;
`;

export const DropArea = styled.div`
  position: fixed;
  inset: 16px;
  z-index: 15;
  display: grid;
  place-content: center;
  border: 2px dashed var(--amber);
  border-radius: 24px;
  background: rgb(11 10 10 / 0.88);
  font-size: 1.25rem;
  pointer-events: none;
`;
