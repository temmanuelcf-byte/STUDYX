/* STUDYX Intelligence — planificateur déterministe (aucun modèle requis).
   Construit un planning réel à partir de l'emploi du temps, des échéances,
   des erreurs, des cartes dues et de la progression enregistrée. */
import { store } from '../core/store.js';
import {activeTimetable} from '../core/timetable.mjs';
import { LESSON_MAP, LESSONS_BY_SUBJECT, subShort, subName } from '../data/index.js';
import { dueCards } from '../core/srs.js';
import { getFlashcards } from '../data/index.js';

const toMin = (t) => { const [h, m] = String(t || '0:0').split(':').map(Number); return (h || 0) * 60 + (m || 0); };
const hhmm = (m) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
const dayKey = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const DAYS = ['Dimanche', 'Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi'];

/** Créneaux libres réels pour les n prochains jours. */
export function freeSlots({ days = 5, minLength = 25, from = new Date(), avoidLunch = true } = {}) {
  const out = [];
  for (let d = 0; d < days; d++) {
    const date = new Date(from.getFullYear(), from.getMonth(), from.getDate() + d);
    const dow = date.getDay();
    const dayNum = dow === 0 ? 7 : dow;
    const busy = activeTimetable(store.state)
      .filter((c) => c.day === dayNum)
      .map((c) => [toMin(c.start), toMin(c.end)]);
    if (avoidLunch) busy.push([12 * 60, 13 * 60]);
    const startOfDay = d === 0 ? Math.max(7 * 60, from.getHours() * 60 + 15) : 7 * 60;
    const endOfDay = dow === 6 ? 20 * 60 : 20 * 60; /* dimanche inclus : 20 h max */
    let cursor = startOfDay;
    const slots = [];
    busy.sort((a, b) => a[0] - b[0]);
    while (cursor + minLength <= endOfDay) {
      const conflict = busy.find(([s, e]) => cursor < e && cursor + minLength > s);
      if (conflict) { cursor = conflict[1]; continue; }
      slots.push({ date: dayKey(date), dayLabel: DAYS[dow], start: cursor, end: Math.min(cursor + 45, endOfDay) });
      cursor += 60; /* on laisse 15 min de battement entre deux séances */
    }
    out.push(...slots);
  }
  return out;
}

/** Priorités calculées : échéances, erreurs, cartes dues, chapitres non lus. */
export function priorities() {
  const today = dayKey(new Date());
  const list = [];
  for (const e of store.state.events.filter((x) => !x.done && (x.type === 'controle' || x.type === 'devoir'))) {
    const days = Math.round((new Date(e.date) - new Date(today)) / 864e5);
    if (days < 0) continue;
    list.push({
      kind: 'echeance', weight: (e.type === 'controle' ? 60 : 40) + Math.max(0, 21 - days),
      title: `${e.type === 'controle' ? 'Contrôle' : 'Devoir'} : ${e.title}`,
      detail: `${days === 0 ? "aujourd’hui" : days === 1 ? 'demain' : `dans ${days} jours`}${e.subject ? ` · ${subName(e.subject)}` : ''}`,
      subject: e.subject, date: e.date, action: { label: 'Voir', route: e.type === 'controle' ? '/controles' : '/devoirs' },
    });
  }
  const errByLesson = new Map();
  for (const err of store.state.errors) {
    if (!err.lessonId) continue;
    errByLesson.set(err.lessonId, (errByLesson.get(err.lessonId) || 0) + (err.count || 1));
  }
  for (const [lessonId, n] of [...errByLesson.entries()].sort((a, b) => b[1] - a[1]).slice(0, 6)) {
    const l = LESSON_MAP[lessonId];
    if (!l) continue;
    list.push({
      kind: 'erreurs', weight: 30 + n * 6, title: `Revoir ${l.title}`, detail: `${n} erreur(s) enregistrée(s) en QCM`,
      subject: l.sub, lessonId, action: { label: 'Leçon', route: `/lecon/${lessonId}` },
    });
  }
  const due = dueCards(getFlashcards());
  if (due.length) {
    list.push({ kind: 'srs', weight: 25 + Math.min(20, due.length), title: 'Réviser les flashcards dues', detail: `${due.length} carte(s) à échéance aujourd’hui`, action: { label: 'Flashcards', route: '/flashcards' } });
  }
  for (const l of Object.keys(store.state.progress)) {
    if (!store.state.progress[l]?.read) {
      const lesson = LESSON_MAP[l];
      if (lesson) list.push({ kind: 'lecture', weight: 12, title: `Lire ${lesson.title}`, detail: `Commencé, non lu en entier · ${subName(lesson.sub)}`, subject: lesson.sub, lessonId: l, action: { label: 'Lire', route: `/lecon/${l}` } });
      if (list.length > 40) break;
    }
  }
  list.sort((a, b) => b.weight - a.weight);
  return list;
}

/** Construit une séance de durée donnée, en minutes. */
export function buildSession({ minutes = 30, date = null } = {}) {
  const slots = freeSlots({ days: 6 });
  const slot = date ? slots.find((s) => s.date === date) || slots[0] : slots[0];
  const prio = priorities();
  const steps = [];
  let left = minutes;
  const take = (p, want) => {
    const m = Math.min(want, left);
    if (m < 5) return;
    steps.push({ title: p.title, detail: p.detail, minutes: m, action: p.action, lessonId: p.lessonId, subject: p.subject });
    left -= m;
  };
  const exam = prio.find((p) => p.kind === 'echeance');
  if (exam) take(exam, Math.round(minutes * 0.25));
  const err = prio.find((p) => p.kind === 'erreurs');
  if (err && left > 8) take(err, Math.round(minutes * 0.35));
  const srs = prio.find((p) => p.kind === 'srs');
  if (srs && left > 5) take(srs, Math.min(left, 8));
  if (left > 5) {
    const read = prio.find((p) => p.kind === 'lecture' && (!err || p.lessonId !== err.lessonId));
    if (read) take(read, left);
    else if (left > 5) steps.push({ title: 'QCM libre', detail: 'Entraînement sur la matière de ton choix', minutes: left, action: { label: 'QCM', route: '/qcm' } });
  }
  const used = steps.reduce((n, s) => n + s.minutes, 0);
  return { slot, steps, total: used, priorities: prio.slice(0, 6) };
}

export function nextControl() {
  const today = dayKey(new Date());
  return store.state.events.filter((e) => e.type === 'controle' && !e.done && e.date >= today).sort((a, b) => a.date.localeCompare(b.date))[0] || null;
}

export function weakestSubject() {
  const acc = {};
  for (const err of store.state.errors) {
    if (!err.subject) continue;
    acc[err.subject] = (acc[err.subject] || 0) + (err.count || 1);
  }
  const best = Object.entries(acc).sort((a, b) => b[1] - a[1])[0];
  return best ? { subject: best[0], count: best[1], label: subName(best[0]) } : null;
}
