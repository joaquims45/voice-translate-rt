import { FileUp, Mic, Square } from "lucide-react";
import type { FC } from "react";

import Steps from "@/components/Steps";
import Waveform from "@/components/Waveform";
import { MAX_SECONDS } from "@/constants";
import { useAppContext } from "@/context";
import { useMeetingContext } from "@/context/meeting";
import { useSession } from "@/context/session";
import { formatClock } from "@/helpers/format";
import {
  Dock,
  DockText,
  FileLabel,
  Hero,
  Hint,
  MicButton,
  StatusText,
  Wave,
} from "./styled";
import type { TalkPanelProps } from "./types";

const TalkPanel: FC<TalkPanelProps> = ({ compact }) => {
  const { settings, ready } = useAppContext();
  const { active, blocked, pending, seconds, step, level, toggle, translateFile } = useSession();
  const { active: inMeeting } = useMeetingContext();
  const conversation = settings.mode === "conversation";

  const idle = !active && !blocked;
  let status = conversation
    ? "Tocá el micrófono para empezar la conversación"
    : "Tocá el micrófono para hablar";
  if (seconds !== null) status = "Escuchando. Tocá de nuevo para traducir";
  else if (active) status = "Hablá cuando quieras. Se traduce en cada pausa";
  else if (!ready) status = "Cargando los modelos. La primera vez puede tardar varios minutos";
  else if (inMeeting) status = "Hay una reunión en curso. Detenela para traducir tu voz";
  else if (pending > 0) status = "Traduciendo lo que dijiste";

  const mic = (
    <MicButton
      type="button"
      large={!compact}
      data-active={active}
      aria-label={active ? "Detener" : "Hablar"}
      disabled={blocked}
      onClick={toggle}
    >
      {active ? (
        <Square size={compact ? 22 : 40} fill="currentColor" />
      ) : (
        <Mic size={compact ? 28 : 52} strokeWidth={1.8} />
      )}
    </MicButton>
  );
  const wave = <Waveform read={level} active={active} height={compact ? 32 : 72} />;
  const text = (
    <StatusText>
      {seconds !== null && `${formatClock(seconds)} / ${formatClock(MAX_SECONDS)} · `}
      <span aria-live="polite">{status}</span>
      {idle && <Hint> (o la barra espaciadora)</Hint>}
    </StatusText>
  );
  const file = (
    <FileLabel aria-disabled={blocked || active} data-compact={compact}>
      <FileUp size={18} aria-hidden="true" />
      <span>
        {compact ? "Subir audio" : "Subir un audio"}
        {!compact && <Hint> o arrastrarlo acá</Hint>}
      </span>
      <input
        className="sr-only"
        type="file"
        aria-label="Subir un audio"
        accept="audio/*"
        disabled={blocked || active}
        onChange={(event) => {
          const chosen = event.target.files?.[0];
          // Cleared so the same file can be chosen again.
          event.target.value = "";
          if (chosen) translateFile(chosen);
        }}
      />
    </FileLabel>
  );

  if (compact) {
    return (
      <Dock aria-label="Hablar">
        {mic}
        <DockText>
          {active ? wave : text}
          <Steps current={step} compact />
        </DockText>
        {file}
      </Dock>
    );
  }
  return (
    <Hero aria-label="Hablar">
      <h1>Hablá en español, escuchate en inglés</h1>
      <Wave>{wave}</Wave>
      {mic}
      {text}
      <Steps current={step} />
      {file}
    </Hero>
  );
};

export default TalkPanel;
