import rawIndex from './data/index.json';
import type { SessionIndex, StudyxSession } from './types';

export const sessionIndex = rawIndex as SessionIndex;
const modules = import.meta.glob<{ default: StudyxSession }>('./data/SX2-*.json');

export async function loadSession(id: string) {
  const load = modules[`./data/${id}.json`];
  if (!load) throw new Error('Cette séance est indisponible.');
  return (await load()).default;
}
