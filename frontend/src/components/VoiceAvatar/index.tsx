import { AudioLines } from "lucide-react";
import type { FC } from "react";

import { Disc } from "./styled";
import type { VoiceAvatarProps } from "./types";

/** A colour of its own for each voice, within the warm half of the wheel. */
function background(voice: string): string {
  if (!voice) return "linear-gradient(135deg, #8b8079, #c9beb6)";
  let hash = 0;
  for (const char of voice) hash = (hash * 31 + char.codePointAt(0)!) % 997;
  const hue = 330 + (hash % 90);
  return `linear-gradient(135deg, hsl(${hue} 90% 62%), hsl(${hue + 35} 95% 68%))`;
}

const VoiceAvatar: FC<VoiceAvatarProps> = ({ voice, size = 40 }) => (
  <Disc aria-hidden="true" style={{ width: size, height: size, background: background(voice) }}>
    <AudioLines size={size * 0.5} />
  </Disc>
);

export default VoiceAvatar;
