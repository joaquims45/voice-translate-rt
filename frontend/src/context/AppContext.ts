import { createContext } from "react";

import type { Notice, Settings } from "@/types";

export interface AppContextValue {
  settings: Settings;
  updateSettings: (changes: Partial<Settings>) => void;
  notice: Notice | null;
  notify: (text: string, kind?: Notice["kind"]) => void;
  dismiss: () => void;
  /** Whether the models are loaded. */
  ready: boolean;
  voices: string[];
  refreshVoices: () => Promise<void>;
}

export const AppContext = createContext<AppContextValue | null>(null);
