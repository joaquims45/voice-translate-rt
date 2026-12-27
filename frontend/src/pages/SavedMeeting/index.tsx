import { SearchX } from "lucide-react";
import type { FC } from "react";
import { Link, useParams } from "react-router";

import Empty from "@/components/Empty";
import Page from "@/components/Page";
import { useAppContext } from "@/context";
import { useMeetingContext } from "@/context/meeting";
import { formatDate } from "@/helpers/format";
import { renamePerson } from "@/helpers/meeting";
import { useMeetings } from "@/hooks/apps/useMeetings";
import MeetingActions from "@/modules/meetings/MeetingActions";
import Transcript from "@/modules/meetings/Transcript";
import { saveMeeting } from "@/services/historyDb";
import { Toolbar } from "./styled";

const SavedMeeting: FC = () => {
  const { id } = useParams();
  const { notify } = useAppContext();
  const { meeting: live, rename } = useMeetingContext();
  const meetings = useMeetings();
  const meeting = meetings?.find((m) => m.id === id);

  if (!meetings) return null;
  if (!meeting) {
    return (
      <Empty icon={SearchX} title="Esta reunión ya no está">
        <Link to="/reuniones">Ver las reuniones</Link>
      </Empty>
    );
  }
  return (
    <Page
      title="Reunión"
      description={formatDate(meeting.startedAt)}
      actions={
        <Toolbar>
          <MeetingActions meeting={meeting} />
        </Toolbar>
      }
    >
      <Transcript
        meeting={meeting}
        onRename={(person, name) => {
          // The one still open would write over this change.
          if (live?.id === meeting.id) return rename(person, name);
          saveMeeting(renamePerson(meeting, person, name)).catch(() =>
            notify("No se pudo guardar el nombre."),
          );
        }}
      />
    </Page>
  );
};

export default SavedMeeting;
