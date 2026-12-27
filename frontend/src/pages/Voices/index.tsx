import { Plus } from "lucide-react";
import { useState, type FC } from "react";

import Button from "@/components/Button";
import ConfirmDialog from "@/components/ConfirmDialog";
import Page from "@/components/Page";
import { useAppContext } from "@/context";
import { useSession } from "@/context/session";
import { voiceLabel } from "@/helpers/format";
import VoiceCard from "@/modules/voices/VoiceCard";
import VoiceWizard from "@/modules/voices/VoiceWizard";
import { deleteVoice } from "@/services/api";
import { playback } from "@/services/playback";
import { Grid, Hint } from "./styled";

const Voices: FC = () => {
  const { ready, voices, refreshVoices, updateSettings, notify } = useAppContext();
  const { active } = useSession();
  const [adding, setAdding] = useState(false);
  const [deleting, setDeleting] = useState("");

  async function remove(voice: string) {
    if (playback.getState().track?.id === `sample:${voice}`) playback.close();
    await deleteVoice(voice);
    // Also goes back to the generic voice if this one was in use.
    await refreshVoices();
    notify(`Se borró la voz ${voiceLabel(voice)}.`, "info");
  }

  async function created(voice: string) {
    setAdding(false);
    try {
      await refreshVoices();
      updateSettings({ voice });
      notify(`${voiceLabel(voice)} ya está lista para traducir.`, "info");
    } catch (error) {
      notify((error as Error).message);
    }
  }

  return (
    <Page
      title="Voces"
      description="Elegí con qué voz se escuchan tus traducciones."
      actions={
        // While the microphone is open, the sample would be translated too.
        <Button variant="primary" disabled={!ready || active} onClick={() => setAdding(true)}>
          <Plus size={18} aria-hidden="true" />
          Agregar voz
        </Button>
      }
    >
      {active && <Hint>Detené la traducción para agregar una voz.</Hint>}
      <Grid>
        {["", ...voices].map((voice) => (
          <li key={voice}>
            <VoiceCard voice={voice} onDelete={voice ? () => setDeleting(voice) : undefined} />
          </li>
        ))}
      </Grid>
      {adding && <VoiceWizard onClose={() => setAdding(false)} onCreated={created} />}
      {deleting && (
        <ConfirmDialog
          title={`¿Borrar ${voiceLabel(deleting)}?`}
          description="Se elimina la muestra de voz. No se puede deshacer."
          action="Borrar voz"
          onConfirm={() => remove(deleting)}
          onClose={() => setDeleting("")}
        />
      )}
    </Page>
  );
};

export default Voices;
