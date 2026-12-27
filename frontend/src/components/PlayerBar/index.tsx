import { Pause, Play, Volume2, X } from "lucide-react";
import type { FC } from "react";

import IconButton from "@/components/IconButton";
import Slider from "@/components/Slider";
import VoiceAvatar from "@/components/VoiceAvatar";
import { Circle } from "@/components/PlayButton/styled";
import { useAppContext } from "@/context";
import { formatClock, voiceLabel } from "@/helpers/format";
import { usePlayback } from "@/hooks/apps/usePlayback";
import { playback } from "@/services/playback";
import { Bar, Controls, Info, Progress, Side } from "./styled";

const PlayerBar: FC = () => {
  const state = usePlayback((current) => current);
  const { settings, updateSettings } = useAppContext();
  const { kind, track, playing, paused, position, duration } = state;
  if (!track) return null;

  const live = kind === "live";
  const label = live ? !paused : playing;
  return (
    <Bar aria-label="Reproductor">
      <Info>
        <VoiceAvatar voice={track.voice} size={44} />
        <div>
          <p title={track.title}>{track.title}</p>
          <p>{voiceLabel(track.voice)}</p>
        </div>
      </Info>
      <Controls>
        <Circle
          type="button"
          aria-label={label ? "Pausar" : "Reproducir"}
          onClick={() => playback.toggle()}
        >
          {label ? (
            <Pause size={18} fill="currentColor" />
          ) : (
            <Play size={18} fill="currentColor" />
          )}
        </Circle>
        <Progress>
          {live ? (
            <span>
              {paused ? "En pausa" : playing ? "Traducción en vivo" : "Generando la próxima oración…"}
            </span>
          ) : (
            <>
              <span>{formatClock(position)}</span>
              <Slider
                label="Posición"
                value={Math.min(position, duration)}
                max={duration || 1}
                step={0.1}
                text={`${formatClock(position)} de ${formatClock(duration)}`}
                disabled={duration === 0}
                onChange={(seconds) => playback.seek(seconds)}
              />
              <span>{formatClock(duration)}</span>
            </>
          )}
        </Progress>
      </Controls>
      <Side>
        <div>
          <Volume2 size={18} aria-hidden="true" />
          <Slider
            label="Volumen"
            value={settings.volume}
            max={1}
            step={0.05}
            text={`${Math.round(settings.volume * 100)} %`}
            onChange={(volume) => updateSettings({ volume })}
          />
        </div>
        <IconButton label="Cerrar reproductor" onClick={() => playback.close()}>
          <X size={18} />
        </IconButton>
      </Side>
    </Bar>
  );
};

export default PlayerBar;
