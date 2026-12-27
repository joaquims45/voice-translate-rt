import { createContext, useCallback, useContext, type FC, type PropsWithChildren } from "react";

import { MAX_SECONDS, PAUSES } from "@/constants";
import { currentStep, type Step } from "@/helpers/steps";
import { useConversation } from "@/hooks/apps/useConversation";
import { usePlayback } from "@/hooks/apps/usePlayback";
import { useRecorder } from "@/hooks/apps/useRecorder";
import { useTranslations } from "@/hooks/apps/useTranslations";
import { addEntry } from "@/services/historyDb";
import { playback } from "@/services/playback";
import type { Turn } from "@/types";
import { useAppContext } from ".";
import { useMeetingContext } from "./meeting";

interface SessionValue {
  turns: Turn[];
  pending: number;
  /** The microphone is open. */
  active: boolean;
  /** Nothing new can be translated right now. */
  blocked: boolean;
  /** Length of the current recording, in turn mode. */
  seconds: number | null;
  step: Step | null;
  level: () => number;
  toggle: () => void;
  translateFile: (file: File) => void;
  retry: (turn: Turn) => void;
}

const SessionContext = createContext<SessionValue | null>(null);

/**
 * Lives above the routes: moving to another section must not cut a
 * conversation or the audio.
 */
export const SessionProvider: FC<PropsWithChildren> = ({ children }) => {
  const { settings, ready, notify, dismiss } = useAppContext();
  const { voice, microphone } = settings;
  const { active: inMeeting } = useMeetingContext();

  const { turns, pending, stage, translate, retry } = useTranslations({
    onError: notify,
    onFinished: (turn) => {
      if (!settings.saveHistory) return;
      addEntry(turn).catch((error: Error) =>
        notify(
          error.name === "QuotaExceededError"
            ? "No queda espacio para el historial. Borrá traducciones viejas para seguir guardando."
            : "La traducción no se pudo guardar en el historial.",
        ),
      );
    },
  });
  const recorder = useRecorder({
    maxSeconds: MAX_SECONDS,
    microphone,
    onRecorded: (audio) => translate(audio, voice),
    onError: notify,
  });
  const conversation = useConversation({
    microphone,
    segmenter: PAUSES[settings.pause],
    onPhrase: (audio) => translate(audio, voice, true),
    onError: notify,
    // Without headphones the microphone would pick up whatever is playing.
    isMuted: () => !settings.headphones && playback.audible,
  });
  const sounding = usePlayback((state) => state.kind === "live" && state.playing);

  const active = recorder.recording || conversation.listening;
  // A meeting needs the same models, and would hear the translation.
  const blocked = !ready || inMeeting || (pending > 0 && !active);

  const toggle = () => {
    if (blocked) return;
    dismiss();
    if (recorder.recording) return recorder.stop();
    if (conversation.listening) return conversation.stop();
    playback.hush();
    playback.unlock();
    void (settings.mode === "conversation" ? conversation : recorder).start();
  };

  const translateFile = useCallback(
    (file: File) => {
      dismiss();
      playback.hush();
      playback.unlock();
      translate(file, voice);
    },
    [dismiss, translate, voice],
  );

  const value: SessionValue = {
    turns,
    pending,
    active,
    blocked,
    seconds: recorder.recording ? recorder.seconds : null,
    step: currentStep({
      speaking: recorder.recording || conversation.speaking,
      listening: conversation.listening,
      stage,
      sounding,
    }),
    level: recorder.recording ? recorder.meter.read : conversation.meter.read,
    toggle,
    translateFile,
    retry,
  };
  return <SessionContext value={value}>{children}</SessionContext>;
};

export function useSession(): SessionValue {
  const value = useContext(SessionContext);
  if (!value) throw new Error("useSession needs a SessionProvider");
  return value;
}
