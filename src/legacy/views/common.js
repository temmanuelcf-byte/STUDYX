/* STUDYX — briques d'interface partagées par les vues */
import { h, ico, esc, fmtPct } from '../core/ui.js';
import { icon } from '../core/icons.js';
import { SUBJECT_MAP, subName, subColor, subShort, LESSON_MAP } from '../data/index.js';
import { store } from '../core/store.js';

export function pageHeader({ title, subtitle, actions = [], iconName }) {
  return h('div', { class: 'page-h' },
    iconName ? h('div', { class: 'sub-ico', style: { width: '42px', height: '42px', borderRadius: '12px', background: 'var(--accent-soft)', color: 'var(--accent)' }, html: icon(iconName) }) : null,
    h('div', { style: { minWidth: 0 } },
      h('h1', { class: 'page-t', text: title }),
      subtitle ? h('p', { class: 'page-s', html: subtitle }) : null),
    h('div', { class: 'grow' }),
    h('div', { class: 'chips' }, ...actions));
}

export function subBadge(sub, { small = false } = {}) {
  const s = SUBJECT_MAP[sub];
  return h('span', {
    class: 'pill', dataset: { sub }, style: { background: `color-mix(in srgb, ${subColor(sub)} 14%, transparent)`, color: subColor(sub), fontSize: small ? '10px' : '11px' }
  }, h('span', { style: { width: '6px', height: '6px', borderRadius: '50%', background: subColor(sub) } }), s?.short || sub);
}

export function lessonRow(lesson, { showProgress = true } = {}) {
  const pct = store.lessonPercent(lesson.id);
  return h('a', { class: 'row', href: `#/lecon/${lesson.id}`, dataset: { sub: lesson.sub } },
    h('span', { class: 'sub-ico', style: { background: `color-mix(in srgb, ${subColor(lesson.sub)} 14%, transparent)`, color: subColor(lesson.sub) }, html: icon(SUBJECT_MAP[lesson.sub]?.icon) }),
    h('div', { class: 'grow' },
      h('div', { class: 't', text: lesson.title }),
      h('div', { class: 's', text: `${subShort(lesson.sub)} · ${lesson.theme} · ${lesson.notions.length} notions` })),
    showProgress ? h('div', { style: { width: '64px', display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '4px' } },
      h('span', { class: 'tiny num', style: { color: 'var(--text-2)' }, text: `${pct} %` }),
      h('div', { class: 'bar', style: { width: '52px' } }, h('i', { style: { width: `${pct}%`, background: subColor(lesson.sub) } }))) : null,
    h('span', { html: ico('chevron-right'), style: { color: 'var(--text-3)' } }));
}

export function emptyState({ icon: ic = 'info', title, text, action }) {
  return h('div', { class: 'empty' },
    h('div', { html: icon(ic) }),
    h('b', { text: title }),
    text ? h('p', { text }) : null,
    action || null);
}

export function ring(pct, size = 54, label) {
  const el = h('div', { class: 'ring', style: { '--p': String(pct), '--sz': `${size}px`, '--th': `${size > 60 ? 6 : 5}px` } }, h('span', { text: label || `${Math.round(pct)}%` }));
  return el;
}

export function statTile({ label, value, sub, icon: ic, color = 'var(--accent)', trend }) {
  return h('div', { class: 'card hover' },
    h('div', { class: 'card-h' },
      h('span', { class: 'ico', style: { background: `color-mix(in srgb, ${color} 14%, transparent)`, color }, html: icon(ic) }),
      h('span', { class: 't', text: label }),
      trend ? h('span', { class: 'r tiny', style: { color: trend > 0 ? 'var(--ok)' : 'var(--err)' }, text: `${trend > 0 ? '+' : ''}${trend}` }) : null),
    h('div', { style: { fontSize: '24px', fontWeight: '700', letterSpacing: '-.03em' }, text: value }),
    sub ? h('div', { class: 'tiny muted', style: { marginTop: '2px' }, text: sub }) : null);
}

export function sectionTitle(title, action) {
  return h('div', { class: 'sec-h' }, h('h2', { text: title }), action || null);
}

export function btn(label, { icon: ic, cls = '', onclick, href, title } = {}) {
  const content = [ic ? h('span', { html: icon(ic) }) : null, h('span', { text: label })];
  return href
    ? h('a', { class: `btn ${cls}`, href, title }, ...content)
    : h('button', { class: `btn ${cls}`, onclick, title }, ...content);
}

export function progressDashboard() {
  const st = store.state;
  const lessons = Object.keys(st.progress).length;
  const read = Object.values(st.progress).filter(p => p.read).length;
  const quizCount = Object.values(st.progress).reduce((n, p) => n + (p.quizCount || 0), 0);
  const cardsSeen = Object.values(st.progress).reduce((n, p) => n + (p.cardsSeen || 0), 0);
  const minutes = Object.values(st.progress).reduce((n, p) => n + (p.minutes || 0), 0) + (st.focus.totalMin || 0);
  return { lessons, read, quizCount, cardsSeen, minutes, xp: st.xp.points, streak: st.xp.streak || 0 };
}

export function dueCount() {
  const now = Date.now();
  return Object.values(store.state.srs).filter(s => s.due <= now).length;
}

export function todayEvents() {
  const k = new Date();
  const key = `${k.getFullYear()}-${String(k.getMonth() + 1).padStart(2, '0')}-${String(k.getDate()).padStart(2, '0')}`;
  return store.state.events.filter(e => e.date === key);
}
