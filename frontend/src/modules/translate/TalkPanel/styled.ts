import styled from "@emotion/styled";

import { pulse } from "@/styles/theme/animations";
import { PHONE } from "@/styles/media";

export const Hero = styled.section`
  display: grid;
  flex: 1;
  align-content: center;
  justify-items: center;
  gap: 20px;
  padding: 24px 0 48px;
  text-align: center;

  h1 {
    max-width: 16ch;
    font-size: clamp(2rem, 5vw, 3.25rem);
    font-weight: 640;
    letter-spacing: -0.035em;
  }
`;

export const Dock = styled.section`
  position: sticky;
  bottom: 0;
  display: grid;
  grid-template-columns: auto minmax(0, 1fr) auto;
  align-items: center;
  gap: 12px 20px;
  margin-top: auto;
  padding: 14px 20px 14px 14px;
  border: 1px solid var(--line);
  border-radius: 28px;
  background: var(--surface-2);
  box-shadow: 0 0 0 16px var(--bg), var(--shadow);

  ${PHONE} {
    gap: 12px;
    padding: 10px;
  }
`;

export const DockText = styled.div`
  display: grid;
  gap: 6px;
  min-width: 0;
`;

export const MicButton = styled.button<{ large: boolean }>`
  display: grid;
  place-items: center;
  width: ${({ large }) => (large ? 128 : 64)}px;
  height: ${({ large }) => (large ? 128 : 64)}px;
  border: 0;
  border-radius: 50%;
  background: var(--gradient);
  color: var(--on-gradient);
  transition: transform 0.15s, filter 0.15s;

  &:hover:not(:disabled) {
    filter: brightness(1.08);
    transform: scale(1.03);
  }

  &:disabled {
    background: var(--surface-3);
    color: var(--muted);
  }

  &[data-active="true"] {
    animation: ${pulse} 1.6s ease-out infinite;
  }
`;

export const Wave = styled.div`
  width: min(520px, 100%);
`;

export const StatusText = styled.p`
  min-height: 1.5em;
  line-height: 1.35;
  color: var(--muted);
  font-variant-numeric: tabular-nums;
`;

export const FileLabel = styled.label`
  display: inline-flex;
  align-items: center;
  gap: 8px;
  min-height: 40px;
  padding: 0 16px;
  border-radius: 999px;
  color: var(--muted);
  font-size: 0.9375rem;
  cursor: pointer;

  &:hover {
    background: var(--surface-3);
    color: var(--text);
  }

  &:focus-within {
    outline: 2px solid var(--amber);
    outline-offset: 2px;
  }

  &[aria-disabled="true"] {
    opacity: 0.5;
    cursor: not-allowed;
  }

  ${PHONE} {
    &[data-compact="true"] {
      padding: 0 11px;

      > span {
        display: none;
      }
    }
  }
`;

/** Phones have no keyboard. */
export const Hint = styled.span`
  ${PHONE} {
    display: none;
  }
`;
