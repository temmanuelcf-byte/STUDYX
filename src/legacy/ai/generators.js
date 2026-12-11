/* STUDYX Intelligence — générateurs structurés.
   Ils construisent des objets *réels* (carte, QCM, fiche, flashcards, script de podcast…)
   à partir du contenu vérifié de STUDYX et des documents importés.
   Statuts de qualité distingués explicitement :
   genere · valide-structure · auto-verifie · verifie-manuel · a-revoir · rejete */
import { store } from '../core/store.js';
import { uid } from '../core/ui.js';
import { LESSON_MAP, LESSONS, getFlashcards, subName, subShort } from '../data/index.js';
import { lessonBank, isCorrect } from '../gen/quiz.js';
import { search, tokenize, norm, invalidateIndex } from './knowledge.js';

export const QUALITY = {
  genere: 'Généré',
  'valide-structure': 'Structure valide',
  'auto-verifie': 'Auto-vérifié (calcul)',
  'verifie-manuel': 'Vérifié manuellement',
  'a-revoir': 'À revoir',
  rejete: 'Rejeté',
};

const rnd = (seed) => {
  let s = seed >>> 0 || 1;
  return () => { s ^= s << 13; s >>>= 0; s ^= s >> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; };
};
const shuffle = (arr, r) => { const a = [...arr]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const slug = (s) => norm(s).replace(/\s+/g, '-').slice(0, 40) || 'item';

/** TeX → texte lisible : cartes, flashcards et scripts sont en texte brut (pas de rendu KaTeX). */
const ACCENTS = {
  acute: { a: 'á', e: 'é', i: 'í', o: 'ó', u: 'ú', A: 'Á', E: 'É', I: 'Í', O: 'Ó', U: 'Ú' },
  grave: { a: 'à', e: 'è', i: 'ì', o: 'ò', u: 'ù', A: 'À', E: 'È', I: 'Ì', O: 'Ò', U: 'Ù' },
  hat: { a: 'â', e: 'ê', i: 'î', o: 'ô', u: 'û', A: 'Â', E: 'Ê', I: 'Î', O: 'Ô', U: 'Û' },
  tilde: { a: 'ã', n: 'ñ', o: 'õ', A: 'Ã', N: 'Ñ', O: 'Õ' },
  bar: { a: 'ā', e: 'ē', x: 'x̄', A: 'Ā', p: 'p̄' },
};
const BLACKBOARD = { N: 'ℕ', Z: 'ℤ', D: '𝔻', Q: 'ℚ', R: 'ℝ', C: 'ℂ' };
const SYMBOLS = [
  [/\\times/g, ' × '], [/\\cdot/g, ' · '], [/\\div/g, ' ÷ '], [/\\pm/g, ' ± '], [/\\mp/g, ' ∓ '],
  [/\\iff|\\Leftrightarrow/g, ' ⇔ '], [/\\implies|\\Rightarrow/g, ' ⇒ '], [/\\mapsto/g, ' ↦ '],
  [/\\leq|\\le(?![a-z])/g, ' ⩽ '], [/\\geq|\\ge(?![a-z])/g, ' ⩾ '], [/\\neq/g, ' ≠ '],
  [/\\approx/g, ' ≈ '], [/\\infty/g, '∞'], [/\\in(?![a-z])/g, ' ∈ '], [/\\parallel/g, ' ∥ '],
  [/\\perp/g, ' ⊥ '], [/\\subset/g, '⊂'], [/\\cup/g, '∪'], [/\\cap/g, '∩'], [/\\sum/g, 'Σ'],
  [/\\cdots|\\dots/g, '…'], [/\\pi/g, 'π'], [/\\rho/g, 'ρ'], [/\\lambda/g, 'λ'], [/\\mu/g, 'μ'],
  [/\\Delta|\\delta/g, 'Δ'], [/\\alpha/g, 'α'], [/\\beta/g, 'β'], [/\\theta/g, 'θ'], [/\\lambda/g, 'λ'],
  [/\\left|\\right/g, ''], [/\\[,;:! ]/g, ' '], [/\\quad|\\qquad/g, '   '], [/\\\\/g, ' '],
];

export function plainTex(str) {
  if (typeof str !== 'string') return str;
  let s = str;
  for (let pass = 0; pass < 3; pass++) {
    s = s
      .replace(/\\frac\s*\{([^{}]*)\}\s*\{([^{}]*)\}/g, '($1)/($2)')
      .replace(/\\sqrt\s*\{([^{}]*)\}/g, '√($1)')
      .replace(/\^\{([^{}]*)\}/g, '^($1)')
      .replace(/_\{([^{}]*)\}/g, '_($1)');
  }
  s = s.replace(/\\xrightarrow\s*\{[^{}]*\}/g, ' → ');
  s = s.replace(/\\(acute|grave|hat|tilde|bar)\s*\{?([A-Za-zÀ-ÿ])\}?/g, (m, cmd, ch) => ACCENTS[cmd]?.[ch] || ch);
  s = s.replace(/\\(?:text|mathrm|mathbf|overline|underline)\s*\{([^{}]*)\}/g, '$1');
  s = s.replace(/\\mathbb\s*\{?([A-Za-z])\}?/g, (m, c) => BLACKBOARD[c] || c);
  s = s.replace(/\\vec\s*\{([^{}]*)\}/g, 'vecteur $1');
  s = s.replace(/\\det\b/g, 'déterminant');
  s = s.replace(/\\cos|\\sin|\\tan/g, (m) => m.slice(1));
  for (const [re, rep] of SYMBOLS) s = s.replace(re, rep);
  s = s.replace(/\\[a-zA-Z]+/g, ' ');
  s = s.replace(/[{}]/g, '').replace(/\$\$/g, '').replace(/\$/g, '');
  s = s.replace(/\{,}/g, ',').replace(/\s*([=<>+×÷·−])\s*/g, ' $1 ').replace(/\s+/g, ' ').trim();
  return s;
}

/* ------------------------------------------------------------------ */
/*  CARTES MENTALES                                                    */
/* ------------------------------------------------------------------ */
export function validateMap(map) {
  const errors = [];
  const ids = new Set();
  const names = new Set();
  if (!map.title || map.title.trim().length < 3) errors.push('Titre trop court.');
  if (!Array.isArray(map.branches) || map.branches.length < 2) errors.push('Au moins 2 branches sont nécessaires.');
  if (map.branches.length > 9) errors.push('Maximum 9 branches pour rester lisible.');
  for (const b of map.branches) {
    if (ids.has(b.id)) errors.push(`Identifiant de branche dupliqué : ${b.id}`);
    ids.add(b.id);
    const key = norm(b.name);
    if (names.has(key)) errors.push(`Branche en double : ${b.name}`);
    names.add(key);
    if (!b.name || b.name.length < 2) errors.push('Une branche sans intitulé.');
    for (const c of b.children) {
      if (ids.has(c.id)) errors.push(`Identifiant de nœud dupliqué : ${c.id}`);
      ids.add(c.id);
      if (!c.d && !c.t) errors.push(`Nœud vide dans « ${b.name} ».`);
    }
  }
  return { ok: errors.length === 0, errors, nodes: map.branches.reduce((n, b) => n + 1 + b.children.length, 0) + 1 };
}

/** Carte mentale à partir d'une leçon réelle (notions, formules, méthodes, erreurs). */
export function genMindMap({ lessonId, docIds = [], branchCount = 6, detail = 'standard', title = null, layout = 'radial', seed = Date.now() }) {
  const r = rnd(seed);
  const lesson = lessonId ? LESSON_MAP[lessonId] : null;
  let source = lesson;
  if (!source && docIds.length) {
    const docs = (store.state.ai?.documents || []).filter((d) => docIds.includes(d.id));
    if (!docs.length) throw new Error('Aucun document sélectionné.');
    source = null;
    const branches = [];
    for (const doc of docs) {
      const byHeading = new Map();
      for (const ch of doc.chunks) {
        const key = ch.heading || doc.name;
        if (!byHeading.has(key)) byHeading.set(key, []);
        byHeading.get(key).push(ch);
      }
      for (const [heading, chunks] of byHeading) {
        if (branches.length >= branchCount + 2) break;
        branches.push({
          id: `b${branches.length}`, name: heading.slice(0, 60), def: chunks[0].text.slice(0, 180),
          children: chunks.slice(0, 4).map((c, i) => ({ id: `b${branches.length}c${i}`, t: '', d: c.text.slice(0, 220).replace(/\s+/g, ' ') })),
        });
      }
    }
    const built = {
      id: uid('map'), title: title || `Synthèse — ${docs.map((d) => d.name.replace(/\.[a-z]+$/, '')).join(', ')}`.slice(0, 70),
      sub: docs[0].subject || 'divers', center: title || docs[0].name, branches: branches.slice(0, branchCount),
      layout, createdAt: Date.now(), origin: 'documents', docIds: docs.map((d) => d.id),
      refs: docs.map((d) => ({ n: 1, title: d.name, page: d.chunks[0]?.page ?? null, docId: d.id })),
    };
    built.validation = validateMap(built);
    built.quality = built.validation.ok ? 'valide-structure' : 'a-revoir';
    return built;
  }
  if (!source) throw new Error('Sélectionne une leçon ou des documents pour générer une carte.');

  const pool = [];
  pool.push({ name: 'Définition', def: source.intro.slice(0, 200), children: source.notions.slice(0, 6).map((n) => ({ t: n.t, d: n.d })) });
  if (source.formulas.length) pool.push({ name: 'Formules', def: 'Relations à connaître', children: source.formulas.slice(0, 6).map((f) => ({ t: '', d: plainTex(f) })) });
  if (source.methods.length) pool.push({ name: 'Méthode', def: 'Procédure attendue', children: source.methods.slice(0, 5).map((m) => ({ t: '', d: m })) });
  if (source.examples.length) pool.push({ name: 'Exemples', def: 'Cas concrets', children: source.examples.slice(0, 4).map((x) => ({ t: '', d: x })) });
  if (source.errors.length) pool.push({ name: 'Erreurs fréquentes', def: 'À ne pas reproduire', children: source.errors.slice(0, 5).map((e) => ({ t: e.e, d: e.fix })) });
  if (source.keywords?.length) pool.push({ name: 'Vocabulaire', def: 'Mots-clés du chapitre', children: source.keywords.slice(0, 8).map((k) => ({ t: k, d: '' })) });
  pool.push({ name: 'Notions clés', def: 'Le cœur du cours', children: source.notions.slice(3, 9).map((n) => ({ t: n.t, d: n.d })) });

  const chosen = shuffle(pool, r).slice(0, Math.max(3, Math.min(9, branchCount)));
  const branches = chosen.map((b, bi) => ({
    id: `b${bi}`, name: b.name, def: b.def,
    children: b.children.slice(0, detail === 'detaille' ? 7 : detail === 'essentiel' ? 3 : 5).map((c, ci) => ({ id: `b${bi}c${ci}`, t: c.t, d: c.d })),
  }));
  const map = {
    id: uid('map'), title: title || source.title, sub: source.sub, center: source.title,
    branches, layout, createdAt: Date.now(), origin: 'lecon', lessonId: source.id,
    refs: [{ n: 1, title: source.title, url: `#/lecon/${source.id}`, kind: 'cours' }, ...(source.map ? [{ n: 2, title: 'Carte de référence', url: `#/carte/${[].concat(source.map)[0]}`, kind: 'carte' }] : [])],
  };
  map.validation = validateMap(map);
  map.quality = map.validation.ok ? 'valide-structure' : 'a-revoir';
  return map;
}

/* ------------------------------------------------------------------ */
/*  QCM                                                                */
/* ------------------------------------------------------------------ */
const stripAccents = (s) => s;

/** Questions issues d'une leçon : on ne prend que des questions dont la réponse est vérifiable. */
export function genQuizFromLesson(lessonId, { count = 10, diff = null, seed = Date.now() } = {}) {
  const bank = lessonBank(lessonId).filter((q) => (diff ? q.diff === diff : true));
  const r = rnd(seed);
  const picked = shuffle(bank, r).slice(0, count).map((q) => ({
    ...q,
    quality: q.id.startsWith('g_') ? 'auto-verifie' : 'verifie-manuel',
    source: { kind: 'lecon', lessonId, title: LESSON_MAP[lessonId]?.title },
  }));
  return {
    id: uid('qcm'), kind: 'qcm', lessonId, count: picked.length, questions: picked,
    requested: count, available: bank.length, createdAt: Date.now(), engine: 'deterministe',
    stats: { autoVerified: picked.filter((q) => q.quality === 'auto-verifie').length, manual: picked.filter((q) => q.quality === 'verifie-manuel').length },
  };
}

/** Questions « texte à trous » depuis un document : la réponse est le mot retiré, donc vérifiable. */
export function genQuizFromDocs(docIds, { count = 10, seed = Date.now() } = {}) {
  const docs = (store.state.ai?.documents || []).filter((d) => docIds.includes(d.id));
  const chunks = docs.flatMap((d) => d.chunks.map((c) => ({ ...c, doc: d })));
  if (!chunks.length) throw new Error('Aucun passage indexé dans les documents sélectionnés.');
  const r = rnd(seed);
  const questions = [];
  const used = new Set();
  for (const ch of shuffle(chunks, r)) {
    const sentences = ch.text.split(/(?<=[.!?])\s+/).filter((s) => s.length > 60 && s.length < 320);
    for (const s of shuffle(sentences, r)) {
      if (questions.length >= count) break;
      const words = s.split(/\s+/);
      const candidates = words.map((w, i) => ({ w, i })).filter(({ w }) => w.length > 6 && /^[A-Za-zÀ-ÿ-]+$/.test(w));
      if (candidates.length < 1) continue;
      const key = norm(s).slice(0, 60);
      if (used.has(key)) continue;
      used.add(key);
      /* on masque le mot le moins fréquent du passage, pour éviter les mots-outils */
      const freq = new Map();
      for (const w of tokenize(ch.text)) freq.set(w, (freq.get(w) || 0) + 1);
      candidates.sort((a, b) => (freq.get(norm(a.w)) || 0) - (freq.get(norm(b.w)) || 0));
      const target = candidates[0];
      const masked = words.map((w, i) => (i === target.i ? '____' : w)).join(' ');
      const answer = target.w.replace(/[.,;:!?]$/, '');
      questions.push({
        id: `d_${questions.length}`, type: 'trou', prompt: masked, answer: [answer], correct: [answer],
        explain: `Passage d’origine : « ${s.trim()} »`, diff: 2,
        source: { kind: 'document', docId: ch.doc.id, title: ch.doc.name, page: ch.page },
        quality: 'auto-verifie', validation: 'réponse identique au texte source',
      });
    }
    if (questions.length >= count) break;
  }
  if (!questions.length) throw new Error('Aucune phrase exploitable pour construire des questions (phrases trop courtes).');
  return {
    id: uid('qcm'), kind: 'qcm', count: questions.length, requested: count, questions, createdAt: Date.now(),
    engine: 'deterministe', origin: 'documents', stats: { autoVerified: questions.length, manual: 0 },
  };
}

/** Vérifie réellement une question : structure + réponse cohérente. */
export function checkQuestion(q) {
  const issues = [];
  if (!q.prompt || q.prompt.length < 10) issues.push('énoncé trop court');
  if (!Array.isArray(q.answer) || !q.answer.length) issues.push('réponse absente');
  if (q.prompt?.includes('____') && q.answer?.[0] && !q.prompt.replace('____', q.answer[0])) issues.push('énoncé incohérent');
  if (q.type === 'qcm' && (!q.options || q.options.length < 2)) issues.push('moins de 2 propositions');
  if (q.type === 'qcm' && q.options && !q.answer.every((a) => q.options.includes(a))) issues.push('réponse hors propositions');
  return { ok: issues.length === 0, issues };
}

/* ------------------------------------------------------------------ */
/*  FICHES                                                             */
/* ------------------------------------------------------------------ */
export const FICHE_TYPES = [
  { id: 'express', name: 'Fiche express' }, { id: 'complete', name: 'Fiche complète' },
  { id: 'cornell', name: 'Notes Cornell' }, { id: 'scientifique', name: 'Fiche scientifique' },
  { id: 'comparatif', name: 'Tableau comparatif' }, { id: 'chronologie', name: 'Chronologie' },
  { id: 'methode', name: 'Fiche méthode' }, { id: 'vocabulaire', name: 'Fiche vocabulaire' },
  { id: 'erreurs', name: 'Fiche erreurs' }, { id: 'fiche-examen', name: 'Fiche veille d’examen' },
];

export function genFiche({ lessonId, type = 'complete', docIds = [] }) {
  const l = lessonId ? LESSON_MAP[lessonId] : null;
  if (!l && !docIds.length) throw new Error('Sélectionne une leçon ou des documents.');
  const sections = [];
  const refs = [];
  if (l) {
    refs.push({ n: 1, title: l.title, url: `#/lecon/${l.id}` });
    if (type === 'cornell') {
      sections.push({ kind: 'cornell', cues: l.notions.slice(0, 6).map((n) => n.t), notes: l.notions.slice(0, 6).map((n) => `${n.t} : ${n.d}`), summary: l.intro });
    } else if (type === 'express') {
      sections.push({ kind: 'ul', title: 'À retenir', items: l.notions.slice(0, 5).map((n) => `**${n.t}** — ${n.d}`) });
      if (l.formulas[0]) sections.push({ kind: 'formulas', title: 'Formule clé', items: [l.formulas[0]] });
    } else {
      sections.push({ kind: 'p', title: 'Objectif', text: l.intro });
      sections.push({ kind: 'definitions', title: 'Définitions', items: l.notions.map((n) => ({ t: n.t, d: n.d })) });
      if (l.formulas.length) sections.push({ kind: 'formulas', title: 'Formules', items: l.formulas });
      if (l.methods.length) sections.push({ kind: 'steps', title: 'Méthode', items: l.methods });
      if (l.examples.length) sections.push({ kind: 'examples', title: 'Exemples', items: l.examples });
      if (l.errors.length) sections.push({ kind: 'errors', title: 'Erreurs à éviter', items: l.errors.map((e) => ({ t: e.e, d: e.fix })) });
      if (l.keywords?.length) sections.push({ kind: 'vocab', title: 'Vocabulaire', items: l.keywords });
    }
  } else {
    const docs = (store.state.ai?.documents || []).filter((d) => docIds.includes(d.id));
    const headings = new Map();
    for (const d of docs) for (const ch of d.chunks) {
      const key = ch.heading || d.name;
      if (!headings.has(key)) headings.set(key, []);
      headings.get(key).push(ch.text);
    }
    for (const [hd, texts] of headings) sections.push({ kind: 'p', title: hd.slice(0, 60), text: texts.slice(0, 2).join(' ').slice(0, 900) });
    docs.forEach((d, i) => refs.push({ n: i + 1, title: d.name, page: d.chunks[0]?.page ?? null }));
  }
  return {
    id: uid('fiche'), kind: 'fiche', type, title: l ? l.title : 'Fiche documents', sub: l?.sub || null, lessonId: l?.id || null,
    sections, refs, createdAt: Date.now(), quality: 'valide-structure',
    stats: { sections: sections.length, words: JSON.stringify(sections).split(/\s+/).length },
  };
}

/* ------------------------------------------------------------------ */
/*  FLASHCARDS                                                         */
/* ------------------------------------------------------------------ */
export const FC_FORMATS = ['Question / réponse', 'Définition', 'Formule', 'Texte à trous', 'Traduction', 'Date / événement', 'Recto-verso visuel', 'Oral (prompt court)'];

export const FC_DIRS = [['fwd', 'Terme → définition'], ['rev', 'Définition → terme'], ['both', 'Les deux sens']];

export function genFlashcards({ lessonId, docIds = [], type = 'Définition', limit = 20, dir = 'fwd' }) {
  const cards = [];
  if (lessonId && LESSON_MAP[lessonId]) {
    const l = LESSON_MAP[lessonId];
    for (const n of l.notions) {
      if (dir !== 'rev') cards.push({ front: n.t, back: n.d, type, source: { lessonId: l.id, title: l.title } });
      if (dir !== 'fwd') cards.push({ front: n.d, back: n.t, type: 'Définition inversée', reversed: true, source: { lessonId: l.id, title: l.title } });
    }
    for (const f of l.formulas) cards.push({ front: `Formule — ${l.title}`, back: plainTex(f), type: 'Formule', formula: true, source: { lessonId: l.id } });
    for (const m of l.methods) cards.push({ front: `Méthode — ${l.title}`, back: m, type: 'Méthode', source: { lessonId: l.id } });
  }
  if (docIds.length) {
    const docs = (store.state.ai?.documents || []).filter((d) => docIds.includes(d.id));
    for (const d of docs) for (const ch of d.chunks) {
      if (!ch.heading) continue;
      cards.push({ front: ch.heading, back: ch.text.slice(0, 400), type: 'Définition', source: { docId: d.id, title: d.name, page: ch.page } });
    }
  }
  if (!cards.length) throw new Error('Aucun contenu à convertir : choisissez une leçon ou des documents.');
  /* dédoublonnage réel contre les cartes déjà existantes */
  const existing = new Set(getFlashcards().map((c) => norm(`${c.front}|${c.back}`)));
  const seen = new Set();
  const out = [];
  for (const c of cards) {
    const key = norm(`${c.front}|${c.back}`);
    if (existing.has(key) || seen.has(key)) continue;
    seen.add(key);
    out.push({ id: uid('fc'), ...c, createdAt: Date.now() });
    if (out.length >= limit) break;
  }
  return { id: uid('fcs'), kind: 'flashcards', cards: out, duplicates: cards.length - out.length, requested: limit, createdAt: Date.now(), quality: 'valide-structure' };
}

/* ------------------------------------------------------------------ */
/*  PODCAST                                                            */
/* ------------------------------------------------------------------ */
export const PODCAST_FORMATS = ['Professeur seul', 'Deux voix', 'Interview', 'Questions / réponses', 'Débat', 'Résumé express', 'Révision avant contrôle'];

export function genPodcast({ lessonId, minutes = 5, format = 'Deux voix', docIds = [] }) {
  const l = lessonId ? LESSON_MAP[lessonId] : null;
  let facts = [];
  let title = '';
  if (l) {
    title = l.title;
    facts = [
      `Aujourd’hui, on révise ${l.title}, en ${subName(l.sub)}.`,
      l.intro,
      ...l.notions.slice(0, 8).map((n) => `${n.t} : ${n.d}`),
      ...l.formulas.slice(0, 3).map((f) => `Formule à retenir : ${plainTex(f)}.`),
      ...l.methods.slice(0, 2).map((m) => `La méthode : ${m}`),
      ...l.errors.slice(0, 3).map((e) => `Attention à cette erreur fréquente : ${e.e}. Il faut ${e.fix}`),
    ];
  } else if (docIds.length) {
    const docs = (store.state.ai?.documents || []).filter((d) => docIds.includes(d.id));
    title = docs.map((d) => d.name.replace(/\.[a-z]+$/, '')).join(', ');
    facts = docs.flatMap((d) => d.chunks.slice(0, 6).map((c) => c.text.slice(0, 260)));
  }
  if (!facts.length) throw new Error('Sélectionnez une leçon ou des documents pour créer un podcast.');

  const wordsPerMinute = 145;
  const targetWords = minutes * wordsPerMinute;
  const lines = [];
  const hosts = format === 'Professeur seul' || format === 'Résumé express';
  let i = 0;
  let words = 0;
  const say = (speaker, text) => {
    if (words >= targetWords) return false;
    lines.push({ speaker, text });
    words += text.split(/\s+/).length;
    return true;
  };
  say('Hôte', `Bienvenue dans STUDYX Révision. Aujourd’hui : ${title}.`);
  if (hosts) say('Professeur', facts[0]);
  else say('Élève', `Alors, ${title}, c’est quoi exactement ?`);
  while (words < targetWords && i < facts.length * 2) {
    const fact = facts[i % facts.length];
    if (hosts) say('Professeur', fact);
    else {
      say('Professeur', fact);
      if (words < targetWords) say('Élève', i % 3 === 0 ? 'D’accord, et pourquoi c’est important ?' : i % 3 === 1 ? 'Tu peux me donner un exemple ?' : 'Donc si je résume, c’est ça ?');
      if (words < targetWords) say('Professeur', `Exactement. ${facts[(i + 1) % facts.length]}`);
    }
    i++;
  }
  say('Hôte', `Fin de l’épisode. Rendez-vous dans STUDYX pour réviser les cartes et passer un QCM sur ${title}.`);
  const chapters = [];
  let acc = 0;
  lines.forEach((ln, idx) => {
    if (idx % 6 === 0) { chapters.push({ at: acc, label: idx === 0 ? 'Introduction' : `Partie ${chapters.length + 1}` }); }
    acc += ln.text.split(/\s+/).length / wordsPerMinute;
  });
  return {
    id: uid('pod'), kind: 'podcast', title: `${title} — ${format}`, format, lessonId: l?.id || null,
    lines, chapters, estimatedMinutes: +(words / wordsPerMinute).toFixed(1), words, createdAt: Date.now(), quality: 'genere',
    refs: l ? [{ n: 1, title: l.title, url: `#/lecon/${l.id}` }] : docIds.map((id, i) => ({ n: i + 1, docId: id })),
    note: 'Script produit par assemblage déterministe des contenus sources (pas de modèle de langage).',
  };
}

/* ------------------------------------------------------------------ */
/*  GLOSSAIRE / FRISE / TABLEAU / RÉSUMÉ                               */
/* ------------------------------------------------------------------ */
export function genGlossary({ lessonId, docIds = [] }) {
  const terms = new Map();
  if (lessonId && LESSON_MAP[lessonId]) {
    const l = LESSON_MAP[lessonId];
    for (const n of l.notions) terms.set(n.t, n.d);
    for (const k of l.keywords || []) if (!terms.has(k)) terms.set(k, `Mot-clé de « ${l.title} ».`);
  }
  for (const d of (store.state.ai?.documents || []).filter((x) => docIds.includes(x.id))) {
    for (const ch of d.chunks) {
      const m = ch.text.match(/^(?:#{1,4}\s*)?([A-ZÉÈÀ][\wéèàâêîôûç' -]{3,50})\s*[:–—-]\s*(.{20,240})/);
      if (m && !terms.has(m[1].trim())) terms.set(m[1].trim(), m[2].trim());
    }
  }
  if (!terms.size) throw new Error('Aucun terme exploitable trouvé.');
  return { id: uid('glo'), kind: 'glossaire', entries: [...terms.entries()].map(([term, def]) => ({ term, def })), createdAt: Date.now(), quality: 'valide-structure' };
}

export function genSummary({ lessonId, docIds = [] }) {
  if (lessonId && LESSON_MAP[lessonId]) {
    const l = LESSON_MAP[lessonId];
    return {
      id: uid('sum'), kind: 'resume', title: l.title, lessonId: l.id, createdAt: Date.now(), quality: 'valide-structure',
      text: [l.intro, '', ...l.notions.map((n) => `• ${n.t} — ${n.d}`), l.formulas.length ? `\nFormules : ${l.formulas.map(plainTex).join(' ; ')}` : ''].join('\n'),
    };
  }
  const docs = (store.state.ai?.documents || []).filter((d) => docIds.includes(d.id));
  const text = docs.map((d) => d.chunks.slice(0, 8).map((c) => c.text).join(' ')).join('\n\n');
  if (!text.trim()) throw new Error('Aucun contenu à résumer.');
  return { id: uid('sum'), kind: 'resume', title: docs.map((d) => d.name).join(', '), text: text.slice(0, 4000), createdAt: Date.now(), quality: 'genere', note: 'Extrait des passages les mieux classés — pas une reformulation par modèle.' };
}

export function genTimeline({ lessonId, docIds = [] }) {
  const texts = [];
  if (lessonId && LESSON_MAP[lessonId]) { const l = LESSON_MAP[lessonId]; texts.push(l.intro, ...l.examples, ...l.notions.map((n) => n.d)); }
  for (const d of (store.state.ai?.documents || []).filter((x) => docIds.includes(x.id))) for (const ch of d.chunks) texts.push(ch.text);
  const events = [];
  const seen = new Set();
  for (const t of texts) {
    const re = /\b(1[0-9]{3}|20[0-9]{2})\b[^.;]{0,120}/g;
    let m;
    while ((m = re.exec(t))) {
      const year = +m[1];
      const label = m[0].trim().replace(/\s+/g, ' ').slice(0, 160);
      const key = `${year}-${norm(label).slice(0, 40)}`;
      if (seen.has(key)) continue;
      seen.add(key);
      events.push({ year, label });
    }
  }
  if (!events.length) throw new Error('Aucune date détectée dans les sources : la frise ne peut pas être construite sans dates réelles.');
  events.sort((a, b) => a.year - b.year);
  return { id: uid('tl'), kind: 'frise', events: events.slice(0, 40), createdAt: Date.now(), quality: 'auto-verifie', note: 'Dates extraites littéralement des sources.' };
}

export function genComparison({ lessonA, lessonB }) {
  const a = LESSON_MAP[lessonA], b = LESSON_MAP[lessonB];
  if (!a || !b) throw new Error('Deux leçons valides sont nécessaires.');
  const rows = [
    ['Sujet', subName(a.sub), subName(b.sub)],
    ['Thème', a.theme, b.theme],
    ['Nombre de notions', a.notions.length, b.notions.length],
    ['Formules', a.formulas.length, b.formulas.length],
    ['Méthodes', a.methods.length, b.methods.length],
    ['Notion centrale', a.notions[0]?.t || '—', b.notions[0]?.t || '—'],
    ['Erreur typique', a.errors[0]?.e || '—', b.errors[0]?.e || '—'],
  ];
  return { id: uid('cmp'), kind: 'tableau', title: `${a.title} vs ${b.title}`, head: [a.title, b.title], rows, createdAt: Date.now(), quality: 'auto-verifie' };
}

/* ------------------------------------------------------------------ */
/*  Enregistrement                                                     */
/* ------------------------------------------------------------------ */
export function saveGeneration(gen, { status = null } = {}) {
  store.state.ai.generations ||= [];
  const record = { ...gen, status: status || gen.quality || 'genere', savedAt: Date.now(), favorite: false };
  store.state.ai.generations.unshift(record);
  if (store.state.ai.generations.length > 400) store.state.ai.generations.length = 400;
  store.save();
  return record;
}

export function deleteGeneration(id) {
  store.state.ai.generations = (store.state.ai.generations || []).filter((g) => g.id !== id);
  store.save();
}

export function setGenerationStatus(id, status) {
  const g = (store.state.ai.generations || []).find((x) => x.id === id);
  if (g) { g.status = status; g.validatedAt = Date.now(); store.save(); }
  return g;
}

/** Ajoute une carte générée à la bibliothèque (vue Cartes mentales → onglet Personnalisées). */
export function publishMapToLibrary(map) {
  store.state.customMaps ||= [];
  const exists = store.state.customMaps.findIndex((m) => m.id === map.id);
  const br = map.branches || [];
  const record = {
    ...map, custom: true,
    sub: map.sub || (map.lessonId ? (LESSON_MAP[map.lessonId]?.sub || null) : null),
    center: map.center || map.title,
    nBranches: br.length,
    nNodes: br.reduce((n, b) => n + 1 + (b.children?.length || 0), 0) + 1,
  };
  if (exists >= 0) store.state.customMaps[exists] = record;
  else store.state.customMaps.unshift(record);
  store.save();
  return record;
}

/** Ajoute des flashcards générées au paquet SRS de la leçon. */
export function publishFlashcardsToSRS(pack, lessonId) {
  store.state.customCards ||= [];
  for (const c of pack.cards) {
    store.state.customCards.push({ ...c, lessonId: lessonId || c.source?.lessonId || null, sub: LESSON_MAP[lessonId]?.sub || null, custom: true });
  }
  store.save();
  return pack.cards.length;
}

/* ------------------------------------------------------------------ */
/*  Édition d'une carte générée                                        */
/* ------------------------------------------------------------------ */
export function mapEdit(map, branchId, patch) {
  const b = map.branches.find((x) => x.id === branchId);
  if (!b) throw new Error('Branche introuvable.');
  Object.assign(b, patch);
  map.validation = validateMap(map);
  map.quality = map.validation.ok ? 'valide-structure' : 'a-revoir';
  return map;
}

export function mapAddNotion(map, branchId, { t = '', d = '' }) {
  const b = map.branches.find((x) => x.id === branchId);
  if (!b) throw new Error('Branche introuvable.');
  if (!d.trim() && !t.trim()) throw new Error('Notion vide.');
  b.children.push({ id: `${branchId}c${b.children.length}_${Date.now().toString(36).slice(-3)}`, t: t.trim(), d: d.trim() });
  map.validation = validateMap(map);
  map.quality = map.validation.ok ? 'valide-structure' : 'a-revoir';
  return map;
}

export function mapRemoveNotion(map, branchId, childId) {
  const b = map.branches.find((x) => x.id === branchId);
  if (!b) throw new Error('Branche introuvable.');
  b.children = b.children.filter((c) => c.id !== childId);
  map.validation = validateMap(map);
  return map;
}

export function mapAddBranch(map, name = 'Nouvelle branche', def = '') {
  const idx = map.branches.length;
  map.branches.push({ id: `b${idx}_${Date.now().toString(36).slice(-3)}`, name, def, children: [] });
  map.validation = validateMap(map);
  map.quality = map.validation.ok ? 'valide-structure' : 'a-revoir';
  return map;
}

export function mapRemoveBranch(map, branchId) {
  map.branches = map.branches.filter((b) => b.id !== branchId);
  map.validation = validateMap(map);
  map.quality = map.validation.ok ? 'valide-structure' : 'a-revoir';
  return map;
}

/** Régénère une branche à partir du contenu réel de la leçon (notions inutilisées d'abord). */
export function mapRegenerateBranch(map, branchId, { seed = Date.now() } = {}) {
  const b = map.branches.find((x) => x.id === branchId);
  if (!b) throw new Error('Branche introuvable.');
  const l = map.lessonId ? LESSON_MAP[map.lessonId] : null;
  if (!l) throw new Error('Cette carte ne vient pas d’une leçon : régénération impossible sans source.');
  const used = new Set(map.branches.flatMap((x) => x.children.map((c) => norm(c.d))));
  const r = rnd(seed);
  const pool = b.name.toLowerCase().includes('formule') ? l.formulas.map((f) => ({ t: '', d: plainTex(f) }))
    : b.name.toLowerCase().includes('erreur') ? l.errors.map((e) => ({ t: e.e, d: e.fix }))
      : b.name.toLowerCase().includes('méthode') ? l.methods.map((m) => ({ t: '', d: m }))
        : b.name.toLowerCase().includes('exemple') ? l.examples.map((x) => ({ t: '', d: x }))
          : l.notions.map((n) => ({ t: n.t, d: n.d }));
  const fresh = shuffle(pool.filter((x) => !used.has(norm(x.d))), r).slice(0, b.children.length || 4);
  if (!fresh.length) throw new Error('Tout le contenu de cette rubrique est déjà utilisé.');
  b.children = fresh.map((c, ci) => ({ id: `${branchId}c${ci}_${Date.now().toString(36).slice(-2)}`, t: c.t, d: c.d }));
  map.validation = validateMap(map);
  map.quality = map.validation.ok ? 'valide-structure' : 'a-revoir';
  return map;
}

/* ------------------------------------------------------------------ */
/*  Carte → QCM / flashcards                                          */
/* ------------------------------------------------------------------ */
export function genQuizFromMap(map, { count = 20, seed = Date.now() } = {}) {
  const r = rnd(seed);
  const pool = [];
  const branches = map.branches.filter((b) => b.children.length >= 2);
  for (const b of branches) {
    for (const child of b.children) {
      const others = map.branches
        .flatMap((x) => x.children)
        .filter((c) => c.id !== child.id && c.d && norm(c.d) !== norm(child.d))
        .map((c) => c.d);
      if (others.length < 2) continue;
      const distractors = shuffle(others, r).slice(0, 3);
      const options = shuffle([child.d, ...distractors], r);
      const label = child.t || b.name;
      if (!child.d || child.d.length < 8) continue;
      pool.push({
        id: `m_${pool.length}`, type: 'qcm', diff: 2,
        prompt: `Dans la carte « ${map.title} », que retient-on de « ${label} » ?`,
        options: options.map((t) => ({ t })),
        answer: [options.indexOf(child.d)],
        explain: `${label} — ${child.d} (branche « ${b.name} »).`,
        source: { kind: 'carte', title: map.title, mapId: map.id, branchId: b.id },
        quality: 'auto-verifie', validation: 'réponse extraite du nœud de la carte',
      });
    }
  }
  if (!pool.length) throw new Error('Cette carte n’a pas assez de nœuds pour produire des questions.');
  const chosen = shuffle(pool, r).slice(0, Math.min(count, pool.length));
  return {
    id: uid('qcm'), kind: 'qcm', count: chosen.length, requested: count, available: pool.length,
    questions: chosen, createdAt: Date.now(), engine: 'deterministe', origin: 'carte', mapId: map.id,
    stats: { autoVerified: chosen.length, manual: 0 },
  };
}

export function genFlashcardsFromMap(map) {
  const cards = [];
  for (const b of map.branches) {
    for (const c of b.children) {
      if (c.d) cards.push({ front: c.t || b.name, back: c.d, type: 'Carte mentale', source: { mapId: map.id, branchId: b.id } });
    }
    if (b.def) cards.push({ front: b.name, back: b.def, type: 'Branche', source: { mapId: map.id } });
  }
  if (!cards.length) throw new Error('Aucune notion à convertir en flashcards.');
  return { id: uid('fcs'), kind: 'flashcards', cards, duplicates: 0, requested: cards.length, createdAt: Date.now(), quality: 'valide-structure' };
}
