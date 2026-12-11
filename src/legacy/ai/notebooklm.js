/* STUDYX Intelligence — STUDIO d'import (type NotebookLM), sans API non officielle.
   STUDYX ne se connecte pas à NotebookLM : il prépare un prompt, l'élève le colle dans
   NotebookLM, puis réimporte le résultat (texte, JSON, CSV, Markdown ou audio).
   Le guidage est réel : chaque étape valide les données avant enregistrement. */
import { store } from '../core/store.js';
import { uid } from '../core/ui.js';
import { LESSON_MAP, subName } from '../data/index.js';
import { lessonBank } from '../gen/quiz.js';
import { norm } from './knowledge.js';

export const OUTPUT_FORMATS = [
  { id: 'qcm', name: 'QCM (JSON)', hint: 'Tableau JSON de questions' },
  { id: 'fiche', name: 'Fiche de révision (Markdown)', hint: 'Titres, définitions, formules' },
  { id: 'carte', name: 'Carte mentale (Markdown hiérarchique)', hint: 'Titres = branches, puces = enfants' },
  { id: 'flashcards', name: 'Flashcards (CSV)', hint: 'colonnes recto,verso' },
  { id: 'resume', name: 'Résumé structuré (Markdown)', hint: 'Sections courtes' },
  { id: 'podcast', name: 'Script de podcast (texte)', hint: 'Deux voix, 5 minutes' },
  { id: 'audio', name: 'Audio (fichier)', hint: 'NotebookLM Audio Overview' },
];

export function buildPrompt({ subject, lessonId, docs = [], type = 'qcm', quantity = 10, level = 'Seconde générale', format = 'qcm', language = 'français' }) {
  const lesson = lessonId ? LESSON_MAP[lessonId] : null;
  const docNames = docs.map((d) => d.name).join(', ');
  const base = [
    `Tu es un professeur de lycée en ${level}. Tu prépares du matériel de révision en ${language} pour un élève de Seconde générale (France, programme 2026).`,
    lesson ? `Chapitre : « ${lesson.title} » (${subName(lesson.sub)}, thème : ${lesson.theme}).` : subject ? `Matière : ${subName(subject)}.` : '',
    docNames ? `Sources fournies dans le projet : ${docNames}. Utilise uniquement ces documents et le programme officiel.` : '',
    `Objectif : produire ${quantity} ${type === 'qcm' ? 'questions à choix multiples' : type}.`,
    'Contraintes de qualité :',
    '- Une seule bonne réponse par question, les autres propositions doivent être plausibles mais fausses.',
    '- Pas de « toutes les réponses » ni de formulation ambiguë.',
    '- Chaque question porte un niveau de difficulté (1 à 4), une notion précise et une correction expliquée.',
    '- Aucune question dont la réponse ne figure pas dans les sources.',
  ].filter(Boolean);
  let schema;
  if (format === 'qcm') {
    schema = [
      '',
      'Rends UNIQUEMENT un JSON valide de cette forme :',
      '[{ "prompt": "énoncé", "options": ["A","B","C","D"], "answer": ["A"], "explain": "correction argumentée", "diff": 2, "notion": "notion visée" }]',
    ];
  } else if (format === 'flashcards') {
    schema = ['', 'Rends un CSV avec la première ligne recto,verso puis une carte par ligne, sans guillemets superflus.'];
  } else if (format === 'carte') {
    schema = ['', 'Rends un Markdown hiérarchique : # = titre de la carte, ## = branche, - = nœud enfant. 5 à 7 branches, 4 à 6 enfants chacune.'];
  } else {
    schema = ['', 'Rends un Markdown en français, structuré par titres, sans préambule.'];
  }
  return `${base.join('\n')}${schema.join('\n')}`;
}

/* ------------------------------------------------------------------ */
/*  Analyse des résultats importés                                     */
/* ------------------------------------------------------------------ */
export function parseImported(text, format = 'auto') {
  const raw = String(text || '').trim();
  if (!raw) throw new Error('Le contenu importé est vide.');
  /* JSON */
  if (format === 'qcm' || format === 'auto' && /^[[{]/.test(raw)) {
    let data;
    try { data = JSON.parse(raw); } catch (e) {
      /* tentative de réparation : virgules finales, guillemets typographiques */
      const repaired = raw.replace(/,\s*([\]}])/g, '$1').replace(/[“”]/g, '"');
      try { data = JSON.parse(repaired); } catch {
        throw new Error(`JSON invalide : ${e.message}. Utilise l’éditeur de réparation pour corriger manuellement.`);
      }
    }
    const arr = Array.isArray(data) ? data : data.questions || data.qcm || null;
    if (!arr) throw new Error('Le JSON ne contient pas de tableau de questions (attendu : [ … ] ou { "questions": [ … ] }).');
    return { kind: 'qcm', items: arr.map(normalizeQ) };
  }
  /* CSV */
  if (/^[^\n]*recto[^\n]*\n/i.test(raw) || format === 'flashcards') {
    const lines = raw.split(/\r?\n/).filter((l) => l.trim());
    const sep = lines[0].includes(';') ? ';' : ',';
    const head = lines[0].split(sep).map((s) => norm(s));
    const fi = head.findIndex((x) => /recto|front|question/.test(x));
    const bi = head.findIndex((x) => /verso|back|reponse/.test(x));
    if (fi < 0 || bi < 0) throw new Error('En-tête CSV invalide : colonnes recto,verso attendues.');
    return { kind: 'flashcards', items: lines.slice(1).map((l) => { const c = l.split(sep); return { front: c[fi]?.trim(), back: c[bi]?.trim() }; }).filter((x) => x.front && x.back) };
  }
  /* Markdown */
  if (/^#{1,3}\s+/m.test(raw)) return { kind: 'markdown', items: [{ text: raw }] };
  return { kind: 'texte', items: [{ text: raw }] };
}

function normalizeQ(q) {
  const answer = q.answer ?? q.correct ?? q.reponse ?? q.réponse ?? q.correctAnswer ?? null;
  return {
    prompt: String(q.prompt ?? q.question ?? q.enonce ?? q.énoncé ?? '').trim(),
    options: Array.isArray(q.options) ? q.options.map(String) : Array.isArray(q.answers) ? q.answers.map(String) : [],
    answer: Array.isArray(answer) ? answer.map(String) : answer != null ? [String(answer)] : [],
    explain: String(q.explain ?? q.correction ?? q.explanation ?? '').trim(),
    diff: Number(q.diff ?? q.difficulty ?? 2) || 2,
    notion: q.notion ? String(q.notion) : '',
    raw: q,
  };
}

export function validateImported(items, { lessonId = null } = {}) {
  const existing = lessonId ? new Set(lessonBank(lessonId).map((q) => norm(q.prompt))) : new Set();
  const seen = new Set();
  return items.map((q, i) => {
    const issues = [];
    if (!q.prompt || q.prompt.length < 10) issues.push('énoncé absent ou trop court');
    if (q.options.length < 2) issues.push('moins de 2 propositions');
    if (!q.answer.length) issues.push('aucune bonne réponse');
    if (q.answer.length && q.options.length && !q.answer.every((a) => q.options.includes(a))) issues.push('la bonne réponse ne figure pas dans les propositions');
    if (new Set(q.options).size !== q.options.length) issues.push('propositions en double');
    if (!q.explain) issues.push('correction absente');
    if (q.prompt && seen.has(norm(q.prompt))) issues.push('doublon dans l’import');
    if (q.prompt && existing.has(norm(q.prompt))) issues.push('déjà présente dans la banque de la leçon');
    if (q.prompt) seen.add(norm(q.prompt));
    return { ...q, index: i, issues, ok: issues.length === 0, status: issues.length ? 'a-revoir' : 'valide-structure' };
  });
}

/* ------------------------------------------------------------------ */
/*  Import audio (NotebookLM)                                          */
/* ------------------------------------------------------------------ */
export async function storeAudioImport(file, { title = '', lessonId = null } = {}) {
  if (!file.type.startsWith('audio/')) throw new Error('Le fichier n’est pas un audio.');
  if (file.size > 50 * 1024 * 1024) throw new Error('Audio trop volumineux (50 Mo max) : compresse-le avant import.');
  const buf = new Uint8Array(await file.arrayBuffer());
  let bin = '';
  const CHUNK = 0x8000;
  for (let i = 0; i < buf.length; i += CHUNK) bin += String.fromCharCode(...buf.subarray(i, i + CHUNK));
  const b64 = btoa(bin);
  store.state.ai ||= {};
  store.state.ai.audios ||= [];
  const rec = { id: uid('aud'), title: title || file.name, mime: file.type, size: file.size, dataUrl: `data:${file.type};base64,${b64}`, lessonId, createdAt: Date.now() };
  store.state.ai.audios.unshift(rec);
  store.save();
  return { id: rec.id, title: rec.title, size: rec.size };
}
