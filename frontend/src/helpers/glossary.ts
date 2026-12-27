/** Same limits as the speech recognition service. */
export const MAX_TERMS = 60;
export const MAX_TERM_CHARS = 40;

/**
 * Adds what the user typed, which may be several terms separated by commas.
 * Returns a message if it is not possible.
 */
export function addTerms(terms: string[], text: string): string[] | string {
  const added = text
    .split(/[,\n]/)
    .map((term) => term.trim())
    .filter(Boolean);
  if (added.some((term) => term.startsWith("#"))) return "Un término no puede empezar con #.";
  if (added.some((term) => term.length > MAX_TERM_CHARS)) {
    return `Cada término puede tener hasta ${MAX_TERM_CHARS} caracteres.`;
  }
  const all = [...new Set([...terms, ...added])];
  if (all.length > MAX_TERMS) return `El glosario admite hasta ${MAX_TERMS} términos.`;
  return all;
}
