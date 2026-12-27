export function microphoneError(error: unknown): string {
  const name = error instanceof DOMException ? error.name : "";
  if (name === "NotAllowedError") {
    return "El navegador no tiene permiso para usar el micrófono. Habilitalo desde el candado de la barra de direcciones.";
  }
  if (name === "NotFoundError") return "No se encontró ningún micrófono.";
  return "No se pudo usar el micrófono.";
}

export const MISSING_MICROPHONE =
  "El micrófono elegido no está conectado. Se usa el predeterminado.";

/** Open the chosen microphone, or the default one if it is no longer there. */
export async function openMicrophone(
  deviceId: string,
  constraints: MediaTrackConstraints = {},
): Promise<{ stream: MediaStream; missing: boolean }> {
  const open = (audio: MediaTrackConstraints) =>
    navigator.mediaDevices.getUserMedia({ audio });
  if (deviceId) {
    try {
      const stream = await open({ ...constraints, deviceId: { exact: deviceId } });
      return { stream, missing: false };
    } catch (error) {
      const name = (error as Error).name;
      if (name !== "OverconstrainedError" && name !== "NotFoundError") throw error;
    }
  }
  return { stream: await open(constraints), missing: deviceId !== "" };
}
