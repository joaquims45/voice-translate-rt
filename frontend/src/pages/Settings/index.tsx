import { useId, type FC, type PropsWithChildren } from "react";
import { Link } from "react-router";

import Page from "@/components/Page";
import Segmented from "@/components/Segmented";
import Switch from "@/components/Switch";
import { useAppContext } from "@/context";
import { formatBytes } from "@/helpers/format";
import { useHistory } from "@/hooks/apps/useHistory";
import GlossaryEditor from "@/modules/settings/GlossaryEditor";
import MicrophoneSettings from "@/modules/settings/MicrophoneSettings";
import type { Pause } from "@/types";
import { Block, Fields, Hint } from "./styled";

const PAUSE_OPTIONS: { value: Pause; label: string }[] = [
  { value: "short", label: "Corta" },
  { value: "normal", label: "Normal" },
  { value: "long", label: "Larga" },
];

const SettingsBlock: FC<PropsWithChildren<{ title: string; hint: string }>> = ({
  title,
  hint,
  children,
}) => {
  const id = useId();
  return (
    <Block aria-labelledby={id}>
      <div>
        <h2 id={id}>{title}</h2>
        <Hint>{hint}</Hint>
      </div>
      <Fields>{children}</Fields>
    </Block>
  );
};

const Settings: FC = () => {
  const { settings, updateSettings } = useAppContext();
  const { entries } = useHistory();
  const bytes = entries?.reduce((sum, { audio }) => sum + audio.size, 0) ?? 0;

  return (
    <Page title="Ajustes">
      <SettingsBlock
        title="Micrófono"
        hint="Con auriculares, el micrófono no capta la traducción y podés seguir hablando."
      >
        <MicrophoneSettings />
      </SettingsBlock>
      <SettingsBlock
        title="Pausa entre frases"
        hint="En modo conversación, cuánto silencio marca el final de una frase. Se aplica la próxima vez que empieces."
      >
        <Segmented
          label="Pausa entre frases"
          value={settings.pause}
          options={PAUSE_OPTIONS}
          onChange={(pause) => updateSettings({ pause })}
        />
      </SettingsBlock>
      <SettingsBlock
        title="Historial"
        hint="Los textos y los audios quedan en este navegador, no salen de tu PC."
      >
        <Switch
          label="Guardar las traducciones"
          checked={settings.saveHistory}
          onChange={(saveHistory) => updateSettings({ saveHistory })}
        />
        {!!entries?.length && (
          <p>
            {entries.length === 1 ? "1 traducción" : `${entries.length} traducciones`},{" "}
            {formatBytes(bytes)}. <Link to="/historial">Ver historial</Link>
          </p>
        )}
      </SettingsBlock>
      <SettingsBlock
        title="Glosario"
        hint="Nombres y términos técnicos que decís seguido, para que se reconozcan bien. Conviene que sean pocos."
      >
        <GlossaryEditor />
      </SettingsBlock>
    </Page>
  );
};

export default Settings;
