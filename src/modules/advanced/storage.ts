import { store } from '../../legacy/core/store.js';

export function loadSaved<T>(id: string, validate: (value: unknown) => value is T, fallback: T): T {
  const saved = store.get('prefs.advanced.' + id, null) as {version?: number; data?: unknown} | null;
  return saved?.version === 1 && validate(saved.data) ? saved.data : fallback;
}

export async function persist<T>(id: string, data: T): Promise<boolean> {
  store.set('prefs.advanced.' + id, {version:1,data}, {silent:true});
  return (await store.flush()) !== false;
}
