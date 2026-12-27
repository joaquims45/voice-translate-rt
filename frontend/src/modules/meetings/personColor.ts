const COLORS = 8;

export const personColor = (id: number | null) =>
  id === null ? "var(--muted)" : `var(--person-${id % COLORS})`;
