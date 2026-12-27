import { AudioLines, History, Mic, Settings, Users, type LucideIcon } from "lucide-react";

export interface Section {
  path: string;
  label: string;
  icon: LucideIcon;
}

/** In the order of the navigation. */
export const SECTIONS: Section[] = [
  { path: "/", label: "Traducir", icon: Mic },
  { path: "/reuniones", label: "Reuniones", icon: Users },
  { path: "/historial", label: "Historial", icon: History },
  { path: "/voces", label: "Voces", icon: AudioLines },
  { path: "/ajustes", label: "Ajustes", icon: Settings },
];
