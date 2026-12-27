import { useState, type FC } from "react";

import Button from "@/components/Button";
import Dialog, { Actions } from "@/components/Dialog";
import TextField from "@/components/TextField";
import { sameName } from "@/helpers/meeting";
import type { RenameDialogProps } from "./types";

const RenameDialog: FC<RenameDialogProps> = ({ person, people, onRename, onClose }) => {
  const [name, setName] = useState("");
  const other = sameName(people, person.id, name);

  return (
    <Dialog
      title={`¿Quién es ${person.name}?`}
      description="El nombre se aplica a todo lo que dijo y a lo que diga después."
      onClose={onClose}
    >
      <form
        style={{ marginTop: 16 }}
        onSubmit={(event) => {
          event.preventDefault();
          onRename(name);
          onClose();
        }}
      >
        <TextField
          label="Nombre"
          hideLabel
          placeholder="Nombre"
          value={name}
          maxLength={40}
          autoFocus
          onChange={(event) => setName(event.target.value)}
        />
        {other && <p style={{ marginTop: 12 }}>Se va a unir con {other.name}. No se puede deshacer.</p>}
        <Actions>
          <Button variant="quiet" onClick={onClose}>
            Cancelar
          </Button>
          <Button type="submit" variant="primary" disabled={!name.trim()}>
            {other ? "Unir" : "Guardar"}
          </Button>
        </Actions>
      </form>
    </Dialog>
  );
};

export default RenameDialog;
