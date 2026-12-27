import { keyframes } from "@emotion/react";

export const appear = keyframes`
  from { opacity: 0; transform: translateY(8px); }
`;

export const fade = keyframes`
  from { opacity: 0; }
`;

export const pulse = keyframes`
  0% { box-shadow: 0 0 0 0 rgb(255 107 74 / 0.45); }
  100% { box-shadow: 0 0 0 28px rgb(255 107 74 / 0); }
`;

export const blink = keyframes`
  50% { opacity: 0.35; }
`;
