import {COURSE_COMPLEMENTS} from '../../learning/course-complements.js';
import {EXTENDED_LESSONS} from '../../learning/extended-lessons.js';
import {OLDER_CONTENT} from './older-content.js';
import { ENRICHMENTS, EXTRA_LESSONS } from './supplements.js';
/* STUDYX — index des contenus : assemble curriculum + cartes mentales */
import { SUBJECTS, SUBJECT_MAP, parseLesson, subName, subShort, subColor, subIcon } from './curriculum.js';
import { MATH_LESSONS } from './lessons/math.js';
import { FR_LESSONS, HG_LESSONS, SES_LESSONS } from './lessons/humanites.js';
import { PC_LESSONS, SVT_LESSONS } from './lessons/sciences.js';
import { EN_LESSONS, ZH_LESSONS, SNT_LESSONS, EPS_LESSONS } from './lessons/langues.js';
import { MM_MATH } from './mindmaps/math.js';
import { MM_SCIENCES } from './mindmaps/sciences.js';
import { MM_LETTRES } from './mindmaps/lettres.js';
import { MM_DIVERS } from './mindmaps/divers.js';
import ARENA_MAPS_01 from './mindmaps/arena-lot-01.json' with {type:'json'};

export { SUBJECTS, SUBJECT_MAP, subName, subShort, subColor, subIcon };

export const LESSONS = [
  ...MATH_LESSONS, ...FR_LESSONS, ...HG_LESSONS, ...PC_LESSONS, ...SVT_LESSONS,
  ...SES_LESSONS, ...EN_LESSONS, ...ZH_LESSONS, ...SNT_LESSONS, ...EPS_LESSONS, ...EXTRA_LESSONS,
];

for (const l of LESSONS) {
 const e = ENRICHMENTS[l.id];
 if (e) { l.objectives=e.objectives; l.notions.push(...e.notions); l.methods=[...new Set([...l.methods,...e.methods])]; l.examples=[...new Set([...l.examples,...e.examples])]; l.formulas=[...new Set([...l.formulas,...e.formulas])]; }
 const older=OLDER_CONTENT[l.id];if(older){l.sections=older.sections;l.exercises=older.exercises;l.examples=[...new Set([...l.examples,...older.examples])];}
 if(COURSE_COMPLEMENTS[l.id]){l.prerequisites=COURSE_COMPLEMENTS[l.id].prerequisites;l.sources=COURSE_COMPLEMENTS[l.id].sources||[];l.sections=[...(l.sections||[]),...COURSE_COMPLEMENTS[l.id].sections];}
 if(EXTENDED_LESSONS[l.id])l.sections=[...(l.sections||[]),...EXTENDED_LESSONS[l.id]];
 l.objectives ||= l.notions.slice(0,4).map(n => `Expliquer : ${n.t}.`);
}

export const LESSON_MAP = Object.fromEntries(LESSONS.map(l => [l.id, l]));

/* ---------- cartes mentales ---------- */
function parseBranches(str) {
  return String(str).split(';').map(s => s.trim()).filter(Boolean).map((chunk, bi) => {
    const parts = chunk.split('|');
    const head = parts[0];
    const eq = head.indexOf('=');
    const name = (eq >= 0 ? head.slice(0, eq) : head).trim();
    const def = eq >= 0 ? head.slice(eq + 1).trim() : '';
    const children = parts.slice(1).map(c => c.trim()).filter(Boolean).map((text, ci) => {
      const ci2 = text.indexOf(' : ');
      return { id: `b${bi}c${ci}`, t: ci2 > 0 ? text.slice(0, ci2).trim() : '', d: ci2 > 0 ? text.slice(ci2 + 3).trim() : text, raw: text };
    });
    return { id: `b${bi}`, name, def, children };
  });
}

let MAP_CACHE = null;
export function getMaps() {
  if (MAP_CACHE) return MAP_CACHE;
  const raw = [...MM_MATH, ...MM_SCIENCES, ...MM_LETTRES, ...MM_DIVERS];
  MAP_CACHE = raw.map(([id, sub, title, center, branches]) => {
    const br = parseBranches(branches);
    return {
      id, sub, title, center, branches: br,
      nBranches: br.length,
      nNodes: br.reduce((n, b) => n + 1 + b.children.length, 0) + 1,
    };
  });
  for (const l of LESSONS) {
 const refs = Array.isArray(l.map) ? l.map : l.map ? [l.map] : [];
 if (!refs.some(id => MAP_CACHE.some(m=>m.id===id))) {
  const id=`map-${l.id}`;
  const branches=l.notions.map((n,i)=>({id:`b${i}`,name:n.t,def:n.d,children:[]}));
  MAP_CACHE.push({id,sub:l.sub,title:l.title,center:l.title,branches,nBranches:branches.length,nNodes:branches.length+1});l.map=[id];
 }
}
  for (const entry of ARENA_MAPS_01) {
    const lesson = LESSON_MAP[entry.lessonId];
    const branches = entry.branches.map(({label, definition}, i) => ({
      id: `b${i}`, name: label, def: definition, children: [],
    }));
    MAP_CACHE.push({
      id: entry.id, sub: lesson.sub, title: entry.title, center: entry.center,
      branches, nBranches: branches.length, nNodes: branches.length + 1,
    });
    const mapIds = Array.isArray(lesson.map) ? lesson.map : lesson.map ? [lesson.map] : [];
    lesson.map = [...mapIds, entry.id];
  }
  return MAP_CACHE;
}
export const MAP_MAP = () => Object.fromEntries(getMaps().map(m => [m.id, m]));
export function getMap(id) { return getMaps().find(m => m.id === id) || null; }

/* leçons ↔ cartes */
export const MAPS_BY_SUBJECT = () => {
  const out = {};
  for (const m of getMaps()) (out[m.sub] ||= []).push(m);
  return out;
};
export function mapsOfLesson(lessonId) {
  const l = LESSON_MAP[lessonId];
  if (!l) return [];
  const ids = Array.isArray(l.map) ? l.map : l.map ? [l.map] : [];
  return ids.map(getMap).filter(Boolean);
}
export const LESSONS_BY_SUBJECT = (() => {
  const out = {};
  for (const l of LESSONS) (out[l.sub] ||= []).push(l);
  for (const k in out) out[k].sort((a, b) => a.order - b.order);
  return out;
})();

export const THEMES = (() => {
  const out = {};
  for (const l of LESSONS) {
    out[l.sub] ||= [];
    if (!out[l.sub].includes(l.theme)) out[l.sub].push(l.theme);
  }
  return out;
})();

/* ---------- flashcards dérivées (définitions réelles) ---------- */
let FC_CACHE = null;
export function getFlashcards() {
  if (FC_CACHE) return FC_CACHE;
  const cards = [];
  for (const l of LESSONS) {
    for (const n of l.notions) {
      cards.push({
        id: `fc-${l.id}-${slug(n.t)}`, lessonId: l.id, sub: l.sub,
        front: n.t, back: n.d, type: 'définition', mapIds: Array.isArray(l.map) ? l.map : l.map ? [l.map] : [],
      });
    }
    for (const f of l.formulas) {
      cards.push({ id: `fcf-${l.id}-${slug(f).slice(0, 24)}`, lessonId: l.id, sub: l.sub, front: f, back: `Formule — ${l.title}`, type: 'formule', formula: true, mapIds: [] });
    }
    for (const m of l.methods) {
      cards.push({ id: `fcm-${l.id}-${slug(m).slice(0, 24)}`, lessonId: l.id, sub: l.sub, front: `Méthode — ${l.title}`, back: m, type: 'méthode', mapIds: [] });
    }
  }
  FC_CACHE = cards;
  return cards;
}
export const FC_BY_LESSON = (() => {
  const out = {};
  for (const c of getFlashcards()) (out[c.lessonId] ||= []).push(c);
  return out;
})();

function slug(s) {
  return String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}
export { slug };

/* ---------- statistiques de contenu (réelles, recalculées) ---------- */
export function contentStats() {
  const maps = getMaps();
  return {
    lessons: LESSONS.length,
    subjects: SUBJECTS.length,
    maps: maps.length,
    mapBranches: maps.reduce((n, m) => n + m.nBranches, 0),
    mapNodes: maps.reduce((n, m) => n + m.nNodes, 0),
    notions: LESSONS.reduce((n, l) => n + l.notions.length, 0),
    formulas: LESSONS.reduce((n, l) => n + l.formulas.length, 0),
    methods: LESSONS.reduce((n, l) => n + l.methods.length, 0),
    errors: LESSONS.reduce((n, l) => n + l.errors.length, 0),
    flashcards: getFlashcards().length,
  };
}

getMaps();
