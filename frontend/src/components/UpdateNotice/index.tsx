import type { FC } from "react";
import { useRegisterSW } from "virtual:pwa-register/react";

import Button from "@/components/Button";
import { useSession } from "@/context/session";
import { Card, Region } from "./styled";

/** Offers a new version, but never in the middle of a translation. */
const UpdateNotice: FC = () => {
  const { active, pending } = useSession();
  const {
    needRefresh: [available, setAvailable],
    updateServiceWorker,
  } = useRegisterSW();

  return (
    <Region role="status">
      {available && !active && pending === 0 && (
        <Card>
          <p>Hay una versión nueva</p>
          <Button variant="quiet" onClick={() => setAvailable(false)}>
            Después
          </Button>
          <Button variant="primary" onClick={() => updateServiceWorker(true)}>
            Actualizar
          </Button>
        </Card>
      )}
    </Region>
  );
};

export default UpdateNotice;
