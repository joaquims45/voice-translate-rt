import { useCallback, useEffect, useRef, useState } from "react";

import { isReady, listVoices, translateSpeech, type Translation } from "./api";
import { base64ToBlob, formatClock, formatSeconds } from "./format";
import { useRecorder } from "./useRecorder";
import { VoicePanel } from "./VoicePanel";

const MAX_SECONDS = 60;

interface Turn extends Omit<Translation, "audio_base64"> {
  id: number;
  voice: string;
  audioUrl: string;
}

export function App() {
  const [ready, setReady] = useState(false);
  const [voices, setVoices] = useState<string[]>([]);
  const [voice, setVoice] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [turns, setTurns] = useState<Turn[]>([]);
  const nextId = useRef(0);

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

  async function translate(audio: Blob) {
    setBusy(true);
    setError("");
    try {
      const { audio_base64, ...result } = await translateSpeech(audio, voice);
      const audioUrl = URL.createObjectURL(base64ToBlob(audio_base64, "audio/wav"));
      setTurns((all) => [{ ...result, id: nextId.current++, voice, audioUrl }, ...all]);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  const recorder = useRecorder({
    maxSeconds: MAX_SECONDS,
    onRecorded: translate,
    onError: setError,
  });

  let status = "Tocá para hablar en español";
  if (!ready) status = "Cargando los modelos. La primera vez puede tardar varios minutos.";
  else if (busy) status = "Traduciendo…";
  else if (recorder.recording) {
    status = `${formatClock(recorder.seconds)} de ${formatClock(MAX_SECONDS)}. Tocá para traducir`;
  }

  return (
    <main>
      <header>
        <h1>Voice Translate in Real Time</h1>
        <p>Hablá en español y escuchate en inglés. Todo se procesa en tu PC.</p>
      </header>

      <section className="talk" aria-label="Traducir">
        <button
          className={`mic ${recorder.recording ? "recording" : ""}`}
          aria-label={recorder.recording ? "Detener y traducir" : "Grabar"}
          disabled={!ready || busy}
          onClick={() => {
            setError("");
            if (recorder.recording) recorder.stop();
            else void recorder.start();
          }}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            {recorder.recording ? (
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
        <label className="file">
          o traducir un archivo de audio
          <input
            type="file"
            accept="audio/*"
            disabled={!ready || busy || recorder.recording}
            onChange={(e) => {
              const file = e.target.files?.[0];
              // Cleared so the same file can be chosen again.
              e.target.value = "";
              if (file) void translate(file);
            }}
          />
        </label>
        {error && <p className="error" role="alert">{error}</p>}
      </section>

      <VoicePanel
        voices={voices}
        selected={voice}
        disabled={!ready || busy || recorder.recording}
        onSelect={setVoice}
        onChange={refreshVoices}
      />

      {turns.length > 0 && (
        <section aria-labelledby="turns-title">
          <h2 id="turns-title">Traducciones</h2>
          <ol className="turns">
            {turns.map((turn, index) => (
              <li key={turn.id} className="panel">
                <p lang="es" className="source">{turn.source_text}</p>
                <p lang="en" className="target">{turn.translated_text}</p>
                <audio controls autoPlay={index === 0} src={turn.audioUrl} />
                <p className="meta">
                  {turn.voice || "Voz genérica"} · listo en{" "}
                  {formatSeconds(turn.timings.total)} (transcribir{" "}
                  {formatSeconds(turn.timings.transcribe)}, traducir{" "}
                  {formatSeconds(turn.timings.translate)}, generar voz{" "}
                  {formatSeconds(turn.timings.synthesize)}) ·{" "}
                  <a href={turn.audioUrl} download={`traduccion_${turn.id + 1}.wav`}>
                    Descargar
                  </a>
                </p>
              </li>
            ))}
          </ol>
        </section>
      )}
    </main>
  );
}
