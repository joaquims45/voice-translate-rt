import { useState, type FC } from "react";

import Button from "@/components/Button";
import Dialog, { Actions } from "@/components/Dialog";
import { useAppContext } from "@/context";
import type { ConfirmDialogProps } from "./types";

const ConfirmDialog: FC<ConfirmDialogProps> = ({
  title,
  description,
  action,
  onConfirm,
  onClose,
}) => {
  const { notify } = useAppContext();
  const [busy, setBusy] = useState(false);

  async function confirm() {
    setBusy(true);
    try {
      await onConfirm();
    } catch (error) {
      notify((error as Error).message);
    }
    onClose();
  }

  return (
    <Dialog title={title} description={description} busy={busy} onClose={onClose}>
      <Actions>
        <Button variant="quiet" disabled={busy} onClick={onClose}>
          Cancelar
        </Button>
        <Button variant="danger" disabled={busy} onClick={confirm}>
          {action}
        </Button>
      </Actions>
    </Dialog>
  );
};

export default ConfirmDialog;
