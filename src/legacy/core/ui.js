/* STUDYX — noyau UI : helpers DOM, modales, feuilles, menus, toasts, formats */
import { icon } from './icons.js';

/* ---------- DOM ---------- */
export function h(tag, attrs, ...kids) {
  const el = document.createElement(tag);
  if (attrs) for (const [k, v] of Object.entries(attrs)) {
    if (v == null || v === false) continue;
    if (k === 'class') el.className = v;
    else if (k === 'html') el.innerHTML = v;
    else if (k === 'text') el.textContent = v;
    else if (k === 'style' && typeof v === 'object') {
      for (const [name,value] of Object.entries(v)) {
        if (name.startsWith('--')) el.style.setProperty(name,String(value));
        else el.style[name] = value;
      }
    }
    else if (k === 'dataset') Object.assign(el.dataset, v);
    else if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2).toLowerCase(), v);
    else if (k === 'value') el.value = v;
    else if (v === true) el.setAttribute(k, '');
    else el.setAttribute(k, v);
  }
  add(el, kids);
  return el;
}
function add(el, kids) {
  for (const k of kids.flat(9)) {
    if (k == null || k === false || k === '') continue;
    el.appendChild(k instanceof Node ? k : document.createTextNode(String(k)));
  }
}
export const $ = (s, r = document) => r.querySelector(s);
export const $$ = (s, r = document) => [...r.querySelectorAll(s)];
export const clear = (el) => { while (el.firstChild) el.removeChild(el.firstChild); return el; };
export const esc = (s = '') => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const ico = (n, cls = '') => icon(n, cls);

/* ---------- Formats ---------- */
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const pad = (n) => String(n).padStart(2, '0');
export const fmtNum = (n, d = 0) => Number(n).toLocaleString('fr-FR', { minimumFractionDigits: d, maximumFractionDigits: d });
export const fmtPct = (n) => `${Math.round(n)} %`;
export const fmtMin = (m) => {
  m = Math.max(0, Math.round(m));
  if (m < 60) return `${m} min`;
  const hh = Math.floor(m / 60), mm = m % 60;
  return mm ? `${hh} h ${pad(mm)}` : `${hh} h`;
};
export const fmtH = (mins) => `${pad(Math.floor(mins / 60))}:${pad(mins % 60)}`;
export const nowMin = () => { const d = new Date(); return d.getHours() * 60 + d.getMinutes(); };
export const dayKey = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const fromKey = (k) => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d); };
export const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
export const DAYS = ['Dimanche', 'Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi'];
export const DAYS_S = ['Dim', 'Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam'];
export const MONTHS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
export const fmtDateLong = (d = new Date()) => `${DAYS[d.getDay()]} ${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`;
export const fmtDateShort = (d) => `${pad(d.getDate())}/${pad(d.getMonth() + 1)}`;
export const fmtDateFr = (d) => `${d.getDate()} ${MONTHS[d.getMonth()].slice(0, 4)}.`;

/* Heure de Polynésie française (Pacific/Tahiti, UTC−10, sans heure d'été).
   Indépendant du fuseau du navigateur : on lit l'heure locale de Tahiti via Intl,
   puis on la reconstruit comme date « locale » pour que getHours() etc. la renvoient. */
export function tahitiNow() {
  try {
    const parts = new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Pacific/Tahiti', year: 'numeric', month: '2-digit', day: '2-digit',
      hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false,
    }).formatToParts(new Date());
    const g = (k) => Number(parts.find((p) => p.type === k)?.value || 0);
    return new Date(g('year'), g('month') - 1, g('day'), g('hour') % 24, g('minute'), g('second'));
  } catch {
    return new Date(Date.now() - 10 * 3600e3);
  }
}
export function fmtClock(d) { return `${pad(d.getHours())}:${pad(d.getMinutes())}`; }

export function timeAgo(ts) {
  if (!ts) return '—';
  const s = Math.round((Date.now() - ts) / 1000);
  if (s < 60) return "à l'instant";
  if (s < 3600) return `il y a ${Math.floor(s / 60)} min`;
  if (s < 86400) return `il y a ${Math.floor(s / 3600)} h`;
  const d = Math.floor(s / 86400);
  if (d === 1) return 'hier';
  if (d < 30) return `il y a ${d} j`;
  return new Date(ts).toLocaleDateString('fr-FR');
}

/* ---------- Toasts ---------- */
let toastWrap;
export function toast(msg, kind = 'ok') {
  if (!toastWrap) { toastWrap = h('div', { class: 'toasts', role: 'status', 'aria-live': 'polite' }); document.body.appendChild(toastWrap); }
  const t = h('div', { class: `toast ${kind}`, html: `${icon(kind === 'err' ? 'x-circle' : kind === 'warn' ? 'alert' : 'check-circle')}<span>${esc(msg)}</span>` });
  toastWrap.appendChild(t);
  setTimeout(() => { t.style.transition = 'opacity .3s, transform .3s'; t.style.opacity = '0'; t.style.transform = 'translateY(8px)'; setTimeout(() => t.remove(), 320); }, 2600);
}

/* ---------- Overlays ---------- */
const stack = [];
function pushOverlay(node, onClose) {
  const scrim = h('div', { class: 'scrim' });
  document.body.appendChild(scrim); document.body.appendChild(node);
  const entry = { node, scrim, onClose };
  stack.push(entry);
  scrim.addEventListener('click', () => closeOverlay(entry));
  return entry;
}
export function closeOverlay(entry) {
  const i = stack.indexOf(entry || stack[stack.length - 1]);
  if (i < 0) return;
  const [e] = stack.splice(i, 1);
  e.node.style.transition = 'opacity .18s, transform .18s';
  e.node.style.opacity = '0'; e.scrim.style.opacity = '0';
  setTimeout(() => { e.node.remove(); e.scrim.remove(); }, 190);
  e.onClose?.();
}
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && stack.length) { e.stopPropagation(); closeOverlay(); }
});

export function modal({ title, body, footer, wide, onClose, iconName }) {
  const bodyEl = h('div', { class: 'modal-b' }, body);
  const m = h('div', { class: `modal${wide ? ' wide' : ''}`, role: 'dialog', 'aria-modal': 'true', 'aria-label': title },
    h('div', { class: 'modal-h' },
      iconName ? h('span', { class: 'sub-ico', html: icon(iconName) }) : null,
      h('h3', { text: title }),
      h('button', { class: 'icon-btn', 'aria-label': 'Fermer', html: icon('x'), onclick: () => closeOverlay(entry) })),
    bodyEl,
    footer ? h('div', { class: 'modal-f' }, footer) : null);
  const entry = pushOverlay(m, onClose);
  return { el: m, body: bodyEl, close: () => closeOverlay(entry), entry };
}

export function sheet({ title, body, onClose }) {
  const bodyEl = h('div', { class: 'modal-b' }, body);
  const s = h('div', { class: 'sheet', role: 'dialog', 'aria-modal': 'true' },
    h('div', { class: 'grab' }),
    title ? h('div', { class: 'modal-h' }, h('h3', { text: title }), h('button', { class: 'icon-btn', html: icon('x'), 'aria-label': 'Fermer', onclick: () => closeOverlay(entry) })) : null,
    bodyEl);
  const entry = pushOverlay(s, onClose);
  return { el: s, body: bodyEl, close: () => closeOverlay(entry) };
}

export function confirmDialog({ title = 'Confirmer', message, ok = 'Confirmer', danger = false }) {
  return new Promise((res) => {
    let settled = false;
    const finish = (v) => { if (settled) return; settled = true; res(v); };
    const m = modal({
      title, body: h('p', { class: 'muted', style: { fontSize: '14px', lineHeight: '1.6' }, text: message }),
      footer: [
        h('button', { class: 'btn ghost', text: 'Annuler', onclick: () => { finish(false); m.close(); } }),
        h('button', { class: `btn ${danger ? 'danger' : 'pri'}`, text: ok, onclick: () => { finish(true); m.close(); } }),
      ],
      onClose: () => finish(false),
    });
  });
}

export function promptDialog({ title = 'Saisie', label = 'Valeur', value = '', placeholder = '', multiline = false, ok = 'Valider' }) {
  return new Promise((res) => {
    let settled = false;
    const finish = (v) => { if (settled) return; settled = true; res(v); };
    const input = multiline
      ? h('textarea', { class: 'input', placeholder, value })
      : h('input', { class: 'input', placeholder, value });
    const m = modal({
      title,
      body: h('div', { class: 'field' }, h('label', { text: label }), input),
      footer: [
        h('button', { class: 'btn ghost', text: 'Annuler', onclick: () => { finish(null); m.close(); } }),
        h('button', { class: 'btn pri', text: ok, onclick: () => { finish(input.value.trim()); m.close(); } }),
      ],
      onClose: () => finish(null),
    });
    setTimeout(() => input.focus(), 60);
    input.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !multiline) { finish(input.value.trim()); m.close(); } });
  });
}

/* Menu contextuel / popover */
export function popover({ x, y, anchor, items, align = 'start' }) {
  const p = h('div', { class: 'pop', role: 'menu' });
  for (const it of items) {
    if (it.sep) { p.appendChild(h('div', { class: 'sep' })); continue; }
    if (it.head) { p.appendChild(h('div', { class: 'pop-h', text: it.head })); continue; }
    p.appendChild(h('button', {
      role: 'menuitem', html: `${icon(it.icon || 'circle-dot')}<span>${esc(it.label)}</span>${it.kbd ? `<kbd style="margin-left:auto;font-size:10px;opacity:.6">${esc(it.kbd)}</kbd>` : ''}`,
      onclick: () => { closeOverlay(entry); it.action?.(); },
      class: it.danger ? 'danger' : '',
    }));
  }
  document.body.appendChild(p);
  const r = anchor ? anchor.getBoundingClientRect() : null;
  const px = x ?? (r ? (align === 'end' ? r.right - p.offsetWidth : r.left) : 0);
  const py = y ?? (r ? r.bottom + 6 : 0);
  p.style.left = `${clamp(px, 8, innerWidth - p.offsetWidth - 8)}px`;
  p.style.top = `${clamp(py, 8, innerHeight - p.offsetHeight - 8)}px`;
  const entry = pushOverlay(p);
  entry.scrim.style.background = 'transparent'; entry.scrim.style.backdropFilter = 'none';
  return entry;
}
export function contextMenu(e, items) {
  e.preventDefault();
  const { clientX: x, clientY: y } = e.touches?.[0] || e;
  popover({ x, y, items });
}

/* ---------- Ripple-ish press feedback ---------- */
document.addEventListener('pointerdown', (e) => {
  const b = e.target.closest('.btn, .chip, .row, .dock-item, .sb-item');
  if (b && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    b.style.transition = 'transform .1s'; b.style.transform = 'scale(.975)';
    const up = () => { b.style.transform = ''; removeEventListener('pointerup', up); removeEventListener('pointercancel', up); };
    addEventListener('pointerup', up); addEventListener('pointercancel', up);
  }
}, { passive: true });

/* ---------- Misc ---------- */
export const uid = (p = 'id') => `${p}_${Math.random().toString(36).slice(2, 9)}${Date.now().toString(36).slice(-3)}`;
export function debounce(fn, ms = 200) { let t; return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); }; }
export function throttle(fn, ms = 16) { let last = 0, timer; return (...a) => { const n = Date.now(); if (n - last >= ms) { last = n; fn(...a); } else { clearTimeout(timer); timer = setTimeout(() => { last = Date.now(); fn(...a); }, ms - (n - last)); } }; }
export const download = (name, content, type = 'application/json') => {
  const blob = content instanceof Blob ? content : new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const a = h('a', { href: url, download: name });
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
};
export const DAY_MS = 86400000;
export const todayKey = () => dayKey(tahitiNow());
export function weekStart(d = new Date()) { const x = new Date(d); const day = (x.getDay() + 6) % 7; x.setDate(x.getDate() - day); x.setHours(0, 0, 0, 0); return x; }
export const sleep = (ms) => new Promise(r => setTimeout(r, ms));
