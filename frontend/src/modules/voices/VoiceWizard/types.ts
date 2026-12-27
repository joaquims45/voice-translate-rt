export interface VoiceWizardProps {
  onClose: () => void;
  onCreated: (voice: string) => void;
}

export type WizardStep = "details" | "sample" | "review";
