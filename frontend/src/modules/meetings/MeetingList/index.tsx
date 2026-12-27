import { Trash2 } from "lucide-react";
import { useState, type FC } from "react";
import { Link } from "react-router";

import ConfirmDialog from "@/components/ConfirmDialog";
import IconButton from "@/components/IconButton";
import { useMeetingContext } from "@/context/meeting";
import { formatDate } from "@/helpers/format";
import { useMeetings } from "@/hooks/apps/useMeetings";
import { deleteMeeting } from "@/services/historyDb";
import { Row, Section } from "./styled";

const MeetingList: FC = () => {
  const { meeting: current } = useMeetingContext();
  const all = useMeetings();
  const [deleting, setDeleting] = useState("");
  const meetings = (all ?? []).filter((m) => m.id !== current?.id);
  if (meetings.length === 0) return null;

  return (
    <Section aria-labelledby="saved-meetings">
      <h2 id="saved-meetings">Reuniones guardadas</h2>
      <ul>
        {meetings.map(({ id, startedAt, people }) => (
          <Row key={id}>
            <Link to={`/reuniones/${id}`}>
              {formatDate(startedAt)}
              <small>{people.map((p) => p.name).join(", ") || "Sin personas identificadas"}</small>
            </Link>
            <IconButton
              label={`Borrar la reunión del ${formatDate(startedAt)}`}
              onClick={() => setDeleting(id)}
            >
              <Trash2 size={18} />
            </IconButton>
          </Row>
        ))}
      </ul>
      {deleting && (
        <ConfirmDialog
          title="¿Borrar esta reunión?"
          description="Se elimina la transcripción. No se puede deshacer."
          action="Borrar"
          onConfirm={() =>
            deleteMeeting(deleting).catch(() => {
              throw new Error("No se pudo borrar la reunión.");
            })
          }
          onClose={() => setDeleting("")}
        />
      )}
    </Section>
  );
};

export default MeetingList;
