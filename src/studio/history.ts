/** Historique annuler/rétablir : piles de snapshots immuables, limitées. */

export interface History<T> {
  past: T[];
  future: T[];
}

export const HISTORY_LIMIT = 60;

export function emptyHistory<T>(): History<T> {
  return { past: [], future: [] };
}

/** Ajoute un snapshot (état avant mutation) et vide la pile « à refaire ». */
export function recordHistory<T>(h: History<T>, snapshot: T, limit = HISTORY_LIMIT): History<T> {
  const past = [...h.past, snapshot];
  while (past.length > limit) past.shift();
  return { past, future: [] };
}

/** Annule : renvoie l’état précédent et pousse l’état courant vers l’avenir. */
export function undoHistory<T>(h: History<T>, current: T): { history: History<T>; value: T } | null {
  if (!h.past.length) return null;
  const past = [...h.past];
  const value = past.pop() as T;
  return { history: { past, future: [...h.future, current] }, value };
}

/** Rétablit : symétrique de `undoHistory`. */
export function redoHistory<T>(h: History<T>, current: T): { history: History<T>; value: T } | null {
  if (!h.future.length) return null;
  const future = [...h.future];
  const value = future.pop() as T;
  return { history: { past: [...h.past, current], future }, value };
}

/** La saisie continue (même champ, rafraîchie rapidement) n’empile qu’une entrée. */
export function shouldRecord(
  coalesceKey: string | undefined,
  last: { key?: string; time: number } | null,
  now: number,
  windowMs = 900,
): boolean {
  if (!coalesceKey || !last || last.key !== coalesceKey) return true;
  return now - last.time > windowMs;
}
