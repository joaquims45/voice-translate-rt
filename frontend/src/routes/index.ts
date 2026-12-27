import { AudioLines, Mic, type LucideIcon } from "lucide-react";

export interface Section {
  path: string;
  label: string;
  icon: LucideIcon;
}

/** In the order of the navigation. */
export const SECTIONS: Section[] = [
  { path: "/", label: "Traducir", icon: Mic },
  { path: "/voces", label: "Voces", icon: AudioLines },
];
