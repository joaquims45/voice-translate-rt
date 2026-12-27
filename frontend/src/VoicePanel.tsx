import { useEffect, useState } from "react";

import { createVoice, deleteVoice } from "@/services/api";
import { formatClock, toVoiceName } from "@/helpers/format";
import { useRecorder } from "@/hooks/apps/useRecorder";

const SAMPLE_SECONDS = 30;

interface Props {
  voices: string[];
  selected: string;
  disabled: boolean;
  onSelect: (voice: string) => void;
  onChange: () => Promise<void>;
}

export function VoicePanel({ voices, selected, disabled, onSelect, onChange }: Props) {
  const [adding, setAdding] = useState(false);
  const [error, setError] = useState("");

  async function remove() {
    if (!confirm(`¿Borrar la voz "${selected}"? No se puede deshacer.`)) return;
    setError("");
    try {
      await deleteVoice(selected);
      onSelect("");
      await onChange();
    } catch (e) {
      setError((e as Error).message);
    }
  }

  return (
    <section className="panel" aria-labelledby="voice-title">
      <h2 id="voice-title">Voz de salida</h2>
      <div className="row">
        <select
          aria-label="Voz de salida"
          value={selected}
          disabled={disabled}
          onChange={(e) => onSelect(e.target.value)}
        >
          <option value="">Voz genérica</option>
          {voices.map((voice) => (
            <option key={voice}>{voice}</option>
          ))}
        </select>
        {selected && (
          <button className="quiet" disabled={disabled} onClick={remove}>
            Borrar
          </button>
        )}
        {!adding && (
          <button disabled={disabled} onClick={() => setAdding(true)}>
            Agregar mi voz
          </button>
        )}
      </div>
      {error && <p className="error" role="alert">{error}</p>}
      {adding && (
        <NewVoice
          onCancel={() => setAdding(false)}
          onCreated={async (name) => {
            await onChange();
            onSelect(name);
            setAdding(false);
          }}
        />
      )}
    </section>
  );
}

function NewVoice({
  onCancel,
  onCreated,
}: {
  onCancel: () => void;
  onCreated: (name: string) => Promise<void>;
}) {
  const [name, setName] = useState("mi_voz");
  const [consent, setConsent] = useState(false);
  const [audio, setAudio] = useState<Blob | null>(null);
  const [preview, setPreview] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const recorder = useRecorder({
    maxSeconds: SAMPLE_SECONDS,
    onRecorded: setAudio,
    onError: setError,
  });

  useEffect(() => {
    if (!audio) return setPreview("");
    const url = URL.createObjectURL(audio);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [audio]);

  const voiceName = toVoiceName(name);

  async function save(event: React.FormEvent) {
    event.preventDefault();
    if (!audio) return;
    setSaving(true);
    setError("");
    try {
      await createVoice(voiceName, audio);
      await onCreated(voiceName);
    } catch (e) {
      setError((e as Error).message);
      setSaving(false);
    }
  }

  return (
    <form className="new-voice" onSubmit={save}>
      <p>
        Hablá en español durante 15 a 30 segundos, en un lugar silencioso y con tu
        tono normal. Podés contar qué hiciste hoy.
      </p>
      <label>
        Nombre
        <input value={name} maxLength={64} onChange={(e) => setName(e.target.value)} />
      </label>
      <div className="row">
        <button
          type="button"
          className={recorder.recording ? "recording" : ""}
          disabled={saving}
          onClick={() => {
            setError("");
            if (recorder.recording) return recorder.stop();
            setAudio(null);
            void recorder.start();
          }}
        >
          {recorder.recording
            ? `Detener (${formatClock(recorder.seconds)})`
            : audio
              ? "Grabar de nuevo"
              : "Grabar muestra"}
        </button>
        <label className="file">
          o elegir un archivo
          <input
            type="file"
            accept="audio/*"
            disabled={saving || recorder.recording}
            onChange={(e) => {
              setError("");
              setAudio(e.target.files?.[0] ?? null);
            }}
          />
        </label>
      </div>
      {preview && <audio controls src={preview} aria-label="Muestra grabada" />}
      <label className="check">
        <input
          type="checkbox"
          checked={consent}
          onChange={(e) => setConsent(e.target.checked)}
        />
        Es mi voz, o tengo permiso de la persona para clonarla.
      </label>
      {error && <p className="error" role="alert">{error}</p>}
      <div className="row">
        <button className="primary" disabled={!audio || !consent || !voiceName || saving}>
          {saving ? "Guardando…" : "Guardar voz"}
        </button>
        <button type="button" className="quiet" disabled={saving} onClick={onCancel}>
          Cancelar
        </button>
      </div>
    </form>
  );
}
