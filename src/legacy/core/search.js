/* STUDYX — index de recherche global (Spotlight) */
import { LESSONS, getMaps, LESSON_MAP, subShort } from '../data/index.js';

const norm = (s) => String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[’']/g, ' ');

let INDEX = null;

export function buildIndex() {
  if (INDEX) return INDEX;
  const idx = [];
  const push = (o) => idx.push(o);

  for (const l of LESSONS) {
    push({ kind: 'leçon', title: l.title, sub: l.sub, text: `${l.title} ${l.theme}`, route: `#/lecon/${l.id}`, group: 'Leçons' });
    for (const n of l.notions) {
      push({ kind: 'notion', title: n.t, sub: l.sub, text: n.d, route: `#/lecon/${l.id}?tab=cours&notion=${encodeURIComponent(n.t)}`, group: 'Notions' });
    }
    for (const m of l.methods) push({ kind: 'méthode', title: l.title, sub: l.sub, text: m, route: `#/lecon/${l.id}?tab=fiche`, group: 'Méthodes' });
    for (const e of l.errors) push({ kind: 'erreur', title: l.title, sub: l.sub, text: `${e.e} ${e.fix}`, route: `#/lecon/${l.id}?tab=fiche`, group: 'Erreurs' });
    for (const f of l.formulas) push({ kind: 'formule', title: 'Formule', sub: l.sub, text: f, route: `#/lecon/${l.id}?tab=fiche`, group: 'Formules', raw: f });
  }

  for (const m of getMaps()) {
    push({ kind: 'carte mentale', title: m.title, sub: m.sub, text: `${m.title} ${m.center} ${m.branches.map(b => b.name).join(' ')}`, route: `#/carte/${m.id}`, group: 'Cartes mentales' });
    for (const b of m.branches) {
      push({ kind: 'branche', title: b.name, sub: m.sub, text: `${m.title} — ${b.def} ${b.children.map(c => c.raw).join(' ')}`, route: `#/carte/${m.id}?b=${b.id}`, group: 'Branches', mapId: m.id, branchId: b.id });
      for (const c of b.children) {
        push({ kind: 'notion', title: c.t || c.d.slice(0, 40), sub: m.sub, text: c.d, route: `#/carte/${m.id}?b=${b.id}`, group: 'Branches', mapId: m.id, branchId: b.id });
      }
    }
  }

  const tools = [
    ['Calculatrice', '#/outils/calc', 'calculatrice scientifique graphique fractions'],
    ['Dictionnaire', '#/outils/dico', 'définition synonymes antonymes lexique français'],
    ['Conjugueur', '#/outils/conj', 'verbe conjugaison temps mode'],
    ['Lexiques anglais / chinois', '#/outils/lexiques', 'vocabulaire traduction pinyin'],
    ['Tableau périodique', '#/outils/periodique', 'éléments chimie atome symbole'],
    ['Laboratoires', '#/outils/labs', 'simulation fonction vecteurs dilution marché'],
    ['Cahiers numériques', '#/cahiers', 'dessin notes pdf annotation'],
    ['Arcade pédagogique', '#/arcade', 'jeux math run tower'],
    ['STUDYX SPORT', '#/sport', 'course records allure'],
    ['Atlas des connaissances', '#/atlas', 'galaxie liens notions'],
    ['Voyage de révision', '#/voyage', 'train progression xp'],
    ['Emploi du temps', '#/emploi-du-temps', 'cours horaire planning ICS'],
    ['Carnet d’erreurs', '#/erreurs', 'erreurs corrections révisions'],
    ['Statistiques', '#/statistiques', 'progression temps travail'],
    ['Paramètres', '#/parametres', 'thème apparence sauvegarde'],
  ];
  for (const [t, r, k] of tools) push({ kind: 'outil', title: t, text: k, route: r, group: 'Applications' });

  INDEX = idx.map(e => ({ ...e, n: norm(`${e.title} ${e.text}`) }));
  return INDEX;
}

/** score approximatif : sous-chaîne, mots, sous-séquence */
function score(entry, q) {
  const t = entry.n;
  if (t.includes(q)) {
    const at = t.indexOf(q);
    return 100 - Math.min(40, at / 3) + (norm(entry.title).startsWith(q) ? 25 : 0);
  }
  const words = q.split(/\s+/).filter(Boolean);
  if (words.length > 1 && words.every(w => t.includes(w))) return 55 - words.length;
  /* tolérance aux fautes : distance de Levenshtein approchée sur les mots */
  const titleWords = norm(entry.title).split(/[^a-z0-9]+/).filter(Boolean);
  for (const w of words) {
    for (const tw of titleWords) {
      if (Math.abs(tw.length - w.length) <= 2 && lev(tw, w) <= 1) return 45;
    }
  }
  /* sous-séquence */
  let i = 0;
  for (const ch of t) { if (ch === q[i]) i++; if (i === q.length) break; }
  if (i === q.length) return 18;
  return 0;
}
function lev(a, b) {
  if (a === b) return 0;
  const m = a.length, n = b.length;
  if (!m || !n) return m || n;
  const d = Array.from({ length: m + 1 }, (_, i) => [i, ...Array(n).fill(0)]);
  for (let j = 0; j <= n; j++) d[0][j] = j;
  for (let i = 1; i <= m; i++) for (let j = 1; j <= n; j++)
    d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
  return d[m][n];
}

export function search(query, { limit = 30, kinds = null } = {}) {
  const q = norm(query).trim();
  if (!q) return [];
  const idx = buildIndex();
  const out = [];
  for (const e of idx) {
    if (kinds && !kinds.includes(e.kind)) continue;
    const s = score(e, q);
    if (s > 0) out.push({ ...e, score: s });
  }
  out.sort((a, b) => b.score - a.score);
  return out.slice(0, limit);
}

export function highlight(text, query) {
  const q = query.trim();
  if (!q) return escapeHtml(text);
  const nt = norm(text);
  const nq = norm(q);
  const at = nt.indexOf(nq);
  if (at < 0) return escapeHtml(text);
  /* la normalisation peut changer la longueur : on cherche la fenêtre correspondante */
  const ratio = text.length / Math.max(1, nt.length);
  const start = Math.max(0, Math.floor(at * ratio) - 1);
  const len = Math.max(2, Math.ceil(nq.length * ratio) + 1);
  return escapeHtml(text.slice(0, start)) + '<mark>' + escapeHtml(text.slice(start, start + len)) + '</mark>' + escapeHtml(text.slice(start + len));
}
function escapeHtml(s) { return String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }
