import { store } from '../../legacy/core/store.js';

type Layers = { borders: boolean; grid: boolean; cities: boolean };
const defaults: Layers = { borders: true, grid: false, cities: true };
const key = 'prefs.explorationLayers';

export function readLayers(): Layers {
  const saved = store.get(key, null) as Partial<Layers & { version: number }> | null;
  if (saved?.version !== 1) return defaults;
  return {
    borders: typeof saved.borders === 'boolean' ? saved.borders : defaults.borders,
    grid: typeof saved.grid === 'boolean' ? saved.grid : defaults.grid,
    cities: typeof saved.cities === 'boolean' ? saved.cities : defaults.cities,
  };
}

export async function saveLayers(layers: Layers) {
  store.set(key, { version: 1, ...layers }, { silent: true });
  return (await store.flush()) !== false;
}
