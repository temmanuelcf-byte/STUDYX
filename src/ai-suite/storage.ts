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

/** Enregistre les cartes explicitement validées dans le moteur FSRS partagé. */
export async function addDailyCards(result: Result, source?: Source) {
  if (!validResult(result) || result.task !== 'cards' || !result.items?.length) throw new Error('Aucune carte à ajouter.');
  const workspace = store.state;
  const [{ mutate, tablesState }, { fingerprint }] = await Promise.all([
    import('../arena/core/database/db'), import('../arena/core/srs/format.mjs'),
  ]);
  const items = result.items;
  if (store.state !== workspace) throw new Error('L’espace actif a changé.');
  return mutate(() => {
    const tables = tablesState();
    const cards = (tables.flashcards ??= []);
    const decks = (tables.decks ??= []);
    const now = Date.now();
    const subjectId = source?.subject;
    const deckId = 'fusion:' + (subjectId || 'autre');
    const known = new Set(cards.map(row => row.fingerprint ?? fingerprint({
      subject:row.subjectId ?? '', type:row.cardType ?? 'text', front:row.front, back:row.back,
    })));
    let count = 0;
    for (const [index, item] of items.entries()) {
      const pair = {front:item.question, back:item.answer};
      const identity = fingerprint({subject:subjectId ?? '', type:'text', ...pair});
      if (known.has(identity)) continue;
      const label = item.source.title + (item.source.page ? (item.source.location === 'slide' ? ' · diapositive ' : ' · page ') + item.source.page : '');
      cards.push({
        ...pair, id:'fusion:' + result.id + ':' + index, deckId, extra:label, subjectId,
        fingerprint:identity, origin:'utilisateur', cardType:'text', tags:['fusion'], createdAt:now,
        due:now, intervalDays:0, ease:2.4, reps:0, lapses:0,
      });
      known.add(identity);
      count++;
    }
    if (count && !decks.some(deck => deck.id === deckId)) {
      decks.push({id:deckId, name:'Cours importés' + (subjectId ? ' · ' + subjectId : ''), subjectId, createdAt:now});
    }
    return count;
  });
}
