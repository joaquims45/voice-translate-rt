import type { FC } from "react";

import Button from "@/components/Button";
import Select from "@/components/Select";
import Switch from "@/components/Switch";
import Waveform from "@/components/Waveform";
import { useAppContext } from "@/context";
import { useMicrophones } from "@/hooks/apps/useMicrophones";
import { useMicrophoneTest } from "@/hooks/apps/useMicrophoneTest";
import { Row } from "./styled";

const MicrophoneSettings: FC = () => {
  const { settings, updateSettings, notify } = useAppContext();
  const { microphone, headphones } = settings;
  const { microphones, refresh } = useMicrophones();
  const { testing, meter, toggle } = useMicrophoneTest({
    microphone,
    onOpened: refresh,
    onError: notify,
  });

  const options = [
    { value: "", label: "Predeterminado del sistema" },
    ...microphones.map(({ deviceId, label }, i) => ({
      value: deviceId,
      label: label || `Micrófono ${i + 1}`,
    })),
  ];
  if (!options.some(({ value }) => value === microphone)) {
    options.push({ value: microphone, label: "El elegido (no está conectado)" });
  }

  return (
    <>
      <Row>
        <Select
          label="Micrófono"
          value={microphone}
          options={options}
          onChange={(value) => updateSettings({ microphone: value })}
        />
        <Button onClick={toggle}>{testing ? "Terminar prueba" : "Probar micrófono"}</Button>
      </Row>
      {testing && <Waveform read={meter.read} active height={48} />}
      <Switch
        label="Uso auriculares: seguir escuchando mientras suena la traducción"
        checked={headphones}
        onChange={(value) => updateSettings({ headphones: value })}
      />
    </>
  );
};

export default MicrophoneSettings;
