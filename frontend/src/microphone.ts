export function microphoneError(error: unknown): string {
  const name = error instanceof DOMException ? error.name : "";
  if (name === "NotAllowedError") {
    return "El navegador no tiene permiso para usar el micrófono. Habilitalo desde el candado de la barra de direcciones.";
  }
  if (name === "NotFoundError") return "No se encontró ningún micrófono.";
  return "No se pudo usar el micrófono.";
}
