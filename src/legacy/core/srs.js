/* STUDYX — répétition espacée locale (algorithme SM-2 simplifié) */
import { store } from './store.js';

const DAY = 864e5;

/** Grade : 0 = à revoir, 1 = difficile, 2 = bien, 3 = facile */
export function review(cardId, grade) {
  const srs = store.state.srs;
  const c = srs[cardId] || { ease: 2.5, interval: 0, reps: 0, lapses: 0, due: Date.now(), last: 0 };
  const g = Math.max(0, Math.min(3, grade));
  if (g === 0) {
    c.lapses++; c.reps = 0; c.interval = 0; c.ease = Math.max(1.3, c.ease - 0.2);
    c.due = Date.now() + 10 * 60e3; /* revoir dans 10 minutes */
  } else if (g === 1) {
    c.interval = c.interval ? Math.max(1, c.interval * 1.2) : 1;
    c.ease = Math.max(1.3, c.ease - 0.15);
    c.reps++; c.due = Date.now() + c.interval * DAY;
  } else if (g === 2) {
    c.interval = c.interval ? Math.round(c.interval * c.ease) : 1;
    c.reps++; c.due = Date.now() + c.interval * DAY;
  } else {
    c.ease = Math.min(3.2, c.ease + 0.15);
    c.interval = c.interval ? Math.round(c.interval * c.ease * 1.3) : 3;
    c.reps++; c.due = Date.now() + c.interval * DAY;
  }
  c.last = Date.now();
  srs[cardId] = c;
  store.addXP(g >= 2 ? 5 : 2, 'flashcard');
  store.save();
  return c;
}

export function dueCards(cards) {
  const now = Date.now();
  return cards.filter(c => {
    const s = store.state.srs[c.id];
    return !s || s.due <= now;
  });
}

export function newCards(cards) {
  return cards.filter(c => !store.state.srs[c.id]);
}

export function deckState(cards) {
  const now = Date.now();
  let seen = 0, due = 0, mastered = 0;
  for (const c of cards) {
    const s = store.state.srs[c.id];
    if (!s) continue;
    seen++;
    if (s.due <= now) due++;
    if (s.interval >= 21) mastered++;
  }
  return { total: cards.length, seen, due, mastered, fresh: cards.length - seen };
}

export function srsLabel(cardId) {
  const s = store.state.srs[cardId];
  if (!s) return { label: 'Nouvelle', tone: 'muted' };
  const days = Math.round((s.due - Date.now()) / DAY);
  if (s.due <= Date.now()) return { label: 'À revoir', tone: 'warn' };
  return { label: `Dans ${days <= 1 ? '1 jour' : days + ' jours'}`, tone: 'ok' };
}
