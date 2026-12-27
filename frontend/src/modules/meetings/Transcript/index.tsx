import { Pencil } from "lucide-react";
import { useEffect, useRef, useState, type FC } from "react";

import { formatTime } from "@/helpers/format";
import { groupLines, personName } from "@/helpers/meeting";
import { ME, type Person } from "@/types";
import { personColor } from "../personColor";
import RenameDialog from "../RenameDialog";
import {
  Block,
  Dot,
  Hint,
  Lines,
  People,
  PersonButton,
  Source,
  Target,
  Who,
} from "./styled";
import type { TranscriptProps } from "./types";

/** How far from the end the user may be and still follow the conversation. */
const NEAR_PIXELS = 240;

const Transcript: FC<TranscriptProps> = ({ meeting, follow = false, onRename }) => {
  const [renaming, setRenaming] = useState<Person | null>(null);
  const end = useRef<HTMLDivElement>(null);
  const { people, lines } = meeting;
  const others = people.filter((p) => p.id !== ME);

  useEffect(() => {
    const scroller = end.current?.closest("main");
    if (!follow || !scroller) return;
    // Whoever scrolled up to read something is left alone.
    const distance = scroller.scrollHeight - scroller.scrollTop - scroller.clientHeight;
    if (distance < NEAR_PIXELS) end.current?.scrollIntoView({ block: "end" });
  }, [follow, lines.length]);

  return (
    <>
      {others.length > 0 && (
        <>
          <People aria-label="Personas">
            {others.map((person) => (
              <li key={person.id}>
                <PersonButton
                  type="button"
                  aria-label={`Cambiar el nombre de ${person.name}`}
                  onClick={() => setRenaming(person)}
                >
                  <Dot style={{ background: personColor(person.id) }} />
                  {person.name}
                  <Pencil size={14} aria-hidden="true" />
                </PersonButton>
              </li>
            ))}
          </People>
          <Hint>
            Tocá a una persona para ponerle nombre. Si alguien aparece dos veces, poneles el mismo
            nombre y se unen.
          </Hint>
        </>
      )}
      <Lines aria-label="Transcripción">
        {groupLines(lines).map((block) => {
          const { id, at, person } = block[0]!;
          return (
            <Block key={id}>
              <Who style={{ color: personColor(person) }}>
                {personName(people, person)}
                <time dateTime={new Date(at).toISOString()}>{formatTime(at)}</time>
              </Who>
              <div>
                <Target>{block.map((line) => line.target).join(" ")}</Target>
                <Source lang="en">{block.map((line) => line.source).join(" ")}</Source>
              </div>
            </Block>
          );
        })}
      </Lines>
      <div ref={end} />
      {renaming && (
        <RenameDialog
          person={renaming}
          people={people}
          onRename={(name) => onRename(renaming.id, name)}
          onClose={() => setRenaming(null)}
        />
      )}
    </>
  );
};

export default Transcript;
