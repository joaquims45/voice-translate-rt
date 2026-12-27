import {
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useReducer,
  type FC,
  type PropsWithChildren,
} from "react";

import { useHealth } from "@/hooks/api/useHealth";
import { useVoices } from "@/hooks/api/useVoices";
import { playback } from "@/services/playback";
import { loadSettings, saveSettings } from "@/services/settingsStorage";
import type { Notice, Settings } from "@/types";
import { AppContext, type AppContextValue } from "./AppContext";
import { appReducer } from "./AppReducer";

export const AppProvider: FC<PropsWithChildren> = ({ children }) => {
  const [{ settings, notice }, dispatch] = useReducer(appReducer, null, () => ({
    settings: loadSettings(),
    notice: null,
  }));

  const updateSettings = useCallback(
    (changes: Partial<Settings>) => dispatch({ type: "settings", changes }),
    [],
  );
  const notify = useCallback(
    (text: string, kind: Notice["kind"] = "error") =>
      dispatch({ type: "notify", notice: { text, kind } }),
    [],
  );
  const dismiss = useCallback(() => dispatch({ type: "dismiss" }), []);

  const ready = useHealth();
  const { voices, refresh: refreshVoices } = useVoices({
    ready,
    onLoaded: (all) => {
      // The voice in use may have been deleted from another tab.
      if (settings.voice && !all.includes(settings.voice)) updateSettings({ voice: "" });
    },
    onError: notify,
  });

  useEffect(() => saveSettings(settings), [settings]);
  useEffect(() => playback.setVolume(settings.volume), [settings.volume]);
  useEffect(() => {
    playback.onError = () => notify("No se pudo reproducir el audio.");
  }, [notify]);

  const value = useMemo<AppContextValue>(
    () => ({
      settings,
      updateSettings,
      notice,
      notify,
      dismiss,
      ready,
      voices,
      refreshVoices,
    }),
    [settings, updateSettings, notice, notify, dismiss, ready, voices, refreshVoices],
  );
  return <AppContext value={value}>{children}</AppContext>;
};

export function useAppContext(): AppContextValue {
  const value = useContext(AppContext);
  if (!value) throw new Error("useAppContext needs an AppProvider");
  return value;
}
