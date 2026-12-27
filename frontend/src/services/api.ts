import { readLines } from "@/helpers/lines";

export type TranslationEvent =
  | { type: "transcription" | "translation"; seconds: number; text: string }
  | { type: "audio"; seconds: number; wav: Uint8Array<ArrayBuffer> }
  | { type: "done"; seconds: number };

/** The audio had no speech: expected while listening continuously. */
export class NoSpeechError extends Error {}

// The services answer in English; these are the messages a user can act on.
const MESSAGES: [RegExp, string][] = [
  [/no speech was detected/i, "No se detectó voz en el audio. Probá de nuevo, más cerca del micrófono."],
  [/silent or too quiet/i, "La grabación está en silencio o se escucha muy bajo."],
  [/at least \d+ seconds/i, "La muestra es muy corta. Grabá al menos 5 segundos de voz."],
  [/already exists/i, "Ya existe una voz con ese nombre. Elegí otro o borrá la anterior."],
  [/voice .* not found/i, "Esa voz ya no existe. Elegí otra."],
  [/not a usable audio/i, "El archivo no es un audio válido."],
  [/larger than/i, "El audio supera los 25 MB."],
  [/not ready|unreachable/i, "Los modelos todavía se están cargando. Esperá un momento."],
  [/timed out/i, "La traducción tardó demasiado. Probá con un audio más corto."],
];

export function errorMessage(status: number, body: unknown): string {
  const detail = (body as { detail?: unknown } | null)?.detail;
  const text =
    typeof detail === "string"
      ? detail
      : String((detail as { error?: unknown } | undefined)?.error ?? "");
  const known = MESSAGES.find(([pattern]) => pattern.test(text));
  if (known) return known[1];
  if (status === 413) return "El audio supera los 25 MB.";
  return `Algo falló en el servidor (error ${status}).`;
}

function toError(status: number, body: unknown): Error {
  const message = errorMessage(status, body);
  return message === MESSAGES[0]![1] ? new NoSpeechError(message) : new Error(message);
}

async function request(path: string, init?: RequestInit): Promise<Response> {
  let response: Response;
  try {
    response = await fetch(path, init);
  } catch {
    throw new Error("No se pudo conectar con el servidor.");
  }
  if (!response.ok) {
    const body: unknown = await response.json().catch(() => null);
    throw toError(response.status, body);
  }
  return response;
}

export async function isReady(): Promise<boolean> {
  try {
    return (await fetch("/api/health")).ok;
  } catch {
    return false;
  }
}

export async function listVoices(): Promise<string[]> {
  const response = await request("/api/voices");
  return ((await response.json()) as { voices: string[] }).voices;
}

export function voiceSampleUrl(name: string): string {
  return `/api/voices/${encodeURIComponent(name)}/audio`;
}

export async function createVoice(name: string, audio: Blob): Promise<void> {
  const form = new FormData();
  form.append("name", name);
  // The form cannot be submitted without ticking the consent box.
  form.append("consent", "true");
  form.append("file", audio, "sample");
  await request("/api/voices", { method: "POST", body: form });
}

export async function deleteVoice(name: string): Promise<void> {
  await request(`/api/voices/${encodeURIComponent(name)}`, { method: "DELETE" });
}

export async function getGlossary(): Promise<string[]> {
  const response = await request("/api/glossary");
  return ((await response.json()) as { terms: string[] }).terms;
}

export async function saveGlossary(terms: string[]): Promise<string[]> {
  const response = await request("/api/glossary", {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ terms }),
  });
  return ((await response.json()) as { terms: string[] }).terms;
}

export interface MeetingPhrase {
  segments: {
    start: number;
    /** Position in `speakers`, which only lasts for this phrase. */
    speaker: number | null;
    source_text: string;
    translated_text: string;
  }[];
  speakers: { embedding: number[]; seconds: number }[];
}

/** Translate a phrase in English. `identify` tells apart who said each part. */
export async function translateMeeting(audio: Blob, identify: boolean): Promise<MeetingPhrase> {
  const form = new FormData();
  form.append("file", audio, "phrase.wav");
  form.append("identify", String(identify));
  const response = await request("/api/meeting-translate", { method: "POST", body: form });
  return (await response.json()) as MeetingPhrase;
}

export async function streamTranslation(
  audio: Blob,
  voice: string,
  onEvent: (event: TranslationEvent) => void,
): Promise<void> {
  const form = new FormData();
  form.append("file", audio, "speech");
  if (voice) form.append("voice", voice);
  const response = await request("/api/speech-translate/stream", {
    method: "POST",
    body: form,
  });

  let finished = false;
  try {
    for await (const line of readLines(response.body!)) {
      const event = JSON.parse(line);
      if (event.type === "error") throw toError(event.status, event);
      if (event.type === "audio") {
        const wav = Uint8Array.from(atob(event.audio_base64), (c) => c.charCodeAt(0));
        onEvent({ type: "audio", seconds: event.seconds, wav });
      } else {
        onEvent(event);
      }
      finished = event.type === "done";
    }
  } catch (e) {
    if (e instanceof TypeError) throw new Error("Se cortó la conexión con el servidor.");
    throw e;
  }
  if (!finished) throw new Error("Se cortó la conexión con el servidor.");
}
