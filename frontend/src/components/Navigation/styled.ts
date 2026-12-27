import styled from "@emotion/styled";
import { NavLink } from "react-router";

import { NARROW, PHONE } from "@/styles/media";

export const Bar = styled.nav`
  grid-area: nav;
  display: flex;
  flex-direction: column;
  gap: 24px;
  padding: 24px 14px;
  border-right: 1px solid var(--line);
  background: var(--surface);

  ${PHONE} {
    padding: 6px 8px max(6px, env(safe-area-inset-bottom));
    border-right: 0;
    border-top: 1px solid var(--line);
  }
`;

export const Brand = styled.div`
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 0 10px;
  font-weight: 620;
  line-height: 1.2;
  letter-spacing: -0.01em;

  ${NARROW} {
    justify-content: center;
    padding: 0;
    span { display: none; }
  }

  ${PHONE} {
    display: none;
  }
`;

export const Links = styled.ul`
  display: grid;
  gap: 4px;

  ${PHONE} {
    grid-auto-flow: column;
    grid-auto-columns: 1fr;
  }
`;

export const Item = styled(NavLink)`
  display: flex;
  align-items: center;
  gap: 12px;
  min-height: 44px;
  padding: 0 12px;
  border-radius: 12px;
  color: var(--muted);
  font-size: 0.9375rem;
  font-weight: 560;
  text-decoration: none;
  transition: background 0.15s, color 0.15s;

  &:hover {
    color: var(--text);
  }

  &[aria-current="page"] {
    background: var(--surface-3);
    color: var(--text);
  }

  &[aria-current="page"] svg {
    color: var(--amber);
  }

  ${NARROW} {
    flex-direction: column;
    justify-content: center;
    gap: 4px;
    padding: 8px 2px;
    font-size: 0.75rem;
  }

  ${PHONE} {
    padding: 6px 2px;

    &[aria-current="page"] {
      background: none;
    }
  }
`;

export const Status = styled.p`
  display: flex;
  align-items: center;
  gap: 9px;
  margin-top: auto;
  padding: 0 12px;
  color: var(--muted);
  font-size: 0.8125rem;

  &::before {
    content: "";
    flex: none;
    width: 8px;
    height: 8px;
    border-radius: 50%;
    background: var(--amber);
  }

  &[data-ready="true"]::before {
    background: var(--ok);
  }

  ${NARROW} {
    flex-direction: column;
    padding: 0;
    font-size: 0.6875rem;
    text-align: center;
  }

  ${PHONE} {
    display: none;
  }
`;
