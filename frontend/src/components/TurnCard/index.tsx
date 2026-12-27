import { Check, Copy, Download } from "lucide-react";
import { useEffect, useState, type FC } from "react";

import IconButton from "@/components/IconButton";
import PlayButton from "@/components/PlayButton";
import { useAppContext } from "@/context";
import { formatClock, formatSeconds, formatTime, toTrack, voiceLabel } from "@/helpers/format";
import { downloadAudio } from "@/utils/files";
import { Card, ErrorText, Footer, Meta, Source, Target } from "./styled";
import type { TurnCardProps } from "./types";

const TurnCard: FC<TurnCardProps> = ({ turn, children }) => {
  const { notify } = useAppContext();
  const [copied, setCopied] = useState(false);
  const { audio, target, createdAt } = turn;

  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), 2_000);
    return () => clearTimeout(timer);
  }, [copied]);

  const meta = [voiceLabel(turn.voice), formatTime(createdAt)];
  if (turn.duration) meta.push(formatClock(Math.round(turn.duration)));
  if (turn.firstAudio) meta.push(`lista en ${formatSeconds(turn.firstAudio)}`);

  return (
    <Card>
      {turn.source && <Source lang="es">{turn.source}</Source>}
      {target && <Target lang="en">{target}</Target>}
      {turn.error && <ErrorText role="alert">{turn.error}</ErrorText>}
      <Footer>
        {audio && <PlayButton track={toTrack(turn)} source={audio} name="traducción" />}
        <Meta>{meta.join(" · ")}</Meta>
        {target && (
          <IconButton
            label={copied ? "Copiado" : "Copiar traducción"}
            onClick={() =>
              navigator.clipboard.writeText(target).then(
                () => setCopied(true),
                () => notify("No se pudo copiar el texto."),
              )
            }
          >
            {copied ? <Check size={18} color="var(--ok)" /> : <Copy size={18} />}
          </IconButton>
        )}
        {audio && (
          <IconButton label="Descargar audio" onClick={() => downloadAudio(audio, createdAt)}>
            <Download size={18} />
          </IconButton>
        )}
        {children}
      </Footer>
    </Card>
  );
};

export default TurnCard;
