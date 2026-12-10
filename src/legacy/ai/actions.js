/* STUDYX Intelligence — actions internes autorisées.
   Aucune action n'est exécutée à partir de code généré : uniquement des actions
   whitelistées, paramétrées et validées. Les actions destructrices demandent confirmation. */
import { store } from '../core/store.js';
import { toast, confirmDialog } from '../core/ui.js';
import { LESSON_MAP, subName } from '../data/index.js';
import { calcValue, nf } from '../core/mathx.js';
import { DICO, conjugate, TENSES, ELEMENTS } from '../data/references.js';
import { navigate } from '../main.js';
const go = (r) => navigate(r.startsWith('#') ? r.slice(1) : r);

export const ACTIONS = [
  { id: 'navigate', label: 'Ouvrir une page', destructive: false, params: ['route'], desc: 'Ouvre un module interne (#/…) après validation du préfixe.' },
  { id: 'openLesson', label: 'Ouvrir une leçon', destructive: false, params: ['lessonId', 'tab'] },
  { id: 'openMap', label: 'Ouvrir une carte mentale', destructive: false, params: ['mapId'] },
  { id: 'startQuiz', label: 'Lancer un QCM', destructive: false, params: ['lessonId|subject', 'count', 'diff'] },
  { id: 'startFlashcards', label: 'Lancer une session de flashcards', destructive: false, params: ['lessonId|subject'] },
  { id: 'calc', label: 'Calculer une expression', destructive: false, params: ['expr'] },
  { id: 'convert', label: 'Convertir une unité', destructive: false, params: ['value', 'from', 'to'] },
  { id: 'conjugate', label: 'Conjuguer un verbe', destructive: false, params: ['verb', 'tense'] },
  { id: 'dictionary', label: 'Chercher une définition', destructive: false, params: ['term'] },
  { id: 'element', label: 'Fiche d’un élément chimique', destructive: false, params: ['symbol|name'] },
  { id: 'addEvent', label: 'Ajouter une échéance', destructive: false, params: ['title', 'date', 'type', 'subject'], confirm: true },
  { id: 'addTimetable', label: 'Ajouter un cours à l’emploi du temps', destructive: false, params: ['day', 'start', 'end', 'subject'], confirm: true },
  { id: 'addError', label: 'Ajouter une erreur au carnet', destructive: false, params: ['lessonId', 'notion', 'text'], confirm: true },
  { id: 'startFocus', label: 'Démarrer une séance de concentration', destructive: false, params: ['minutes'] },
  { id: 'deleteGeneration', label: 'Supprimer une génération', destructive: true, params: ['id'] },
];

const ROUTE_OK = /^(\/|#\/)?[a-z0-9/_:?=&.-]*$/i;

export async function runAction(id, params = {}, { confirmed = false } = {}) {
  const action = ACTIONS.find((a) => a.id === id);
  if (!action) throw new Error(`Action inconnue : ${id} (aucune action hors liste blanche n’est exécutée).`);
  if (action.confirm && !confirmed) {
    const ok = await confirmDialog({ title: action.label, message: 'Confirmer cette modification de tes données scolaires ?', ok: 'Confirmer' });
    if (!ok) return { ok: false, cancelled: true };
  }
  switch (id) {
    case 'navigate': {
      const route = String(params.route || '');
      if (!ROUTE_OK.test(route)) throw new Error('Route refusée par la validation.');
      go(route.startsWith('#') || route.startsWith('/') ? route : `#/${route}`);
      return { ok: true, message: `Ouverture de ${route}` };
    }
    case 'openLesson': {
      const l = LESSON_MAP[params.lessonId];
      if (!l) throw new Error('Leçon inconnue.');
      go(`#/lecon/${l.id}${params.tab ? `?tab=${params.tab}` : ''}`);
      return { ok: true, message: l.title };
    }
    case 'openMap': {
      if (!params.mapId) throw new Error('Identifiant de carte manquant.');
      go(`#/carte/${params.mapId}`);
      return { ok: true };
    }
    case 'startQuiz': {
      const count = Math.max(5, Math.min(100, parseInt(params.count, 10) || 10));
      sessionStorage.setItem('studyx.quiz.opts', JSON.stringify({
        lessonId: params.lessonId || null, subject: params.subject || null, count, diff: params.diff || null,
      }));
      go('#/session-qcm');
      return { ok: true, message: `${count} questions` };
    }
    case 'startFlashcards': go(params.lessonId ? `#/flashcards/${params.lessonId}` : '#/flashcards'); return { ok: true };
    case 'calc': {
      const v = calcValue(String(params.expr || ''));
      return { ok: true, result: nf(v, 6) };
    }
    case 'convert': {
      const f = { m: 1, km: 1000, cm: 0.01, mm: 0.001, g: 1, kg: 1000, L: 1, mL: 0.001 };
      if (!(params.from in f) || !(params.to in f)) throw new Error('Conversion non prise en charge par cette action.');
      return { ok: true, result: nf((parseFloat(params.value) * f[params.from]) / f[params.to], 6) };
    }
    case 'conjugate': {
      const tense = TENSES.includes(params.tense) ? params.tense : 'Présent';
      const forms = conjugate(String(params.verb || ''), tense);
      if (!forms) throw new Error('Verbe inconnu du conjugueur.');
      return { ok: true, result: forms };
    }
    case 'dictionary': {
      const q = String(params.term || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
      const hit = DICO.find(([t]) => t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').includes(q));
      if (!hit) throw new Error('Terme absent du dictionnaire.');
      return { ok: true, result: hit };
    }
    case 'element': {
      const el = ELEMENTS.find(([, sym, name]) => sym.toLowerCase() === String(params.symbol || '').toLowerCase() || name.toLowerCase() === String(params.name || '').toLowerCase());
      if (!el) throw new Error('Élément inconnu.');
      return { ok: true, result: el };
    }
    case 'addEvent': {
      const ev = {
        id: `ev${Date.now()}`, type: params.type === 'controle' ? 'controle' : 'devoir',
        title: String(params.title || 'Échéance').slice(0, 120), date: params.date, subject: params.subject || null,
        done: false, createdAt: Date.now(),
      };
      if (!/^\d{4}-\d{2}-\d{2}$/.test(ev.date || '')) throw new Error('Date invalide (AAAA-MM-JJ attendu).');
      store.state.events.push(ev); store.save();
      return { ok: true, message: `« ${ev.title} » ajouté au ${ev.date}`, event: ev };
    }
    case 'addTimetable': {
      const day = parseInt(params.day, 10);
      if (!(day >= 1 && day <= 6)) throw new Error('Jour invalide.');
      if (!/^\d{1,2}:\d{2}$/.test(params.start || '') || !/^\d{1,2}:\d{2}$/.test(params.end || '')) throw new Error('Horaires invalides.');
      const c = { id: `tt${Date.now()}`, day, start: params.start, end: params.end, subject: params.subject || 'divers', room: params.room || '' };
      store.state.timetable.push(c); store.save();
      return { ok: true, message: `Cours ajouté le jour ${day} de ${c.start} à ${c.end}` };
    }
    case 'addError': {
      const l = LESSON_MAP[params.lessonId];
      if (!l) throw new Error('Leçon inconnue.');
      store.state.errors.push({ id: `er${Date.now()}`, lessonId: l.id, subject: l.sub, notion: String(params.notion || '').slice(0, 120), text: String(params.text || '').slice(0, 400), count: 1, createdAt: Date.now() });
      store.save();
      return { ok: true, message: 'Erreur ajoutée au carnet.' };
    }
    case 'startFocus': {
      const minutes = Math.max(5, Math.min(90, parseInt(params.minutes, 10) || 25));
      sessionStorage.setItem('studyx.focus.mins', String(minutes));
      go('#/concentration');
      return { ok: true, message: `Séance de ${minutes} minutes` };
    }
    case 'deleteGeneration': {
      store.state.ai.generations = (store.state.ai.generations || []).filter((g) => g.id !== params.id);
      store.save();
      return { ok: true, message: 'Génération supprimée.' };
    }
    default: throw new Error('Action non implémentée.');
  }
}

/** Parse une intention d'action dans une phrase (sans exécuter). */
export function suggestActions(text) {
  const t = text.toLowerCase();
  const out = [];
  const lessonMatch = text.match(/\b([a-z]{2,3})-(\d{2})\b/);
  if (lessonMatch && LESSON_MAP[`${lessonMatch[1]}-${lessonMatch[2]}`]) out.push({ id: 'openLesson', params: { lessonId: `${lessonMatch[1]}-${lessonMatch[2]}` }, label: 'Ouvrir la leçon citée' });
  if (/\bqcm|quiz|interroge/.test(t) && lessonMatch) out.push({ id: 'startQuiz', params: { lessonId: `${lessonMatch[1]}-${lessonMatch[2]}`, count: 10 }, label: 'Lancer 10 QCM' });
  if (/emploi du temps|planifie/.test(t)) out.push({ id: 'navigate', params: { route: '/planificateur' }, label: 'Ouvrir le planificateur' });
  return out;
}
