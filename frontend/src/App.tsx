import { useCallback, useEffect, useState } from "react";

import { isReady, listVoices } from "@/services/api";
import { formatClock, formatSeconds } from "@/helpers/format";
import { useConversation } from "@/hooks/apps/useConversation";
import { useRecorder } from "@/hooks/apps/useRecorder";
import { useTranslations } from "@/hooks/apps/useTranslations";
import { VoicePanel } from "./VoicePanel";

const MAX_SECONDS = 60;

export function App() {
  const [ready, setReady] = useState(false);
  const [voices, setVoices] = useState<string[]>([]);
  const [voice, setVoice] = useState("");
  const [continuous, setContinuous] = useState(false);
  const [headphones, setHeadphones] = useState(false);
  const [error, setError] = useState("");
  const { turns, pending, player, translate } = useTranslations(setError);

  const refreshVoices = useCallback(async () => setVoices(await listVoices()), []);

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    let cancelled = false;
    async function check() {
      const ok = await isReady();
      if (cancelled) return;
      setReady(ok);
      timer = setTimeout(check, ok ? 30_000 : 3_000);
    }
    void check();
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, []);

  useEffect(() => {
    if (ready) refreshVoices().catch((e: Error) => setError(e.message));
  }, [ready, refreshVoices]);

  const recorder = useRecorder({
    maxSeconds: MAX_SECONDS,
    onRecorded: (audio) => translate(audio, voice),
    onError: setError,
  });
  const conversation = useConversation({
    onPhrase: (audio) => translate(audio, voice, true),
    onError: setError,
    // Without headphones the microphone would pick up the translation.
    isMuted: () => !headphones && player.playing,
  });

  const active = recorder.recording || conversation.listening;
  const blocked = !ready || (pending > 0 && !active);

  function toggle() {
    setError("");
    player.unlock();
    if (recorder.recording) recorder.stop();
    else if (conversation.listening) conversation.stop();
    else void (continuous ? conversation : recorder).start();
  }

  let status = continuous
    ? "Tocá para empezar la conversación"
    : "Tocá para hablar en español";
  if (recorder.recording) {
    status = `${formatClock(recorder.seconds)} de ${formatClock(MAX_SECONDS)}. Tocá para traducir`;
  } else if (conversation.listening) {
    status = conversation.speaking
      ? "Escuchando…"
      : pending > 0
        ? "Traduciendo…"
        : "Hablá cuando quieras. Se traduce en cada pausa";
  } else if (!ready) {
    status = "Cargando los modelos. La primera vez puede tardar varios minutos.";
  } else if (pending > 0) {
    status = "Traduciendo…";
  }

  return (
    <main>
      <header>
        <h1>Voice Translate in Real Time</h1>
        <p>Hablá en español y escuchate en inglés. Todo se procesa en tu PC.</p>
      </header>

      <section className="talk" aria-label="Traducir">
        <button
          className={`mic ${active ? "recording" : ""}`}
          aria-label={active ? "Detener" : "Hablar"}
          disabled={blocked}
          onClick={toggle}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            {active ? (
              <rect x="7" y="7" width="10" height="10" rx="1.5" fill="currentColor" />
            ) : (
              <path
                d="M12 3a3 3 0 0 0-3 3v5a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3ZM6 11a6 6 0 0 0 12 0M12 17v4"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
              />
            )}
          </svg>
        </button>
        <p className="status" aria-live="polite">{status}</p>
        <div className="options">
          <label className="check">
            <input
              type="checkbox"
              checked={continuous}
              disabled={active}
              onChange={(e) => setContinuous(e.target.checked)}
            />
            Modo conversación: traducir en cada pausa
          </label>
          {continuous && (
            <label className="check">
              <input
                type="checkbox"
                checked={headphones}
                onChange={(e) => setHeadphones(e.target.checked)}
              />
              Uso auriculares: seguir escuchando mientras suena la traducción
            </label>
          )}
        </div>
        <label className="file">
          o traducir un archivo de audio
          <input
            type="file"
            accept="audio/*"
            disabled={blocked || active}
            onChange={(e) => {
              const file = e.target.files?.[0];
              // Cleared so the same file can be chosen again.
              e.target.value = "";
              if (!file) return;
              setError("");
              player.unlock();
              translate(file, voice);
            }}
          />
        </label>
        {error && <p className="error" role="alert">{error}</p>}
      </section>

      <VoicePanel
        voices={voices}
        selected={voice}
        disabled={blocked || active}
        onSelect={setVoice}
        onChange={refreshVoices}
      />

      {turns.length > 0 && (
        <section aria-labelledby="turns-title">
          <h2 id="turns-title">Traducciones</h2>
          <ol className="turns">
            {turns.map((turn) => (
              <li key={turn.id} className="panel">
                <p lang="es" className="source">{turn.source}</p>
                {turn.target && <p lang="en" className="target">{turn.target}</p>}
                {turn.audioUrl && (
                  <audio controls src={turn.audioUrl} onPlay={() => player.stop()} />
                )}
                {turn.error && <p className="error" role="alert">{turn.error}</p>}
                <p className="meta">
                  {turn.voice || "Voz genérica"}
                  {turn.firstAudio !== undefined &&
                    ` · primera oración lista en ${formatSeconds(turn.firstAudio)}`}
                  {turn.audioUrl && (
                    <>
                      {" · "}
                      <a href={turn.audioUrl} download={`traduccion_${turn.id + 1}.wav`}>
                        Descargar
                      </a>
                    </>
                  )}
                </p>
              </li>
            ))}
          </ol>
        </section>
      )}
    </main>
  );
}
