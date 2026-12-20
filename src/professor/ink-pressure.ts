/** Safari can report zero on the initial or final sample of a Pencil stroke. */
export function penPressure(raw: number, previous?: number): number {
  if (!Number.isFinite(raw) || raw <= 0) return previous ?? 0.3;
  const measured = Math.min(1, raw);
  return previous === undefined ? measured : previous + 0.55 * (measured - previous);
}

/** Keep the existing stroke width when pressure is neutral. */
export function penWidth(pressure: number): number {
  return 3.4 * (0.35 + 1.3 * pressure);
}
