import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  type FC,
  type PropsWithChildren,
} from "react";

import { useFloatingWindow } from "@/hooks/apps/useFloatingWindow";
import { useMeeting } from "@/hooks/apps/useMeeting";
import FloatingSubtitles from "@/modules/meetings/FloatingSubtitles";
import { saveMeeting } from "@/services/historyDb";
import { playback } from "@/services/playback";
import type { Meeting } from "@/types";
import { useAppContext } from ".";

type MeetingValue = ReturnType<typeof useMeeting> & {
  floating: Pick<ReturnType<typeof useFloatingWindow>, "supported" | "open" | "close"> & {
    isOpen: boolean;
  };
};

const MeetingContext = createContext<MeetingValue | null>(null);

/** Above the routes, so that the subtitles go on in any section. */
export const MeetingProvider: FC<PropsWithChildren> = ({ children }) => {
  const { settings, notify } = useAppContext();
  const { floating, supported, open, close: closeFloating } = useFloatingWindow();

  const save = (meeting: Meeting) => {
    if (!settings.saveHistory || meeting.lines.length === 0) return;
    saveMeeting(meeting).catch(() => notify("La reunión no se pudo guardar en este navegador."));
  };
  const session = useMeeting({
    microphone: settings.meetingMicrophone ? settings.microphone : null,
    isSounding: () => playback.audible,
    onChange: save,
    onError: notify,
  });
  const { meeting, active, pending, level, start, stop, rename, close } = session;

  const openFloating = useCallback(
    () => open().catch(() => notify("No se pudo abrir la ventana de subtítulos.")),
    [open, notify],
  );
  const isOpen = floating !== null;

  const value = useMemo<MeetingValue>(
    () => ({
      meeting,
      active,
      pending,
      level,
      start,
      stop,
      rename,
      close,
      floating: { supported, isOpen, open: openFloating, close: closeFloating },
    }),
    [
      meeting,
      active,
      pending,
      level,
      start,
      stop,
      rename,
      close,
      supported,
      isOpen,
      openFloating,
      closeFloating,
    ],
  );

  return (
    <MeetingContext value={value}>
      {children}
      {floating && <FloatingSubtitles window={floating} meeting={meeting} active={active} />}
    </MeetingContext>
  );
};

export function useMeetingContext(): MeetingValue {
  const value = useContext(MeetingContext);
  if (!value) throw new Error("useMeetingContext needs a MeetingProvider");
  return value;
}
