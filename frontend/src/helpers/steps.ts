import type { Stage } from "@/types";

export const STEPS = [
  "Escuchando",
  "Transcribiendo",
  "Traduciendo",
  "Generando voz",
  "Hablando",
] as const;
export type Step = (typeof STEPS)[number];

interface Activity {
  /** Somebody is talking to the microphone. */
  speaking: boolean;
  /** The microphone is open, waiting for somebody to talk. */
  listening: boolean;
  stage: Stage | null;
  /** The translation is being heard. */
  sounding: boolean;
}

/** The one thing worth showing, as several can happen at the same time. */
export function currentStep({ speaking, listening, stage, sounding }: Activity): Step | null {
  if (speaking) return "Escuchando";
  if (sounding) return "Hablando";
  if (stage === "transcribing") return "Transcribiendo";
  if (stage === "translating") return "Traduciendo";
  if (stage === "generating") return "Generando voz";
  return listening ? "Escuchando" : null;
}
