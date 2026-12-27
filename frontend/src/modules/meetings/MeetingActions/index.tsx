import { Check, Copy, Download } from "lucide-react";
import { useEffect, useState, type FC } from "react";

import Button from "@/components/Button";
import { useAppContext } from "@/context";
import { meetingText } from "@/helpers/meeting";
import { downloadText } from "@/utils/files";
import type { MeetingActionsProps } from "./types";

/** Take the transcript somewhere else. */
const MeetingActions: FC<MeetingActionsProps> = ({ meeting }) => {
  const { notify } = useAppContext();
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), 2_000);
    return () => clearTimeout(timer);
  }, [copied]);

  return (
    <>
      <Button
        onClick={() =>
          navigator.clipboard.writeText(meetingText(meeting)).then(
            () => setCopied(true),
            () => notify("No se pudo copiar el texto."),
          )
        }
      >
        {copied ? <Check size={16} color="var(--ok)" /> : <Copy size={16} aria-hidden="true" />}
        {copied ? "Copiado" : "Copiar"}
      </Button>
      <Button onClick={() => downloadText(meetingText(meeting), meeting.startedAt)}>
        <Download size={16} aria-hidden="true" />
        Descargar
      </Button>
    </>
  );
};

export default MeetingActions;
