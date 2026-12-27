import { Captions } from "lucide-react";
import type { FC } from "react";

import Button from "@/components/Button";
import Switch from "@/components/Switch";
import { useAppContext } from "@/context";
import { useMeetingContext } from "@/context/meeting";
import { useSession } from "@/context/session";
import { Guide, Note, Start } from "./styled";

const MeetingSetup: FC = () => {
  const { ready, settings, updateSettings } = useAppContext();
  const { start } = useMeetingContext();
  const { active: talking, pending } = useSession();
  const busy = talking || pending > 0;

  let status = "";
  if (!ready) status = "Cargando los modelos…";
  else if (busy) status = "Terminá la traducción en curso para empezar.";

  return (
    <>
      <Guide>
        <div>
          <dt>Meet en el navegador</dt>
          <dd>Elegí la pestaña de Meet y dejá activado “Compartir también el audio de la pestaña”.</dd>
        </div>
        <div>
          <dt>Teams de escritorio</dt>
          <dd>
            Elegí la ventana de Teams con su audio. Si tu navegador no lo ofrece, elegí “Pantalla
            completa” y activá el audio del sistema.
          </dd>
        </div>
      </Guide>
      <Start>
        <Button variant="primary" disabled={!ready || busy} onClick={start}>
          <Captions size={18} aria-hidden="true" />
          Empezar subtítulos
        </Button>
        <Switch
          label="Incluir lo que digo yo en inglés"
          checked={settings.meetingMicrophone}
          onChange={(meetingMicrophone) => updateSettings({ meetingMicrophone })}
        />
      </Start>
      {status && <Note role="status">{status}</Note>}
      <Note>
        Solo esta aplicación recibe el audio: los demás no ven que compartís. Avisales antes de
        transcribir la reunión; en algunos lugares es obligatorio. Se guarda el texto, nunca el audio
        ni las voces.
        {settings.meetingMicrophone &&
          " Tu micrófono se escucha aunque estés silenciado en la reunión. Usá auriculares para que no capte a los demás."}
      </Note>
    </>
  );
};

export default MeetingSetup;
