import { lstat, readFile, realpath } from 'node:fs/promises';
import { dirname, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { ARENA_FORMAT, CONTRIBUTIONS } from '../src/integration/arena-contract.ts';
import { LESSONS, getMaps } from '../src/legacy/data/index.js';
import { lessonBank } from '../src/legacy/gen/quiz.js';

const incoming = fileURLToPath(new URL('../incoming/', import.meta.url));
const limit = 12 * 1024 * 1024;
const id = value => typeof value === 'string' && /^[a-z0-9][a-z0-9_.:-]{0,119}$/.test(value);
const slug = value => typeof value === 'string' && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value);
const text = value => typeof value === 'string' && value.trim().length > 0 && value.length <= 16000
  && !/<\/?[a-z][^>]*>/i.test(value);
const list = (value, check, min = 0, max = 5000) => Array.isArray(value) && value.length >= min && value.length <= max && value.every(check);
const record = value => Boolean(value) && typeof value === 'object' && !Array.isArray(value);
const norm = value => value.normalize('NFKC').toLowerCase().trim().replace(/\s+/gu, ' ');
const lessons = new Map(LESSONS.map(lesson => [lesson.id, lesson]));
const archiveIds = new Set(getMaps().map(map => map.id));
const mapTitles = new Set(getMaps().map(map => map.sub + ':' + norm(map.title)));
const existingQuestions = LESSONS.flatMap(lesson => lessonBank(lesson.id));
const questions = new Set(existingQuestions.map(q => norm(q.prompt)));
const questionIds = new Set(existingQuestions.map(q => q.id));
const issues = [];
const warnings = [];
const manifests = [];
const allEntries = new Map();
const fingerprints = new Map();
const lotIds = new Set();
const componentIds = new Set();

function check(condition, location, message) {
  if (!condition) issues.push(location + ' — ' + message);
  return Boolean(condition);
}
function rejectKeys(value, depth = 0) {
  if (depth > 32) throw Error('Manifeste trop profondément imbriqué.');
  if (value && typeof value === 'object') {
    for (const [key, child] of Object.entries(value)) {
      if (['__proto__', 'constructor', 'prototype'].includes(key)) throw Error('Clé interdite dans le manifeste.');
      rejectKeys(child, depth + 1);
    }
  }
}

async function safeFile(root, rel) {
  const segments = typeof rel === 'string' ? rel.split('/') : [];
  if (!segments.length || segments.some(segment => !/^[a-zA-Z0-9_-][a-zA-Z0-9_.-]*$/.test(segment))) {
    throw Error('Chemin relatif invalide.');
  }
  let path = root;
  for (const segment of segments) {
    path = join(path, segment);
    if ((await lstat(path)).isSymbolicLink()) throw Error('Lien symbolique refusé dans le paquet.');
  }
  if (!(await lstat(path)).isFile()) throw Error('Fichier ordinaire requis.');
  return path;
}

async function loadManifest(path) {
  const absolute = resolve(path);
  const rel = relative(incoming, absolute);
  if (!rel || rel.startsWith('..' + sep) || rel === '..') throw Error('Le manifeste doit être sous incoming/.');
  const file = await safeFile(incoming, rel.split(sep).join('/'));
  if ((await realpath(file)) !== absolute || file.split(sep).at(-1) !== 'manifest.json') throw Error('Chemin ou nom de manifeste invalide.');
  if ((await lstat(file)).size > limit) throw Error('Manifeste supérieur à 12 Mio.');
  const manifest = JSON.parse(await readFile(file, 'utf8'));
  rejectKeys(manifest);
  return { file, manifest };
}

function checkCurriculum(entry, at) {
  check(lessons.has(entry.lessonId) && lessons.get(entry.lessonId)?.sub === entry.subjectId, at, 'Le cours et sa matière doivent correspondre au catalogue STUDYX.');
  if (entry.conceptIds !== undefined) check(list(entry.conceptIds, id, 1, 25), at, 'Identifiants de notions invalides.');
  if (Array.isArray(entry.conceptIds)) {
    const unresolved = entry.conceptIds.filter(ref => ref !== 'lesson:' + entry.lessonId);
    if (unresolved.length) warnings.push(at + ' — rapprocher les notions Arena du catalogue avant promotion.');
  }
}

const nodeShape = node => record(node) && id(node.id) && text(node.label) && text(node.definition);

function checkEntry(entry, at, components) {
  if (!['notes', 'math'].includes(entry.kind)) checkCurriculum(entry, at);
  if (['lab', 'notes', 'math'].includes(entry.kind)) check(components.has(entry.componentId), at, 'Composant non déclaré.');
  switch (entry.kind) {
    case 'lab':
      check(list(entry.objectives, text, 1, 30) && list(entry.assumptions, text, 1, 30) && list(entry.sources, text, 1, 30), at, 'Objectifs, hypothèses et sources scientifiques obligatoires.');
      break;
    case 'mind-map': {
      const valid = text(entry.center) && list(entry.branches, branch => nodeShape(branch) && (branch.children === undefined || list(branch.children, nodeShape, 0, 100)), 1, 100);
      if (check(valid, at, 'Centre ou branches invalides.')) {
        const ids = entry.branches.flatMap(branch => [branch.id, ...(branch.children ?? []).map(child => child.id)]);
        check(new Set(ids).size === ids.length, at, 'Identifiants de nœuds répétés.');
        const key = entry.subjectId + ':' + norm(entry.title);
        if (mapTitles.has(key)) warnings.push(at + ' — titre déjà présent dans le catalogue de cartes.');
        mapTitles.add(key);
      }
      break;
    }
    case 'exercise':
      check(text(entry.prompt) && text(entry.answer) && list(entry.solution, text, 1, 40) &&
        list(entry.hints, hint => record(hint) && text(hint.text), 0, 10) &&
        Number.isInteger(entry.difficulty) && entry.difficulty >= 1 && entry.difficulty <= 5, at, 'Énoncé, réponse, correction, niveau et indices requis.');
      check(['qcm', 'saisie', 'vrai-faux', 'calcul'].includes(entry.format), at, 'Format de question inconnu.');
      if (['qcm', 'vrai-faux'].includes(entry.format)) {
        const valid = list(entry.choices, text, 2, entry.format === 'vrai-faux' ? 2 : 12);
        check(valid && entry.choices.includes(entry.answer) && new Set(entry.choices.map(norm)).size === entry.choices.length, at, 'Choix distincts et réponse parmi les choix requis.');
      }
      if (entry.latex !== undefined) check(text(entry.latex), at, 'LaTeX invalide.');
      if (entry.alternatives !== undefined) check(list(entry.alternatives, text, 0, 20), at, 'Variantes de réponse invalides.');
      if (text(entry.prompt) && questions.has(norm(entry.prompt))) warnings.push(at + ' — énoncé déjà présent dans la banque de quiz.');
      break;
    case 'session':
      check(['express', 'standard', 'approfondi', 'adaptatif'].includes(entry.mode) &&
        Number.isInteger(entry.minutes) && entry.minutes > 0 && entry.minutes <= 180 &&
        list(entry.objectives, text, 1, 30), at, 'Durée, mode ou objectifs invalides.');
      if (check(list(entry.steps, step => record(step) && id(step.id), 1, 100), at, 'Étapes requises.')) {
        check(new Set(entry.steps.map(step => step.id)).size === entry.steps.length, at, 'Identifiants d’étapes répétés.');
        for (const step of entry.steps) {
          const ref = step.kind === 'exercise' ? step.exerciseId : step.labId;
          if (step.kind === 'lesson') check(text(step.title) && text(step.text) && (step.latex === undefined || text(step.latex)), at, 'Étape de cours invalide.');
          else if (['exercise', 'lab'].includes(step.kind)) check(id(ref) && (allEntries.get(ref)?.kind === step.kind || (step.kind === 'exercise' && questionIds.has(ref))), at, 'Référence introuvable ou de type incorrect : ' + String(ref).slice(0, 120));
          else check(false, at, 'Type d’étape inconnu.');
        }
      }
      break;
    case 'notes':
      check(Number.isInteger(entry.storageVersion) && entry.storageVersion > 0 && list(entry.input, value => ['pencil', 'touch', 'mouse', 'keyboard'].includes(value), 1, 4), at, 'Version de stockage ou modes de saisie invalides.');
      break;
    case 'math':
      check(list(entry.tools, value => ['calculator', 'graph', 'geometry', 'vectors', 'statistics'].includes(value), 1, 5), at, 'Outils mathématiques inconnus.');
  }

  let fingerprint;
  if (entry.kind === 'exercise' && text(entry.prompt)) fingerprint = 'exercise:' + norm(entry.prompt);
  if (entry.kind === 'mind-map' && list(entry.branches, b => nodeShape(b) && (b.children === undefined || list(b.children, nodeShape)), 1)) {
    fingerprint = 'map:' + JSON.stringify(entry.branches.flatMap(b => [norm(b.label), norm(b.definition), ...(b.children ?? []).flatMap(node => [norm(node.label), norm(node.definition)])]));
  }
  if (fingerprint) {
    if (fingerprints.has(fingerprint)) warnings.push(at + ' — contenu identique à ' + fingerprints.get(fingerprint));
    else fingerprints.set(fingerprint, at);
  }
}

for (const path of process.argv.slice(2)) {
  try {
    const { file, manifest } = await loadManifest(path);
    const at = relative(incoming, file);
    if (!check(record(manifest) && manifest.formatVersion === ARENA_FORMAT && CONTRIBUTIONS.includes(manifest.contribution) && slug(manifest.lotId), at, 'Entête ou version de manifeste inconnue.')) continue;
    check(!lotIds.has(manifest.lotId), at, 'Identifiant de lot répété.');
    lotIds.add(manifest.lotId);
    check(list(manifest.dependencies, dep => record(dep) && text(dep.name) && text(dep.version) && text(dep.license) && text(dep.reason), 0, 50), at, 'Déclarer le nom, la version, la licence et le besoin pour chaque dépendance.');
    const components = new Set();
    if (check(list(manifest.components, c => record(c) && id(c.id) && typeof c.file === 'string' && /\.tsx$/.test(c.file), 0, 200), at, 'Liste de composants TSX invalide.')) {
      for (const component of manifest.components) {
        check(!componentIds.has(component.id), at, 'Composant déclaré deux fois.');
        componentIds.add(component.id);
        components.add(component.id);
        try { await safeFile(dirname(file), component.file); } catch { check(false, at, 'Entrée TSX absente ou chemin non autorisé.'); }
      }
    }
    if (!check(list(manifest.entries, entry => record(entry) && entry.kind === manifest.contribution && id(entry.id) && entry.id.startsWith('arena:' + manifest.contribution + ':') && text(entry.title), 1, 1500), at, 'Type, identifiant ou titre invalide dans entries.')) continue;
    for (const entry of manifest.entries) {
      check(!archiveIds.has(entry.id) && !questionIds.has(entry.id) && !allEntries.has(entry.id), at + ':' + entry.id, 'Collision d’identifiant.');
      allEntries.set(entry.id, entry);
    }
    manifests.push({ at, manifest, components });
  } catch (error) {
    issues.push('Manifeste illisible — ' + error.message);
  }
}

if (process.argv.length < 3) issues.push('Fournis un ou plusieurs chemins incoming/<lot>/manifest.json.');
for (const { at, manifest, components } of manifests) {
  for (const entry of manifest.entries) checkEntry(entry, at + ':' + entry.id, components);
}
console.log(JSON.stringify({ lots: manifests.length, ressources: allEntries.size, erreurs: issues, revue: warnings }, null, 2));
process.exitCode = issues.length ? 1 : 0;
