import { store } from '../legacy/core/store.js';
import { validResult, type Result, type Source } from './contracts';

const key = 'ai.suiteResults';

export function savedResults(): Result[] {
  const saved = store.get(key, []);
  return Array.isArray(saved) ? saved.filter(validResult).slice(0,25) : [];
}

export async function saveResult(result: Result) {
  if (!validResult(result)) throw new Error('Résultat invalide.');
  const next = [result, ...savedResults().filter(row => row.id !== result.id)].slice(0,25);
  store.set(key,next);
  if (await store.flush() === false) throw new Error('Impossible de confirmer la sauvegarde locale.');
}

export async function removeResult(id: string) {
  store.set(key,savedResults().filter(row=>row.id!==id));
  if (await store.flush() === false) throw new Error('Impossible de confirmer la suppression locale.');
}

export async function addLearnCards(result: Result, source?: Source) {
  if (result.task !== 'cards' || !result.items?.length) throw new Error('Aucune carte à ajouter.');
  const pack = 'suite-' + result.id;
  const existing = store.state.customCards;
  if (!existing.some(row => row.learnSet === pack)) {
    const cards = result.items.map(item => ({
      id:crypto.randomUUID(), front:item.question, back:item.answer, learnTitle:result.title.slice(0,120), learnSet:pack,
      sub:source?.subject || 'autre', type:'Learn', lessonId:null, source:item.source,
    }));
    store.set('customCards',[...existing,...cards]);
    if (await store.flush() === false) throw new Error('Impossible de confirmer l’enregistrement des cartes.');
  }
  return '/learn?tab=2&pack=' + encodeURIComponent(pack);
}
