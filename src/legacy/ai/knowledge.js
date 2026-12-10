/* STUDYX Intelligence — base de connaissances locale : indexation et recherche hybride.
   Aucune requête réseau. Tout est construit à la demande depuis les contenus réels
   (leçons, cartes mentales, flashcards, documents importés, notes, erreurs, agenda). */
import { LESSONS, LESSON_MAP, getMaps, getFlashcards, subName } from '../data/index.js';
import { store } from '../core/store.js';

const STOP = new Set(('le la les un une des de du au aux et ou mais donc or ni car que qui quoi dont ou a en y il elle ils elles je tu nous vous on est sont ete etre avoir ai as avons avez ont ce cet cette ces se sa son ses leur leurs mon ma mes ton ta tes notre nos votre vos pour par sur sous avec sans dans chez vers entre plus moins tres peu tout tous toute toutes aussi comme si alors puis quand comment pourquoi quel quelle quels quelles moi toi lui eux elles se meme aussi encore bien tres ici la bas cela ceci celui celle ceux celles dont ainsi alors apres avant pendant depuis the of and to in is it for on with as at be this from that these those').split(' '));

export const norm = (s) => String(s ?? '')
  .toLowerCase()
  .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
  .replace(/[\u2019']/g, ' ')
  .replace(/[^a-z0-9\u4e00-\u9fff]+/g, ' ')
  .trim();

/** Racinisation très légère (français) : réviser/révision, fonction/fonctions se rapprochent. */
function stem(w) {
  if (/[0-9]/.test(w)) return w;
  let s = w;
  for (const suf of ['issements', 'issement', 'ations', 'ation', 'ements', 'ement', 'iques', 'ique', 'euses', 'euse', 'ances', 'ance', 'ences', 'ence', 'erons', 'erez', 'ent', 'ons', 'ez', 'es', 'er', 'ir', 're', 's', 'e']) {
    if (s.length > suf.length + 3 && s.endsWith(suf)) { s = s.slice(0, -suf.length); break; }
  }
  return s;
}

export function tokenize(s) {
  const out = [];
  for (const w of norm(s).split(/\s+/)) {
    if (!w || STOP.has(w) || w.length < 2) continue;
    out.push(stem(w));
  }
  return out;
}

/* ------------------------------------------------------------------ */
/*  Construction de l'index                                            */
/* ------------------------------------------------------------------ */
let ITEMS = null;
let POSTINGS = null;
let AVGDL = 1;

function addItem(arr, o) {
  const text = `${o.title || ''} ${o.text || ''}`;
  const tokens = tokenize(text);
  if (!tokens.length) return;
  arr.push({ ...o, tokens, len: tokens.length, nset: new Set(tokens) });
}

function contentItems() {
  const arr = [];
  for (const l of LESSONS) {
    const base = { sub: l.sub, lessonId: l.id, url: `#/lecon/${l.id}` };
    addItem(arr, { ...base, id: `l:${l.id}:intro`, kind: 'cours', title: l.title, text: `${l.theme}. ${l.intro}`, url: `#/lecon/${l.id}?tab=cours` });
    l.notions.forEach((n, i) => addItem(arr, { ...base, id: `l:${l.id}:n${i}`, kind: 'notion', title: n.t, text: n.d, url: `#/lecon/${l.id}?tab=cours` }));
    l.formulas.forEach((f, i) => addItem(arr, { ...base, id: `l:${l.id}:f${i}`, kind: 'formule', title: 'Formule', text: f, raw: f, url: `#/lecon/${l.id}?tab=fiche` }));
    l.methods.forEach((m, i) => addItem(arr, { ...base, id: `l:${l.id}:m${i}`, kind: 'methode', title: 'Méthode', text: m, url: `#/lecon/${l.id}?tab=fiche` }));
    l.examples.forEach((x, i) => addItem(arr, { ...base, id: `l:${l.id}:x${i}`, kind: 'exemple', title: 'Exemple corrigé', text: x, url: `#/lecon/${l.id}?tab=cours` }));
    l.errors.forEach((e, i) => addItem(arr, { ...base, id: `l:${l.id}:e${i}`, kind: 'erreur', title: `Erreur fréquente : ${e.e}`, text: e.fix, url: `#/lecon/${l.id}?tab=fiche` }));
    if (l.keywords?.length) addItem(arr, { ...base, id: `l:${l.id}:k`, kind: 'mots-cles', title: 'Mots-clés', text: l.keywords.join(', ') });
  }
  for (const m of getMaps()) {
    addItem(arr, { id: `m:${m.id}`, kind: 'carte', title: m.title, text: `${m.center} ${m.branches.map(b => b.name).join(' ')}`, sub: m.sub, mapId: m.id, url: `#/carte/${m.id}` });
    for (const b of m.branches) {
      addItem(arr, {
        id: `m:${m.id}:${b.id}`, kind: 'branche', title: `${m.title} — ${b.name}`,
        text: `${b.def || ''} ${b.children.map(c => `${c.t || ''} ${c.d}`).join(' ')}`,
        sub: m.sub, mapId: m.id, branchId: b.id, url: `#/carte/${m.id}?b=${b.id}`,
      });
    }
  }
  for (const c of getFlashcards()) {
    addItem(arr, { id: `fc:${c.id}`, kind: 'flashcard', title: c.front, text: c.back, sub: c.sub, lessonId: c.lessonId, cardId: c.id, url: `#/flashcards/${c.lessonId || c.sub}` });
  }
  return arr;
}

function userItems() {
  const arr = [];
  for (const n of store.state.notes) {
    addItem(arr, { id: `note:${n.id}`, kind: 'note', title: n.title || subName(n.subject), text: `${n.value}/${n.bareme} coefficient ${n.coef} ${n.date || ''}`, sub: n.subject, personal: true, url: '#/notes' });
  }
  for (const e of store.state.errors) {
    addItem(arr, { id: `err:${e.id}`, kind: 'erreur-perso', title: `Erreur : ${e.notion || ''}`, text: `${e.text || ''} réponse donnée ${e.given} attendu ${e.right}`, sub: e.subject, lessonId: e.lessonId, mapId: e.mapId, personal: true, url: e.lessonId ? `#/lecon/${e.lessonId}` : '#/erreurs' });
  }
  for (const ev of store.state.events) {
    addItem(arr, { id: `ev:${ev.id}`, kind: 'evenement', title: ev.title, text: `${ev.type} ${ev.date} ${ev.notes || ''} ${ev.subject ? subName(ev.subject) : ''}`, sub: ev.subject, personal: true, url: ev.type === 'controle' ? '#/controles' : '#/devoirs' });
  }
  const ai = store.state.ai || {};
  for (const d of (ai.documents || [])) {
    for (const ch of (d.chunks || [])) {
      addItem(arr, { id: `doc:${d.id}:${ch.i}`, kind: 'document', title: d.name, text: ch.text, docId: d.id, page: ch.page, sub: d.subject || null, personal: true, url: '#/ia/documents' });
    }
  }
  for (const notebook of (ai.notebooks || [])) {
    for (const note of (notebook.notes || [])) {
      addItem(arr, { id: `nbn:${notebook.id}:${note.id}`, kind: 'note-notebook', title: `${notebook.title} — ${note.title || 'note'}`, text: note.text, sub: notebook.subject, notebookId: notebook.id, personal: true, url: '#/ia/notebooks' });
    }
  }
  return arr;
}

/* Table des postings : terme → [{i, tf}] */
function buildPostings(items) {
  const post = new Map();
  items.forEach((it, idx) => {
    const counts = new Map();
    for (const t of it.tokens) counts.set(t, (counts.get(t) || 0) + 1);
    for (const [t, tf] of counts) {
      if (!post.has(t)) post.set(t, []);
      post.get(t).push({ i: idx, tf });
    }
  });
  return post;
}

export function buildIndex({ force = false } = {}) {
  if (ITEMS && !force) return { size: ITEMS.length };
  ITEMS = [...contentItems(), ...userItems()];
  POSTINGS = buildPostings(ITEMS);
  AVGDL = ITEMS.reduce((n, it) => n + it.len, 0) / Math.max(1, ITEMS.length);
  return { size: ITEMS.length, terms: POSTINGS.size };
}
export function invalidateIndex() { ITEMS = null; POSTINGS = null; }
export function indexSize() { return ITEMS ? ITEMS.length : 0; }

/* ------------------------------------------------------------------ */
/*  Recherche : BM25 + correspondance floue + filtres                  */
/* ------------------------------------------------------------------ */
const K1 = 1.4, B = 0.72;

/** Similarité de trigrammes, utilisée quand aucun terme ne correspond exactement. */
function trigramScore(a, b) {
  const A = a.replace(/\s+/g, ' '), Bs = b.replace(/\s+/g, ' ');
  if (A.length < 3 || Bs.length < 3) return 0;
  const grams = (s) => { const out = new Set(); for (let i = 0; i < s.length - 2; i++) out.add(s.slice(i, i + 3)); return out; };
  const ga = grams(A), gb = grams(Bs);
  let inter = 0;
  for (const g of ga) if (gb.has(g)) inter++;
  return inter / Math.max(1, Math.min(ga.size, gb.size));
}

export function search(query, { limit = 8, sub = null, kinds = null, docIds = null, notebookId = null, personalOnly = false, contentOnly = false } = {}) {
  buildIndex();
  const qTokens = tokenize(query);
  if (!qTokens.length) return [];
  const N = ITEMS.length;
  const scores = new Map();

  for (const term of qTokens) {
    const list = POSTINGS.get(term);
    if (list) {
      const df = list.length;
      const idf = Math.log(1 + (N - df + 0.5) / (df + 0.5));
      for (const { i, tf } of list) {
        const it = ITEMS[i];
        const dl = it.len;
        const s = idf * ((tf * (K1 + 1)) / (tf + K1 * (1 - B + B * dl / AVGDL)));
        scores.set(i, (scores.get(i) || 0) + s);
      }
    } else {
      /* aucun document ne contient ce terme : on tente les variantes proches */
      let scanned = 0;
      for (const [t, lst] of POSTINGS) {
        if (scanned++ > 6000) break;
        if (Math.abs(t.length - term.length) > 3) continue;
        if (t.startsWith(term.slice(0, Math.max(3, term.length - 2))) || term.startsWith(t.slice(0, Math.max(3, t.length - 2)))) {
          for (const { i, tf } of lst) scores.set(i, (scores.get(i) || 0) + 0.5 * tf);
        }
      }
    }
  }

  let ranked = [...scores.entries()].map(([i, s]) => {
    const it = ITEMS[i];
    let bonus = 0;
    const titleNorm = norm(it.title);
    if (titleNorm && norm(query).includes(titleNorm)) bonus += 2.5;
    if (sub && it.sub === sub) bonus += 1.6;
    if (it.kind === 'notion' || it.kind === 'branche') bonus += 0.25;
    if (it.personal) bonus += 0.15;
    if (docIds && it.docId && docIds.includes(it.docId)) bonus += 1.2;
    if (notebookId && it.notebookId === notebookId) bonus += 1.2;
    return { item: it, score: s + bonus };
  });

  /* repli flou sur les titres si la recherche lexicale ne donne presque rien */
  if (ranked.length < 3) {
    const qn = norm(query);
    for (const it of ITEMS) {
      if (scores.has(ITEMS.indexOf(it))) continue;
      const t = trigramScore(qn, norm(`${it.title} ${it.text}`.slice(0, 400)));
      if (t > 0.24) ranked.push({ item: it, score: t * 4 });
    }
  }

  ranked.sort((a, b) => b.score - a.score);
  const filtered = ranked.filter(({ item }) => {
    if (sub && item.sub && item.sub !== sub) return false;
    if (kinds && !kinds.includes(item.kind)) return false;
    if (docIds && item.docId && !docIds.includes(item.docId)) return false;
    if (notebookId && item.notebookId && item.notebookId !== notebookId) return false;
    if (personalOnly && !item.personal) return false;
    if (contentOnly && item.personal) return false;
    return true;
  });
  /* déduplication par contenu proche (même titre + même texte) */
  const seen = new Set();
  const out = [];
  for (const r of filtered) {
    const key = `${norm(r.item.title).slice(0, 60)}|${norm(r.item.text).slice(0, 80)}`;
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(r);
    if (out.length >= limit) break;
  }
  return out;
}

/** Récupère les meilleurs passages et les regroupe par source pour la citation. */
export function retrieve(query, opts = {}) {
  const hits = search(query, opts);
  const bySource = new Map();
  for (const h of hits) {
    const it = h.item;
    const key = it.docId ? `doc:${it.docId}` : it.lessonId ? `l:${it.lessonId}` : it.mapId ? `m:${it.mapId}` : it.id;
    if (!bySource.has(key)) bySource.set(key, { key, title: it.title, url: it.url, sub: it.sub, kind: it.kind, hits: [] });
    bySource.get(key).hits.push(h);
  }
  return { hits, sources: [...bySource.values()] };
}

/* ------------------------------------------------------------------ */
/*  Découpage en passages (documents importés)                          */
/* ------------------------------------------------------------------ */
export function chunkText(pages, { size = 900, overlap = 120 } = {}) {
  const chunks = [];
  let i = 0;
  for (const page of pages) {
    const text = String(page.text || '').replace(/\s+\n/g, '\n').replace(/[ \t]{2,}/g, ' ').trim();
    if (!text) continue;
    const paragraphs = text.split(/\n{2,}/);
    let buf = '';
    const flush = () => {
      const t = buf.trim();
      if (t.length > 60) chunks.push({ i: i++, text: t, page: page.page ?? null, heading: page.heading || null });
      buf = '';
    };
    for (const p of paragraphs) {
      if ((buf + '\n\n' + p).length > size) {
        if (buf) {
          flush();
          const tail = chunks[chunks.length - 1]?.text.slice(-overlap) || '';
          buf = tail ? `${tail}\n\n` : '';
        }
      }
      buf += p + '\n\n';
      while (buf.length > size * 2) {
        const cut = buf.slice(0, size);
        chunks.push({ i: i++, text: cut.trim(), page: page.page ?? null, heading: page.heading || null });
        buf = buf.slice(size - overlap);
      }
    }
    flush();
  }
  return chunks;
}

/** Contexte texte compact pour un prompt de modèle local. */
export function buildContext(sources, { maxChars = 6000 } = {}) {
  let out = '';
  let n = 1;
  for (const s of sources) {
    for (const h of s.hits) {
      const block = `[${n}] ${h.item.title}${h.item.page ? ` (p. ${h.item.page})` : ''}\n${h.item.text}\n\n`;
      if (out.length + block.length > maxChars) return { text: out.trim(), used: n - 1 };
      out += block;
      n++;
    }
  }
  return { text: out.trim(), used: n - 1 };
}
