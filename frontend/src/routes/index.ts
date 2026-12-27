import { AudioLines, History, Mic, Settings, type LucideIcon } from "lucide-react";

export interface Section {
  path: string;
  label: string;
  icon: LucideIcon;
}

/** In the order of the navigation. */
export const SECTIONS: Section[] = [
  { path: "/", label: "Traducir", icon: Mic },
  { path: "/historial", label: "Historial", icon: History },
  { path: "/voces", label: "Voces", icon: AudioLines },
  { path: "/ajustes", label: "Ajustes", icon: Settings },
];
