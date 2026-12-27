import { Check, Trash2 } from "lucide-react";
import type { FC } from "react";

import Button from "@/components/Button";
import IconButton from "@/components/IconButton";
import PlayButton from "@/components/PlayButton";
import VoiceAvatar from "@/components/VoiceAvatar";
import { useAppContext } from "@/context";
import { voiceLabel } from "@/helpers/format";
import { voiceSampleUrl } from "@/services/api";
import { Actions, Card, Header } from "./styled";
import type { VoiceCardProps } from "./types";

const VoiceCard: FC<VoiceCardProps> = ({ voice, onDelete }) => {
  const { settings, updateSettings } = useAppContext();
  const current = settings.voice === voice;
  const name = voiceLabel(voice);

  return (
    <Card data-current={current}>
      <Header>
        <VoiceAvatar voice={voice} size={52} />
        <div>
          <h2 title={name}>{name}</h2>
          <p>{voice ? "Voz clonada" : "La que trae el modelo"}</p>
        </div>
      </Header>
      <Actions>
        {voice && (
          <PlayButton
            track={{ id: `sample:${voice}`, title: "Muestra de voz", voice }}
            source={voiceSampleUrl(voice)}
            name={`muestra de ${name}`}
          />
        )}
        <Button
          aria-pressed={current}
          aria-label={current ? `${name}, en uso` : `Usar ${name}`}
          onClick={() => updateSettings({ voice })}
        >
          {current && <Check size={16} color="var(--amber)" aria-hidden="true" />}
          {current ? "En uso" : "Usar"}
        </Button>
        {onDelete && (
          <IconButton label={`Borrar ${name}`} onClick={onDelete}>
            <Trash2 size={18} />
          </IconButton>
        )}
      </Actions>
    </Card>
  );
};

export default VoiceCard;
