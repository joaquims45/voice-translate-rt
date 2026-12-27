import type { Person } from "@/types";

export interface RenameDialogProps {
  person: Person;
  people: Person[];
  onRename: (name: string) => void;
  onClose: () => void;
}
