import { PictureInPicture2, Square, X } from "lucide-react";
import type { FC } from "react";

import Button from "@/components/Button";
import Waveform from "@/components/Waveform";
import { useMeetingContext } from "@/context/meeting";
import MeetingActions from "../MeetingActions";
import Transcript from "../Transcript";
import { Bar, Listening, Waiting } from "./styled";

/** From this many phrases waiting, the subtitles are noticeably late. */
const LATE_PHRASES = 3;

const LiveMeeting: FC = () => {
  const { meeting, active, pending, level, stop, close, rename, floating } = useMeetingContext();
  if (!meeting) return null;
  const empty = meeting.lines.length === 0;

  let status = "Escuchando la reunión";
  if (!active) status = pending > 0 ? "Terminando de traducir…" : "Reunión terminada";
  else if (pending >= LATE_PHRASES) status = `Con demora: faltan traducir ${pending} frases`;

  return (
    <>
      <Bar>
        <Listening>
          {active && <Waveform read={level} active height={28} />}
          <p role="status">{status}</p>
        </Listening>
        {floating.supported && active && (
          <Button onClick={() => (floating.isOpen ? floating.close() : floating.open())}>
            <PictureInPicture2 size={16} aria-hidden="true" />
            {floating.isOpen ? "Cerrar flotantes" : "Subtítulos flotantes"}
          </Button>
        )}
        {active ? (
          <Button variant="primary" onClick={stop}>
            <Square size={14} fill="currentColor" aria-hidden="true" />
            Terminar
          </Button>
        ) : (
          <>
            {!empty && <MeetingActions meeting={meeting} />}
            <Button variant="quiet" disabled={pending > 0} onClick={close}>
              <X size={16} aria-hidden="true" />
              Cerrar
            </Button>
          </>
        )}
      </Bar>
      {empty ? (
        <Waiting>
          {active
            ? "Los subtítulos aparecen acá cuando alguien hable en inglés."
            : "No se escuchó a nadie. Revisá que hayas compartido el audio."}
        </Waiting>
      ) : (
        <Transcript meeting={meeting} follow={active} onRename={rename} />
      )}
    </>
  );
};

export default LiveMeeting;
