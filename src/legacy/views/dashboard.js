/* STUDYX — tableau de bord (grille Bento personnalisable) */
import { h, ico, clear, pad, fmtMin, fmtClock, DAYS_S, MONTHS, fmtDateLong, tahitiNow, popover, toast } from '../core/ui.js';
import { icon } from '../core/icons.js';
import { store } from '../core/store.js';
import {activeTimetable} from '../core/timetable.mjs';
import { LESSONS, SUBJECT_MAP, subName, subColor, subShort, contentStats, getMaps } from '../data/index.js';
import { pageHeader, ring, subBadge, emptyState, progressDashboard, dueCount, sectionTitle } from './common.js';
import { navigate } from '../main.js';

const WIDGETS = {
  today: { title: 'Bonjour', icon: 'sun', size: 12 },
  current: { title: 'Cours actuel', icon: 'clock', size: 4 },
  next: { title: 'Prochain cours', icon: 'calendar', size: 4 },
  progress: { title: 'Progression', icon: 'chart-line', size: 4 },
  timetable: { title: 'Emploi du temps', icon: 'calendar-days', size: 8 },
  homework: { title: 'Devoirs', icon: 'clipboard-list', size: 4 },
  review: { title: 'Révisions intelligentes', icon: 'brain', size: 4 },
  notes: { title: 'Notes', icon: 'chart', size: 4 },
  focus: { title: 'Concentration', icon: 'timer', size: 4 },
  voyage: { title: 'Voyage de révision', icon: 'train', size: 4 },
};

let clockTimer = null;

export function dashboardView() {
  const root = h('div', { class: 'view' });
  root.dataset.title = 'Accueil';
  if (clockTimer) clearInterval(clockTimer);

  const t = tahitiNow();
  const hh = t.getHours();
  const greet = hh < 6 ? 'Bonne nuit' : hh < 12 ? 'Bonjour' : hh < 18 ? 'Bon après-midi' : 'Bonsoir';
  const prefs = store.state.prefs;
  const widgets = (prefs.widgets || []).filter(w => !w.hidden);

  root.appendChild(pageHeader({
    title: `${greet}, ${store.state.profile.name.split(' ')[0]}`,
    subtitle: fmtDateLong(tahitiNow()),
    actions: [
      h('button', { class: 'btn pri', html: `${ico('play')}<span>Commencer une séance</span>`, onclick: () => navigate('/concentration') }),
      h('button', { class: 'btn', html: `${ico('sliders')}<span>Widgets</span>`, onclick: () => widgetSettings() }),
    ],
  }));

  /* STUDYX Intelligence — accès direct depuis l'accueil */
  const askIa = (q) => { if (q) sessionStorage.setItem('studyx.ai.prefill', q); navigate('/ia'); };
  root.appendChild(h('div', { class: 'card ai-home' },
    h('div', { class: 'ai-home-l' },
      h('span', { class: 'ai-home-orb', html: icon('sparkles') }),
      h('div', {},
        h('b', { text: 'STUDYX Intelligence' }),
        h('span', { class: 'tiny muted', text: 'Ton assistant local : cours, cartes, QCM, documents, planning.' }))),
    h('div', { class: 'ai-home-chips chips' },
      h('button', { class: 'chip', text: 'Planifier 30 min', onclick: () => askIa('Planifie-moi une séance de révision de 30 minutes') }),
      h('button', { class: 'chip', text: 'Mes difficultés', onclick: () => askIa('Quelles sont mes difficultés principales ?') }),
      h('button', { class: 'chip', text: 'Réviser un chapitre', onclick: () => askIa('Explique-moi les ensembles de nombres') })),
    h('button', { class: 'btn pri', html: `${ico('sparkles')}<span>Ouvrir l’assistant</span>`, onclick: () => askIa('') })));

  const grid = h('div', { class: 'bento' });
  for (const w of widgets) {
    const def = WIDGETS[w.id];
    if (!def) continue;
    const card = h('div', {
      class: `card s${w.size || def.size} widget`, draggable: 'true', dataset: { wid: w.id },
      ondragstart: (e) => { e.dataTransfer.setData('text/plain', w.id); e.currentTarget.classList.add('drag-ghost'); },
      ondragend: (e) => { e.currentTarget.classList.remove('drag-ghost'); },
      ondragover: (e) => { e.preventDefault(); },
      ondrop: (e) => { e.preventDefault(); const from = e.dataTransfer.getData('text/plain'); if (from && from !== w.id) moveWidget(from, w.id); },
    },
      h('div', { class: 'card-h' },
        h('span', { class: 'ico', html: icon(def.icon) }),
        h('span', { class: 't', text: def.title }),
        h('span', { class: 'r' },
          h('button', {
            class: 'icon-btn', style: { width: '22px', height: '22px' }, 'aria-label': 'Options du widget', html: ico('more-horizontal'),
            onclick: (e) => widgetMenu(e.currentTarget, w)
          }))),
      renderWidget(w.id));
    grid.appendChild(card);
  }
  root.appendChild(grid);

  root.appendChild(sectionTitle('Reprendre', h('a', { class: 'more', href: '#/bibliotheque', html: `<span>Toute la bibliothèque</span>${ico('chevron-right')}` })));
  const recent = recentLessons(4);
  root.appendChild(recent.length ? h('div', { class: 'grid-auto' }, ...recent.map(l => lessonCard(l))) : emptyState({
    icon: 'book-open', title: 'Aucune leçon ouverte pour l’instant',
    text: 'Ouvre une leçon de la bibliothèque : STUDYX mémorise ta position et ta progression.',
    action: h('a', { class: 'btn pri', href: '#/bibliotheque', text: 'Ouvrir la bibliothèque' }),
  }));

  /* horloge live */
  const clock = root.querySelector('#liveClock');
  if (clock) {
    const tick = () => { const d = tahitiNow(); if (clock.isConnected) clock.textContent = `${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`; else clearInterval(clockTimer); };
    tick(); clockTimer = setInterval(tick, 1000);
  }
  return root;
}

/* ---------- widgets ---------- */
function renderWidget(id) {
  switch (id) {
    case 'today': return wToday();
    case 'current': return wCurrent();
    case 'next': return wNext();
    case 'progress': return wProgress();
    case 'timetable': return wTimetable();
    case 'homework': return wHomework();
    case 'review': return wReview();
    case 'notes': return wNotes();
    case 'focus': return wFocus();
    case 'voyage': return wVoyage();
    default: return h('div');
  }
}

function wToday() {
  const in30 = upcoming(30);
  const next = in30[0];
  const st = progressDashboard();
  return h('div', { style: { display: 'grid', gridTemplateColumns: '1fr auto', gap: '16px', alignItems: 'center' } },
    h('div', {},
      h('div', { class: 'tag-today', text: 'Heure de Tahiti' }),
      h('div', { class: 'clock-big', id: 'liveClock', text: (() => { const d = tahitiNow(); return `${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`; })() }),
      h('div', { class: 'muted', style: { fontSize: '13px', marginTop: '6px' }, text: next ? `Prochain rendez-vous : ${next.title} dans ${fmtMin(Math.round((next.at - Date.now()) / 60000))}` : 'Aucun événement à venir : bonne journée d’étude.' }),
      h('div', { class: 'chips', style: { marginTop: '12px' } },
        h('span', { class: 'chip', html: `${ico('flame')}<span>${st.streak} j de série</span>` }),
        h('span', { class: 'chip', html: `${ico('sparkles')}<span>${st.xp} XP</span>` }),
        h('span', { class: 'chip', html: `${ico('brain')}<span>${dueCount()} cartes à revoir</span>` }))),
    h('div', { style: { display: 'flex', gap: '6px' } },
      miniStat('Cours', countTodayCourses(), 'calendar'),
      miniStat('Devoirs', countDue('devoir'), 'clipboard-list'),
      miniStat('Contrôles', countDue('controle'), 'exam')));
}
function miniStat(label, value, ic) {
  return h('div', { style: { textAlign: 'center', minWidth: '58px' } },
    h('div', { style: { width: '30px', height: '30px', margin: '0 auto 4px', borderRadius: '9px', background: 'var(--card-2)', display: 'grid', placeItems: 'center', color: 'var(--text-2)' }, html: icon(ic) }),
    h('div', { style: { fontWeight: '700', fontSize: '17px', fontVariantNumeric: 'tabular-nums' }, text: String(value) }),
    h('div', { class: 'tiny muted', text: label }));
}

function todayCourses() {
  const day = (new Date().getDay() + 6) % 7 + 1; /* 1 = lundi */
  return activeTimetable(store.state).filter(c => c.day === day).sort((a, b) => a.start.localeCompare(b.start));
}
function countTodayCourses() { return todayCourses().length; }
function countDue(type) {
  const key = new Date().toISOString().slice(0, 10);
  return store.state.events.filter(e => e.type === type && !e.done && e.date >= key && e.date <= addKey(key, 7)).length;
}
function addKey(k, days) { const d = new Date(`${k}T12:00`); d.setDate(d.getDate() + days); return d.toISOString().slice(0, 10); }

function currentCourse() {
  const now = new Date();
  const mins = now.getHours() * 60 + now.getMinutes();
  return todayCourses().find(c => toMin(c.start) <= mins && mins < toMin(c.end)) || null;
}
function nextCourse() {
  const now = new Date();
  const mins = now.getHours() * 60 + now.getMinutes();
  return todayCourses().find(c => toMin(c.start) > mins) || null;
}
const toMin = (hhmm) => { const [a, b] = hhmm.split(':').map(Number); return a * 60 + b; };

function wCurrent() {
  const c = currentCourse();
  if (!c) return emptyState({ icon: 'clock', title: 'Aucun cours en ce moment', text: 'Renseigne ton emploi du temps pour voir le cours en cours et le temps restant.', action: h('a', { class: 'btn sm', href: '#/emploi-du-temps', text: 'Ouvrir l’emploi du temps' }) });
  const now = new Date();
  const elapsed = now.getHours() * 60 + now.getMinutes() - toMin(c.start);
  const total = toMin(c.end) - toMin(c.start);
  const pct = Math.max(0, Math.min(100, (elapsed / total) * 100));
  return h('div', { dataset: { sub: c.subject } },
    h('div', { style: { display: 'flex', alignItems: 'center', gap: '9px', marginBottom: '10px' } },
      h('span', { class: 'sub-ico', style: { background: `color-mix(in srgb, ${subColor(c.subject)} 14%, transparent)`, color: subColor(c.subject) }, html: icon(SUBJECT_MAP[c.subject]?.icon) }),
      h('div', {}, h('div', { style: { fontWeight: '650', fontSize: '14.5px' }, text: c.title || subName(c.subject) }),
        h('div', { class: 'tiny muted', text: `${c.start} – ${c.end}${c.room ? ' · ' + c.room : ''}` }))),
    h('div', { class: 'bar' }, h('i', { style: { width: `${pct}%`, background: subColor(c.subject) } })),
    h('div', { style: { display: 'flex', justifyContent: 'space-between', marginTop: '6px' } },
      h('span', { class: 'tiny muted', text: `${Math.round(pct)} % écoulé` }),
      h('span', { class: 'tiny', style: { fontWeight: '600' }, text: `${fmtMin(total - elapsed)} restantes` })),
    h('div', { style: { marginTop: '10px' } },
      h('a', { class: 'btn sm block', href: `#/matieres`, text: 'Accéder à la matière' })));
}

function wNext() {
  const n = nextCourse();
  if (!n) return emptyState({ icon: 'calendar', title: 'Pas d’autre cours aujourd’hui', text: 'Profites-en pour réviser : STUDYX propose des séances courtes et ciblées.', action: h('a', { class: 'btn sm', href: '#/revisions', text: 'Voir les révisions' }) });
  const now = new Date();
  const diff = toMin(n.start) - (now.getHours() * 60 + now.getMinutes());
  return h('div', { dataset: { sub: n.subject } },
    h('div', { style: { display: 'flex', alignItems: 'center', gap: '9px' } },
      h('span', { class: 'sub-ico', style: { background: `color-mix(in srgb, ${subColor(n.subject)} 14%, transparent)`, color: subColor(n.subject) }, html: icon(SUBJECT_MAP[n.subject]?.icon) }),
      h('div', {}, h('div', { style: { fontWeight: '650', fontSize: '14.5px' }, text: n.title || subName(n.subject) }),
        h('div', { class: 'tiny muted', text: `${n.start} – ${n.end}${n.room ? ' · ' + n.room : ''}` }))),
    h('div', { style: { marginTop: '12px', display: 'flex', alignItems: 'center', gap: '8px' } },
      h('div', { style: { fontSize: '22px', fontWeight: '700', letterSpacing: '-.03em' }, text: fmtMin(diff) }),
      h('span', { class: 'tiny muted', text: 'avant le début' })),
    h('div', { style: { marginTop: '10px' } },
      h('a', { class: 'btn sm block', href: `#/revisions`, html: `${ico('brain')}<span>Révision rapide</span>` })));
}

function wProgress() {
  const p = progressDashboard();
  const pct = Math.round((p.read / Math.max(1, contentStats().lessons)) * 100);
  return h('div', { style: { display: 'flex', gap: '14px', alignItems: 'center' } },
    ring(pct, 58),
    h('div', { style: { flex: 1, minWidth: 0 } },
      h('div', { class: 'kv' }, h('span', { class: 'k', text: 'Leçons lues' }), h('span', { class: 'v', text: `${p.read} / ${contentStats().lessons}` })),
      h('div', { class: 'kv' }, h('span', { class: 'k', text: 'Questions répondues' }), h('span', { class: 'v', text: String(p.quizCount) })),
      h('div', { class: 'kv' }, h('span', { class: 'k', text: 'Cartes révisées' }), h('span', { class: 'v', text: String(p.cardsSeen) })),
      h('div', { class: 'kv' }, h('span', { class: 'k', text: 'Temps de travail' }), h('span', { class: 'v', text: fmtMin(p.minutes) }))));
}

function wTimetable() {
  const courses = todayCourses();
  const now = new Date();
  const mins = now.getHours() * 60 + now.getMinutes();
  if (!courses.length) return emptyState({ icon: 'calendar-days', title: 'Emploi du temps vide', text: 'Importe ton fichier ICS ou ajoute tes cours manuellement : STUDYX n’invente aucun horaire.', action: h('a', { class: 'btn sm', href: '#/emploi-du-temps', text: 'Configurer' }) });
  return h('div', {},
    h('div', { style: { display: 'flex', flexDirection: 'column', gap: '3px' } },
      ...courses.map(c => {
        const s = toMin(c.start), e = toMin(c.end);
        const active = mins >= s && mins < e;
        const past = mins >= e;
        return h('div', {
          style: { display: 'flex', gap: '9px', alignItems: 'center', opacity: past ? .45 : 1, padding: '4px 6px', borderRadius: '8px', background: active ? 'var(--accent-soft)' : 'transparent' }
        },
          h('span', { class: 'tiny num muted', style: { width: '36px' }, text: c.start }),
          h('span', { style: { width: '3px', height: '22px', borderRadius: '2px', background: subColor(c.subject), flex: '0 0 3px' } }),
          h('span', { style: { fontSize: '12.5px', fontWeight: active ? '650' : '500', flex: 1 }, text: c.title || subName(c.subject) }),
          active ? h('span', { class: 'pill acc', text: 'en cours' }) : null);
      })),
    h('div', { style: { marginTop: '8px', borderTop: '1px solid var(--border)', paddingTop: '8px', display: 'flex', gap: '6px', flexWrap: 'wrap' } },
      ...[{ d: 1, n: 'Lun' }, { d: 2, n: 'Mar' }, { d: 3, n: 'Mer' }, { d: 4, n: 'Jeu' }, { d: 5, n: 'Ven' }, { d: 6, n: 'Sam' }].map(d => {
        const cnt = activeTimetable(store.state).filter(c => c.day === d.d).length;
        return h('a', { class: 'chip', href: '#/emploi-du-temps', style: { height: '26px', fontSize: '11.5px' }, text: `${d.n} · ${cnt}` });
      })));
}

function wHomework() {
  const key = new Date().toISOString().slice(0, 10);
  const items = store.state.events.filter(e => (e.type === 'devoir' || e.type === 'controle') && !e.done).sort((a, b) => a.date.localeCompare(b.date)).slice(0, 4);
  if (!items.length) return emptyState({ icon: 'clipboard-list', title: 'Aucun devoir enregistré', text: 'Ajoute un devoir pour le voir apparaître ici et dans le planificateur.', action: h('a', { class: 'btn sm', href: '#/devoirs', text: 'Ajouter un devoir' }) });
  return h('div', { class: 'list' }, ...items.map(e => h('div', { class: 'row', style: { padding: '8px 10px' } },
    h('span', { class: 'pill', style: { background: e.type === 'controle' ? 'color-mix(in srgb, var(--err) 12%, transparent)' : 'var(--card-2)', color: e.type === 'controle' ? 'var(--err)' : 'var(--text-2)' }, text: e.type === 'controle' ? 'Contrôle' : 'Devoir' }),
    h('div', { class: 'grow' }, h('div', { class: 't', style: { fontSize: '12.5px' }, text: e.title }), h('div', { class: 's', text: `${e.date}${e.subject ? ' · ' + subShort(e.subject) : ''}` })))));
}

function wReview() {
  const errors = store.state.errors;
  const due = dueCount();
  const nextCtrl = store.state.events.filter(e => e.type === 'controle' && e.date >= new Date().toISOString().slice(0, 10)).sort((a, b) => a.date.localeCompare(b.date))[0];
  const weak = errors.slice(0, 3);
  return h('div', {},
    h('div', { style: { display: 'flex', gap: '6px', flexWrap: 'wrap', marginBottom: '9px' } },
      h('a', { class: 'chip acc', href: '#/erreurs', html: `${ico('alert')}<span>${errors.length} erreurs</span>` }),
      h('a', { class: 'chip', href: '#/flashcards', html: `${ico('cards')}<span>${due} dues</span>` }),
      nextCtrl ? h('a', { class: 'chip', href: '#/controles', html: `${ico('exam')}<span>${nextCtrl.date.slice(5)}</span>` }) : null),
    weak.length ? h('div', { class: 'list' }, ...weak.map(e => h('div', { class: 'tiny', style: { display: 'flex', gap: '6px', alignItems: 'center' } },
      h('span', { style: { color: 'var(--err)' }, html: ico('x-circle') }),
      h('span', { style: { flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }, text: e.notion || e.text || 'Erreur' }),
      h('span', { class: 'pill', text: `×${e.count}` }))))
      : h('p', { class: 'tiny muted', text: 'Aucune erreur enregistrée : les erreurs de QCM viendront alimenter ce carnet automatiquement.' }),
    h('a', { class: 'btn sm block', style: { marginTop: '10px' }, href: '#/revisions', html: `${ico('brain')}<span>Lancer une révision ciblée</span>` }));
}

function average() {
  const notes = store.state.notes;
  if (!notes.length) return null;
  let s = 0, c = 0;
  for (const n of notes) { s += (n.value / n.bareme) * 20 * n.coef; c += n.coef; }
  return c ? s / c : null;
}
function wNotes() {
  const avg = average();
  if (avg == null) return emptyState({ icon: 'chart', title: 'Aucune note saisie', text: 'Ajoute tes notes, barèmes et coefficients : les moyennes sont calculées réellement, sans estimation.', action: h('a', { class: 'btn sm', href: '#/notes', text: 'Saisir une note' }) });
  const notes = store.state.notes.slice(0, 4);
  return h('div', {},
    h('div', { style: { display: 'flex', alignItems: 'baseline', gap: '8px' } },
      h('span', { style: { fontSize: '30px', fontWeight: '700', letterSpacing: '-.04em' }, text: avg.toFixed(2).replace('.', ',') }),
      h('span', { class: 'tiny muted', text: '/ 20 · moyenne générale' })),
    h('div', { class: 'list', style: { marginTop: '8px' } }, ...notes.map(n => h('div', { style: { display: 'flex', justifyContent: 'space-between', fontSize: '12px', gap: '8px' } },
      h('span', { style: { overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }, text: n.title || subShort(n.subject) }),
      h('span', { class: 'num', style: { fontWeight: '650' }, text: `${n.value}/${n.bareme}` })))));
}

function wFocus() {
  const today = store.state.focus.sessions.filter(s => new Date(s.at).toDateString() === new Date().toDateString());
  const min = today.reduce((n, s) => n + s.min, 0);
  return h('div', {},
    h('div', { style: { display: 'flex', alignItems: 'center', gap: '12px' } },
      ring(Math.min(100, (min / 60) * 100), 54, fmtMin(min)),
      h('div', {},
        h('div', { style: { fontWeight: '650', fontSize: '14px' }, text: min ? 'Belle séance aujourd’hui' : 'Prêt à te concentrer ?' }),
        h('div', { class: 'tiny muted', text: `Objectif : 60 min · ${today.length} séance(s) aujourd’hui` }))),
    h('a', { class: 'btn sm block pri', style: { marginTop: '12px' }, href: '#/concentration', html: `${ico('play')}<span>Démarrer un Pomodoro</span>` }));
}

function wVoyage() {
  const xp = store.state.xp.points;
  const level = Math.floor(xp / 100) + 1;
  const pct = xp % 100;
  return h('div', {},
    h('div', { style: { position: 'relative', height: '54px', borderRadius: '12px', overflow: 'hidden', background: 'linear-gradient(180deg, color-mix(in srgb, var(--accent) 12%, var(--card-2)), var(--card-2))' } },
      h('svg', { viewBox: '0 0 200 54', preserveAspectRatio: 'none', style: { position: 'absolute', inset: 0, width: '100%', height: '100%' } },
        h('path', { d: 'M0 44 Q50 38 100 42 T200 40', fill: 'none', stroke: 'var(--border-strong)', 'stroke-width': '1.5', 'stroke-dasharray': '5 4' })),
      h('div', { style: { position: 'absolute', left: `calc(${pct}% - 12px)`, bottom: '10px', transition: 'left .6s var(--ease-out)', color: 'var(--accent)' }, html: icon('train') })),
    h('div', { style: { display: 'flex', justifyContent: 'space-between', marginTop: '8px', fontSize: '12px' } },
      h('span', { style: { fontWeight: '650' }, text: `Niveau ${level}` }),
      h('span', { class: 'muted', text: `${100 - pct} XP avant l’étape suivante` })),
    h('a', { class: 'btn sm block', style: { marginTop: '8px' }, href: '#/voyage', text: 'Voir le voyage' }));
}

/* ---------- divers ---------- */
function recentLessons(n) {
  const prog = store.state.progress;
  return Object.entries(prog)
    .filter(([, p]) => p.seenAt)
    .sort((a, b) => b[1].seenAt - a[1].seenAt)
    .slice(0, n)
    .map(([id]) => LESSONS.find(l => l.id === id))
    .filter(Boolean);
}
function lessonCard(l) {
  const pct = store.lessonPercent(l.id);
  return h('a', { class: 'card hover', href: `#/lecon/${l.id}`, dataset: { sub: l.sub }, style: { display: 'block' } },
    h('div', { style: { display: 'flex', alignItems: 'center', gap: '9px', marginBottom: '8px' } },
      h('span', { class: 'sub-ico', style: { background: `color-mix(in srgb, ${subColor(l.sub)} 14%, transparent)`, color: subColor(l.sub) }, html: icon(SUBJECT_MAP[l.sub]?.icon) }),
      h('div', { style: { minWidth: 0 } },
        h('div', { style: { fontSize: '13.5px', fontWeight: '650', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }, text: l.title }),
        h('div', { class: 'tiny muted', text: subShort(l.sub) }))),
    h('div', { class: 'bar' }, h('i', { style: { width: `${pct}%`, background: subColor(l.sub) } })));
}

function upcoming(days) {
  const out = [];
  const now = Date.now();
  for (const e of store.state.events) {
    if (!e.date || e.done) continue;
    const at = new Date(`${e.date}T${e.time || '08:00'}`).getTime();
    const d = (at - now) / 864e5;
    if (d >= -0.2 && d <= days) out.push({ ...e, at });
  }
  return out.sort((a, b) => a.at - b.at);
}

function moveWidget(fromId, beforeId) {
  const widgets = store.state.prefs.widgets;
  const from = widgets.findIndex(w => w.id === fromId);
  const to = widgets.findIndex(w => w.id === beforeId);
  if (from < 0 || to < 0) return;
  const [w] = widgets.splice(from, 1);
  widgets.splice(to, 0, w);
  store.save(); refreshDash();
}
function refreshDash() {
  const main = document.getElementById('main');
  if (!main) return;
  const scroll = main.scrollTop;
  const v = dashboardView();
  clear(main); main.appendChild(v); main.scrollTop = scroll;
}

function widgetMenu(anchor, w) {
  const sizes = [3, 4, 6, 8, 12];
  popover({
    anchor, align: 'end', items: [
      { head: WIDGETS[w.id]?.title },
      { label: 'Plus petit', icon: 'minus', action: () => { const i = sizes.indexOf(w.size || 4); w.size = sizes[Math.max(0, i - 1)]; store.save(); refreshDash(); } },
      { label: 'Plus grand', icon: 'plus', action: () => { const i = sizes.indexOf(w.size || 4); w.size = sizes[Math.min(sizes.length - 1, i + 1)]; store.save(); refreshDash(); } },
      { label: 'Taille pleine largeur', icon: 'columns', action: () => { w.size = 12; store.save(); refreshDash(); } },
      { sep: true },
      { label: 'Masquer ce widget', icon: 'eye-off', action: () => { w.hidden = true; store.save(); refreshDash(); } },
      { label: 'Réinitialiser la grille', icon: 'refresh', action: () => { store.state.prefs.widgets = defaultWidgets(); store.save(); refreshDash(); } },
    ]
  });
}
function defaultWidgets() {
  return [
    { id: 'today', size: 12 }, { id: 'current', size: 4 }, { id: 'next', size: 4 }, { id: 'progress', size: 4 },
    { id: 'timetable', size: 8 }, { id: 'homework', size: 4 }, { id: 'review', size: 4 }, { id: 'notes', size: 4 },
    { id: 'focus', size: 4 }, { id: 'voyage', size: 4 },
  ].map(w => ({ ...w, hidden: false }));
}

function widgetSettings() {
  const prefs = store.state.prefs;
  const body = h('div', {}, h('p', { class: 'tiny muted', style: { marginBottom: '10px' }, text: 'Affiche ou masque les widgets. Réorganise-les par glisser-déposer directement sur l’accueil.' }));
  for (const [id, def] of Object.entries(WIDGETS)) {
    const w = prefs.widgets.find(x => x.id === id) || { id, size: def.size, hidden: false };
    if (!prefs.widgets.find(x => x.id === id)) prefs.widgets.push(w);
    body.appendChild(h('button', {
      class: 'row', style: { marginBottom: '6px' },
      onclick: (e) => {
        w.hidden = !w.hidden;
        const sw = e.currentTarget.querySelector('.switch');
        sw.setAttribute('aria-checked', String(!w.hidden));
        store.save(); refreshDash();
      }
    }, h('span', { class: 'sub-ico', html: icon(def.icon) }), h('span', { class: 'grow', text: def.title }), h('span', { class: 'switch', role: 'switch', 'aria-checked': String(!w.hidden) })));
  }
  import('../core/ui.js').then(({ modal }) => modal({ title: 'Widgets de l’accueil', body, iconName: 'sliders' }));
}
