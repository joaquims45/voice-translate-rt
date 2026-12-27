import type { FC } from "react";

const Logo: FC<{ size?: number }> = ({ size = 32 }) => (
  <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true">
    <defs>
      <linearGradient id="logo" x1="0" y1="0" x2="1" y2="1">
        <stop stopColor="#ff6b4a" />
        <stop offset="1" stopColor="#ffb347" />
      </linearGradient>
    </defs>
    <rect width="32" height="32" rx="9" fill="url(#logo)" />
    <path
      d="M8 13v6M13 9v14M19 6v20M24 12v8"
      stroke="#230d04"
      strokeWidth="2.5"
      strokeLinecap="round"
    />
  </svg>
);

export default Logo;
