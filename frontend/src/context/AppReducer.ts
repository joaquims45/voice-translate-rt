import type { Notice, Settings } from "@/types";

export interface AppState {
  settings: Settings;
  notice: Notice | null;
}

export type AppAction =
  | { type: "settings"; changes: Partial<Settings> }
  | { type: "notify"; notice: Notice }
  | { type: "dismiss" };

export function appReducer(state: AppState, action: AppAction): AppState {
  switch (action.type) {
    case "settings":
      return { ...state, settings: { ...state.settings, ...action.changes } };
    case "notify":
      return { ...state, notice: action.notice };
    case "dismiss":
      return { ...state, notice: null };
  }
}
