export interface Translation {
  source_text: string;
  translated_text: string;
  source_audio_seconds: number;
  audio_seconds: number;
  timings: {
    transcribe: number;
    translate: number;
    synthesize: number;
    total: number;
  };
  audio_base64: string;
}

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

async function request(path: string, init?: RequestInit): Promise<Response> {
  let response: Response;
  try {
    response = await fetch(path, init);
  } catch {
    throw new Error("No se pudo conectar con el servidor.");
  }
  if (!response.ok) {
    const body: unknown = await response.json().catch(() => null);
    throw new Error(errorMessage(response.status, body));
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

export async function translateSpeech(audio: Blob, voice: string): Promise<Translation> {
  const form = new FormData();
  form.append("file", audio, "speech");
  if (voice) form.append("voice", voice);
  const response = await request("/api/speech-translate", { method: "POST", body: form });
  return (await response.json()) as Translation;
}
