import type { FC } from "react";

import Page from "@/components/Page";
import { useMeetingContext } from "@/context/meeting";
import LiveMeeting from "@/modules/meetings/LiveMeeting";
import MeetingList from "@/modules/meetings/MeetingList";
import MeetingSetup from "@/modules/meetings/MeetingSetup";

const Meetings: FC = () => {
  const { meeting } = useMeetingContext();
  return (
    <Page
      title="Reuniones"
      description={meeting ? undefined : "Subtítulos en español de lo que se habla en inglés, con quién dijo cada cosa."}
    >
      {meeting ? <LiveMeeting /> : <MeetingSetup />}
      {!meeting && <MeetingList />}
    </Page>
  );
};

export default Meetings;
