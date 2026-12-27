import { RotateCcw } from "lucide-react";
import { useEffect, useRef, useState, type DragEvent, type FC } from "react";

import Button from "@/components/Button";
import Segmented from "@/components/Segmented";
import Select from "@/components/Select";
import Switch from "@/components/Switch";
import TurnCard from "@/components/TurnCard";
import { useAppContext } from "@/context";
import { useSession } from "@/context/session";
import { voiceLabel } from "@/helpers/format";
import TalkPanel from "@/modules/translate/TalkPanel";
import type { Mode } from "@/types";
import { Container, DropArea, Toolbar, Turns } from "./styled";

const MODES: { value: Mode; label: string }[] = [
  { value: "turns", label: "Por turnos" },
  { value: "conversation", label: "Conversación" },
];

const Translate: FC = () => {
  const { settings, updateSettings, voices } = useAppContext();
  const { turns, active, blocked, toggle, translateFile, retry } = useSession();
  const [dragging, setDragging] = useState(false);
  const end = useRef<HTMLDivElement>(null);
  const last = turns.at(-1);

  // Follow the conversation, as a chat does.
  useEffect(() => {
    end.current?.scrollIntoView({ block: "end" });
  }, [turns.length, last?.target, last?.audio, last?.error]);

  const shortcut = useRef(toggle);
  useEffect(() => {
    shortcut.current = toggle;
  });
  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.code !== "Space" || event.repeat) return;
      // On any other element, the space bar already does something.
      const { target } = event;
      if (target !== document.body && (target as HTMLElement).tagName !== "MAIN") return;
      event.preventDefault();
      shortcut.current();
    }
    addEventListener("keydown", onKeyDown);
    return () => removeEventListener("keydown", onKeyDown);
  }, []);

  const canDrop = !blocked && !active;
  const onDrag = (event: DragEvent) => {
    if (!event.dataTransfer.types.includes("Files")) return;
    // Without this, the browser would leave the application to open the file.
    event.preventDefault();
    setDragging(canDrop);
  };

  return (
    <Container
      onDragOver={onDrag}
      onDragLeave={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setDragging(false);
      }}
      onDrop={(event) => {
        event.preventDefault();
        setDragging(false);
        const file = event.dataTransfer.files[0];
        if (file && canDrop) translateFile(file);
      }}
    >
      <Toolbar>
        <Segmented
          label="Modo"
          value={settings.mode}
          options={MODES}
          disabled={active}
          onChange={(mode) => updateSettings({ mode })}
        />
        {settings.mode === "conversation" && (
          <Switch
            label="Uso auriculares"
            checked={settings.headphones}
            onChange={(headphones) => updateSettings({ headphones })}
          />
        )}
        <Select
          label="Voz de salida"
          value={settings.voice}
          options={["", ...voices].map((voice) => ({ value: voice, label: voiceLabel(voice) }))}
          disabled={active}
          onChange={(voice) => updateSettings({ voice })}
        />
      </Toolbar>

      {turns.length > 0 && (
        <>
          <h1 className="sr-only">Traducir</h1>
          <Turns aria-label="Traducciones">
            {turns.map((turn) => (
              <li key={turn.id}>
                <TurnCard turn={turn}>
                  {turn.request && (
                    <Button onClick={() => retry(turn)}>
                      <RotateCcw size={16} aria-hidden="true" />
                      Reintentar
                    </Button>
                  )}
                </TurnCard>
              </li>
            ))}
          </Turns>
        </>
      )}
      <TalkPanel compact={turns.length > 0} />
      <div ref={end} />
      {dragging && <DropArea>Soltá el audio para traducirlo</DropArea>}
    </Container>
  );
};

export default Translate;
