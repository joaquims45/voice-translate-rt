import styled from "@emotion/styled";

import { PHONE } from "@/styles/media";
import { blink } from "@/styles/theme/animations";

export const List = styled.ol`
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 4px 18px;

  &[data-compact="true"] {
    justify-content: flex-start;
  }

  ${PHONE} {
    &[data-compact="true"] > :not([aria-current]) {
      display: none;
    }
  }
`;

export const Item = styled.li`
  display: flex;
  align-items: center;
  gap: 7px;
  color: var(--muted);
  font-size: 0.8125rem;

  &::before {
    content: "";
    width: 6px;
    height: 6px;
    border-radius: 50%;
    background: var(--edge);
  }

  &[aria-current] {
    color: var(--text);
    font-weight: 560;
  }

  &[aria-current]::before {
    background: var(--gradient);
    animation: ${blink} 1.2s ease-in-out infinite;
  }
`;
