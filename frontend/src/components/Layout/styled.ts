import styled from "@emotion/styled";

import { NARROW, PHONE } from "@/styles/media";

export const Shell = styled.div`
  display: grid;
  grid-template: "nav notice" auto "nav main" minmax(0, 1fr) "player player" auto / 248px minmax(0, 1fr);
  height: 100dvh;

  ${NARROW} {
    grid-template-columns: 88px minmax(0, 1fr);
  }

  ${PHONE} {
    grid-template: "notice" auto "main" minmax(0, 1fr) "player" auto "nav" auto / minmax(0, 1fr);
  }
`;

export const Main = styled.main`
  position: relative;
  grid-area: main;
  overflow-y: auto;
`;

export const SkipLink = styled.a`
  position: fixed;
  top: 8px;
  left: 8px;
  z-index: 50;
  padding: 10px 16px;
  border-radius: 999px;
  background: var(--text);
  color: var(--bg);

  &:not(:focus) {
    transform: translateY(-200%);
  }
`;
