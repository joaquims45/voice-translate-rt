import { Pause, Play } from "lucide-react";
import type { FC } from "react";

import { usePlayback } from "@/hooks/apps/usePlayback";
import { playback } from "@/services/playback";
import { Circle } from "./styled";
import type { PlayButtonProps } from "./types";

const PlayButton: FC<PlayButtonProps> = ({ track, source, name }) => {
  const current = usePlayback((state) => state.track?.id === track.id);
  const playing = usePlayback((state) => state.playing) && current;
  const label = `${playing ? "Pausar" : "Reproducir"} ${name}`;

  return (
    <Circle
      type="button"
      aria-label={label}
      title={label}
      onClick={() => (current ? playback.toggle() : playback.play(track, source))}
    >
      {playing ? <Pause size={18} fill="currentColor" /> : <Play size={18} fill="currentColor" />}
    </Circle>
  );
};

export default PlayButton;
