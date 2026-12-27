import { Mic, Square } from "lucide-react";
import { useEffect, useRef, useState, type ChangeEvent, type FC } from "react";

import Button from "@/components/Button";
import Dialog, { Actions } from "@/components/Dialog";
import PlayButton from "@/components/PlayButton";
import TextField from "@/components/TextField";
import Waveform from "@/components/Waveform";
import { SAMPLE_MAX_SECONDS, SAMPLE_MIN_SECONDS } from "@/constants";
import { useAppContext } from "@/context";
import { formatClock, toVoiceName, voiceLabel } from "@/helpers/format";
import { useRecorder } from "@/hooks/apps/useRecorder";
import { createVoice } from "@/services/api";
import { playback } from "@/services/playback";
import { Body, Consent, ErrorText, Progress, Row, Sample, Script } from "./styled";
import type { VoiceWizardProps, WizardStep } from "./types";

const STEPS: WizardStep[] = ["details", "sample", "review"];
const TITLES: Record<WizardStep, string> = {
  details: "¿De quién es la voz?",
  sample: "Grabá una muestra",
  review: "Escuchá cómo quedó",
};

const VoiceWizard: FC<VoiceWizardProps> = ({ onClose, onCreated }) => {
  const { settings, voices } = useAppContext();
  const [step, setStep] = useState<WizardStep>("details");
  const [name, setName] = useState("");
  const [consent, setConsent] = useState(false);
  const [sample, setSample] = useState<{ id: string; audio: Blob } | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const fileInput = useRef<HTMLInputElement>(null);

  const voice = toVoiceName(name);
  const taken = voices.includes(voice);

  function review(audio: Blob) {
    setSample({ id: `preview:${crypto.randomUUID()}`, audio });
    setStep("review");
  }

  const recorder = useRecorder({
    maxSeconds: SAMPLE_MAX_SECONDS,
    microphone: settings.microphone,
    onRecorded: (audio, seconds) => {
      if (seconds >= SAMPLE_MIN_SECONDS) review(audio);
      else setError(`Quedó muy corta. Grabá al menos ${SAMPLE_MIN_SECONDS} segundos.`);
    },
    onError: setError,
  });

  // The sample cannot be heard any more once this is closed.
  useEffect(
    () => () => {
      if (playback.getState().track?.id.startsWith("preview:")) playback.close();
    },
    [],
  );

  function toggleRecording() {
    if (recorder.recording) return recorder.stop();
    setError("");
    playback.hush();
    void recorder.start();
  }

  function chooseFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    setError("");
    review(file);
  }

  async function save() {
    if (!sample) return;
    setSaving(true);
    setError("");
    try {
      await createVoice(voice, sample.audio);
    } catch (e) {
      setError((e as Error).message);
      setSaving(false);
      return;
    }
    onCreated(voice);
  }

  return (
    <Dialog title={TITLES[step]} busy={saving} onClose={onClose}>
      <Progress>
        Paso {STEPS.indexOf(step) + 1} de {STEPS.length}
      </Progress>

      {step === "details" && (
        <form
          onSubmit={(event) => {
            event.preventDefault();
            setStep("sample");
          }}
        >
          <Body>
            <TextField
              label="Nombre de la voz"
              placeholder="Mi voz"
              value={name}
              maxLength={64}
              autoFocus
              error={taken ? "Ya existe una voz con ese nombre." : undefined}
              onChange={(event) => setName(event.target.value)}
            />
            <Consent>
              <input
                type="checkbox"
                checked={consent}
                onChange={(event) => setConsent(event.target.checked)}
              />
              Es mi voz, o tengo permiso de la persona para clonarla.
            </Consent>
          </Body>
          <Actions>
            <Button type="submit" variant="primary" disabled={!voice || taken || !consent}>
              Continuar
            </Button>
          </Actions>
        </form>
      )}

      {step === "sample" && (
        <Body>
          <p>
            Hablá entre 15 y {SAMPLE_MAX_SECONDS} segundos, en un lugar silencioso y con tu tono de
            siempre. Si no sabés qué decir, leé esto:
          </p>
          <Script>
            Hoy me levanté temprano, preparé unos mates y salí a caminar. Hacía frío, pero el sol ya
            pegaba lindo en la vereda. Después me puse a trabajar un rato, y a la tarde me junté con
            unos amigos para planear las vacaciones.
          </Script>
          <Waveform read={recorder.meter.read} active={recorder.recording} height={56} />
          {error && <ErrorText role="alert">{error}</ErrorText>}
          <Row>
            <Button variant="primary" onClick={toggleRecording}>
              {recorder.recording ? (
                <Square size={16} fill="currentColor" aria-hidden="true" />
              ) : (
                <Mic size={18} aria-hidden="true" />
              )}
              {recorder.recording ? `Terminar (${formatClock(recorder.seconds)})` : "Grabar"}
            </Button>
            <Button
              variant="quiet"
              disabled={recorder.recording}
              onClick={() => fileInput.current?.click()}
            >
              Elegir un archivo
            </Button>
            <input ref={fileInput} type="file" accept="audio/*" hidden onChange={chooseFile} />
          </Row>
        </Body>
      )}

      {step === "review" && sample && (
        <>
          <Body>
            <Sample>
              <PlayButton
                track={{ id: sample.id, title: "Muestra nueva", voice }}
                source={sample.audio}
                name="muestra nueva"
              />
              <div>
                <p>{voiceLabel(voice)}</p>
                <p>Tiene que oírse clara, sin ruido y sin otras personas.</p>
              </div>
            </Sample>
            {error && <ErrorText role="alert">{error}</ErrorText>}
          </Body>
          <Actions>
            <Button
              variant="quiet"
              disabled={saving}
              onClick={() => {
                playback.hush();
                setError("");
                setStep("sample");
              }}
            >
              Hacer otra
            </Button>
            <Button variant="primary" disabled={saving} onClick={save}>
              {saving ? "Guardando…" : "Guardar voz"}
            </Button>
          </Actions>
        </>
      )}
    </Dialog>
  );
};

export default VoiceWizard;
