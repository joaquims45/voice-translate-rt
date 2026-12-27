import { CircleAlert, CircleCheck, X } from "lucide-react";
import { useEffect, type FC } from "react";

import IconButton from "@/components/IconButton";
import { useAppContext } from "@/context";
import { Card, Region } from "./styled";

const INFO_MS = 5_000;

/** Errors stay until they are dismissed; the rest goes away on its own. */
const NoticeBar: FC = () => {
  const { notice, dismiss } = useAppContext();

  useEffect(() => {
    if (notice?.kind !== "info") return;
    const timer = setTimeout(dismiss, INFO_MS);
    return () => clearTimeout(timer);
  }, [notice, dismiss]);

  return (
    <Region aria-live="assertive">
      {notice && (
        <Card>
          {notice.kind === "error" ? (
            <CircleAlert size={20} color="var(--danger)" aria-hidden="true" />
          ) : (
            <CircleCheck size={20} color="var(--ok)" aria-hidden="true" />
          )}
          <p>{notice.text}</p>
          <IconButton label="Cerrar aviso" onClick={dismiss}>
            <X size={18} />
          </IconButton>
        </Card>
      )}
    </Region>
  );
};

export default NoticeBar;
