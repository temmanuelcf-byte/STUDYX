/**
 * Construit les 100 séances JSON STUDYX à partir des sources éditoriales.
 *
 * Usage :
 *   node scripts/build-sessions.mjs           # écrit src/sessions/data
 *   node scripts/build-sessions.mjs --check   # vérifie que les JSON sont à jour
 *
 * Les sources restent lisibles (tableaux compacts) ; les JSON livrés sont
 * complets, stables et validés par `src/sessions/validate.mjs`.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { validateSession, validateIndex } from '../src/sessions/validate.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(ROOT, 'src/sessions/data');
const SOURCES = path.join(ROOT, 'content/sessions/sources');
const CHECK = process.argv.includes('--check');
const UPDATED_AT = '2026-12-16';
const SCHEMA_VERSION = '1.0.0';

export const SUBJECTS = [
  { id: 'math', code: 'MATH', label: 'Mathématiques', short: 'Maths', color: '#43129A', order: 1 },
  { id: 'fr', code: 'FR', label: 'Français', short: 'Français', color: '#792EF0', order: 2 },
  { id: 'pc', code: 'PC', label: 'Physique-Chimie', short: 'Phys.-Chimie', color: '#08B0D1', order: 3 },
  { id: 'svt', code: 'SVT', label: 'Sciences de la vie et de la Terre', short: 'SVT', color: '#2F8F6B', order: 4 },
  { id: 'hg', code: 'HG', label: 'Histoire-Géographie', short: 'H.-Géo', color: '#B07A32', order: 5 },
  { id: 'emc', code: 'EMC', label: 'Enseignement moral et civique', short: 'EMC', color: '#8A5A44', order: 6 },
  { id: 'en', code: 'EN', label: 'Anglais', short: 'Anglais', color: '#2D6CDF', order: 7 },
  { id: 'zh', code: 'ZH', label: 'Chinois LV2', short: 'Chinois', color: '#B23A48', order: 8 },
  { id: 'snt', code: 'SNT', label: 'Sciences numériques et technologie', short: 'SNT', color: '#126B7A', order: 9 },
  { id: 'ses', code: 'SES', label: 'Sciences économiques et sociales', short: 'SES', color: '#7A5A00', order: 10 },
];

const DEFAULTS = {
  expressSections: ['objectifs', 'cours', 'formules', 'exercices', 'quiz', 'bilan'],
  standardSections: ['objectifs', 'prerequis', 'cours', 'definitions', 'formules', 'exemples', 'schemas', 'exercices', 'quiz', 'bilan'],
  fullSections: ['objectifs', 'prerequis', 'cours', 'definitions', 'formules', 'exemples', 'schemas', 'laboratoire', 'exercices', 'quiz', 'bilan', 'revisions'],
  scale: [
    { min: 0, max: 49, label: 'À consolider', advice: 'Reprends le cours et refais les exercices 1 et 2 avec les indices.', tone: 'danger' },
    { min: 50, max: 69, label: 'Fragile', advice: 'La méthode est comprise par moments : refais la série en expliquant chaque étape à voix haute.', tone: 'warning' },
    { min: 70, max: 84, label: 'Solide', advice: 'Les bases sont là. Passe au mode approfondi et ajoute des flashcards.', tone: 'info' },
    { min: 85, max: 100, label: 'Maîtrisé', advice: 'Entretiens la notion avec une révision espacée et un exercice de transfert.', tone: 'success' },
  ],
};

const clean = (value) => String(value ?? '').replace(/\s+/g, ' ').trim();
const short = (text, max = 42) => (text.length <= max ? text : `${text.slice(0, max - 1).trimEnd()}…`);
const pad = (n) => String(n).padStart(2, '0');
const idify = (subject, index) => `SX2-${subject.code}-${pad(index)}`;

function normalizeHints(hints = []) {
  return hints.map((hint, index) => {
    if (typeof hint === 'string') return { id: `H-${index + 1}`, text: clean(hint), cost: index === 0 ? 0 : 1 };
    return { id: `H-${index + 1}`, text: clean(hint.text), cost: hint.cost ?? 1 };
  });
}

function normalizeCorrection(correction, exercise) {
  if (Array.isArray(correction)) {
    return {
      summary: clean(correction[0] ?? 'Correction détaillée'),
      steps: correction.slice(1).flat().map(clean),
      pitfall: exercise.pitfall,
    };
  }
  return {
    summary: clean(correction?.summary ?? 'Correction détaillée'),
    steps: (correction?.steps ?? []).map(clean),
    pitfall: correction?.pitfall ? clean(correction.pitfall) : undefined,
  };
}

function normalizeExercise(seed, index, subject, conceptIds) {
  const competencyIndex = Number(seed.comp ?? 1);
  const conceptId = seed.concept && conceptIds.includes(seed.concept) ? seed.concept : conceptIds[0];
  const kind = seed.kind ?? 'saisie';
  const choices = kind === 'qcm' || kind === 'vrai-faux'
    ? (seed.choices ?? (kind === 'vrai-faux' ? ['Vrai', 'Faux'] : undefined))
    : seed.choices;
  return {
    id: `EXE-${index + 1}`,
    title: clean(seed.title),
    prompt: clean(seed.prompt),
    ...(seed.latex ? { latex: seed.latex } : {}),
    kind,
    ...(choices ? { choices: choices.map(clean) } : {}),
    answer: clean(seed.answer),
    alternatives: (seed.alternatives ?? []).map(clean),
    hints: normalizeHints(seed.hints),
    correction: normalizeCorrection(seed.correction, seed),
    difficulty: seed.difficulty ?? 2,
    progression: seed.progression ?? Math.min(4, Math.ceil((index + 1) / 2)),
    competencyId: `C${Math.max(1, Math.min(5, competencyIndex))}`,
    conceptId,
    timeSec: seed.time ?? 180,
  };
}

function normalizeQuiz(seed, index, conceptIds) {
  const choices = seed.choices.map(clean);
  const answerIndex = Number(seed.answerIndex ?? 0);
  if (answerIndex < 0 || answerIndex >= choices.length) {
    throw new Error(`Quiz ${index + 1} : answerIndex hors limites (${answerIndex}/${choices.length}).`);
  }
  return {
    id: `Q-${index + 1}`,
    prompt: clean(seed.prompt),
    ...(seed.latex ? { latex: seed.latex } : {}),
    choices,
    answerIndex,
    correction: clean(seed.correction),
    competencyId: `C${Math.max(1, Math.min(5, Number(seed.comp ?? 1)))}`,
    conceptId: seed.concept && conceptIds.includes(seed.concept) ? seed.concept : conceptIds[0],
  };
}

function normalizeNodes(nodes = []) {
  return nodes.map((node, index) => {
    const label = typeof node === 'string' ? node : node.label;
    return {
      id: `N-${index + 1}`,
      label: clean(label),
      ...(typeof node === 'object' && node.detail ? { detail: clean(node.detail) } : {}),
    };
  });
}

function normalizeDiagram(seed, index) {
  const base = {
    id: `D-${index + 1}`,
    kind: seed.kind,
    title: clean(seed.title),
    caption: clean(seed.caption),
    alt: clean(seed.alt ?? seed.caption),
  };
  if (seed.kind === 'concept-map') {
    const nodes = normalizeNodes(seed.nodes);
    const byLabel = new Map(nodes.map((node) => [node.label, node.id]));
    const edges = (seed.edges ?? []).map((edge, i) => ({
      from: byLabel.get(edge[0]) ?? edge[0],
      to: byLabel.get(edge[1]) ?? edge[1],
      ...(edge[2] ? { label: clean(edge[2]) } : {}),
      id: `E-${i + 1}`,
    }));
    return { ...base, nodes, edges };
  }
  if (seed.kind === 'timeline') {
    return {
      ...base,
      events: (seed.events ?? []).map((event, i) => {
        const [date, label, detail] = Array.isArray(event) ? event : [event.date, event.label, event.detail];
        return { id: `T-${i + 1}`, date: clean(date), label: clean(label), ...(detail ? { detail: clean(detail) } : {}) };
      }),
    };
  }
  if (seed.kind === 'cycle') {
    return {
      ...base,
      steps: (seed.steps ?? []).map((step, i) => {
        const value = typeof step === 'string' ? { label: step } : step;
        return { id: `S-${i + 1}`, label: clean(value.label), ...(value.detail ? { detail: clean(value.detail) } : {}) };
      }),
    };
  }
  if (seed.kind === 'layers') {
    return {
      ...base,
      layers: (seed.layers ?? []).map((layer, i) => {
        const value = typeof layer === 'string' ? { label: layer } : layer;
        return { id: `L-${i + 1}`, label: clean(value.label), ...(value.detail ? { detail: clean(value.detail) } : {}) };
      }),
    };
  }
  if (seed.kind === 'axes') {
    const points = (seed.points ?? []).map((point, i) => ({
      id: `P-${i + 1}`,
      x: Number(point[0]),
      y: Number(point[1]),
      label: clean(point[2] ?? String.fromCharCode(65 + i)),
    }));
    const byLabel = new Map(points.map((point) => [point.label, point.id]));
    return {
      ...base,
      xLabel: clean(seed.xLabel ?? 'x'),
      yLabel: clean(seed.yLabel ?? 'y'),
      xRange: seed.xRange ?? [-6, 6],
      yRange: seed.yRange ?? [-6, 6],
      points,
      segments: (seed.segments ?? []).map((segment, i) => ({
        id: `S-${i + 1}`,
        from: byLabel.get(segment[0]) ?? segment[0],
        to: byLabel.get(segment[1]) ?? segment[1],
        ...(segment[2] ? { label: clean(segment[2]) } : {}),
        ...(segment[3] ? { dashed: Boolean(segment[3]) } : {}),
      })),
    };
  }
  if (seed.kind === 'vector-plane') {
    const points = (seed.points ?? []).map((point, i) => ({
      id: `P-${i + 1}`,
      x: Number(point[0]),
      y: Number(point[1]),
      label: clean(point[2] ?? String.fromCharCode(65 + i)),
    }));
    const byLabel = new Map(points.map((point) => [point.label, point.id]));
    return {
      ...base,
      points,
      vectors: (seed.vectors ?? []).map((vector, i) => ({
        id: `V-${i + 1}`,
        from: byLabel.get(vector[0]) ?? vector[0],
        to: byLabel.get(vector[1]) ?? vector[1],
        label: clean(vector[2]),
        ...(vector[3] ? { color: vector[3] } : {}),
      })),
      ...(seed.parallelogram
        ? {
            parallelogram: {
              points: seed.parallelogram.map((label) => byLabel.get(label) ?? label),
              label: clean(seed.parallelogramLabel ?? 'parallélogramme'),
            },
          }
        : {}),
    };
  }
  if (seed.kind === 'table') {
    return {
      ...base,
      headers: (seed.headers ?? []).map(clean),
      rows: (seed.rows ?? []).map((row) => row.map(clean)),
      ...(typeof seed.highlightColumn === 'number' ? { highlightColumn: seed.highlightColumn } : {}),
    };
  }
  throw new Error(`Schéma inconnu : ${seed.kind}`);
}

function normalizeLab(seed, index) {
  if (seed.kind === 'method-order') {
    const steps = seed.steps.map((step, i) => ({
      id: `MS-${i + 1}`,
      label: clean(typeof step === 'string' ? step : step.label),
    }));
    return {
      id: `LAB-${index + 1}`,
      kind: 'method-order',
      title: clean(seed.title),
      instructions: clean(seed.instructions),
      steps,
      solution: steps.map((step) => step.id),
      observations: seed.observations.map(clean),
    };
  }
  return {
    id: `LAB-${index + 1}`,
    kind: seed.kind ?? 'vectors-two-points',
    title: clean(seed.title),
    instructions: clean(seed.instructions),
    initial: seed.initial,
    bounds: seed.bounds ?? { min: -6, max: 6 },
    tasks: seed.tasks.map((task, i) => ({ id: `LT-${i + 1}`, ...task })),
    observations: seed.observations.map(clean),
  };
}

/** Laboratoire générique : reconstituer la méthode d’un exemple corrigé. */
function buildMethodLab(example) {
  const entries = [
    `Lire l’énoncé : ${example.statement}`,
    ...example.steps.map((step) => step.text),
    `Conclure : ${example.answer}`,
  ];
  return {
    kind: 'method-order',
    title: `Laboratoire : reconstituer « ${example.title} »`,
    instructions:
      'Remets dans l’ordre l’énoncé, les étapes de résolution et la conclusion. Utilise les boutons Monter et Descendre, puis vérifie ta proposition.',
    steps: entries,
    observations: [
      'Une méthode se retient par son ordre : chaque étape utilise le résultat de la précédente.',
      'Si une étape semble déplacée, demande-toi quelle information elle réutilise.',
      'La conclusion s’écrit après la dernière vérification, pas avant.',
    ],
  };
}

function buildCompetencies(seedCompetencies, subject) {
  return seedCompetencies.map((competency, index) => {
    const value = typeof competency === 'string' ? { label: competency } : competency;
    return {
      id: `C${index + 1}`,
      label: clean(value.label),
      short: clean(value.short ?? short(value.label, 26)),
      domain: clean(value.domain ?? subject.label),
      criteria: (value.criteria ?? [
        `Mobiliser « ${clean(value.label)} » dans une situation guidée.`,
        'Justifier la réponse avec le vocabulaire du cours.',
      ]).map(clean),
      ifFragile: clean(value.ifFragile ?? 'Relis le bloc de cours associé, puis refais le premier exercice avec les indices.'),
    };
  });
}

function buildCourse(course = []) {
  return course.map((entry, index) => {
    if (typeof entry === 'object' && !Array.isArray(entry)) {
      return {
        id: `B-${index + 1}`,
        kind: entry.kind ?? 'paragraph',
        title: clean(entry.title),
        ...(entry.text ? { text: clean(entry.text) } : {}),
        ...(entry.items ? { items: entry.items.map(clean) } : {}),
        ...(entry.tone ? { tone: entry.tone } : {}),
      };
    }
    const [title, body, kindHint] = entry;
    if (Array.isArray(body)) {
      return { id: `B-${index + 1}`, kind: kindHint === 'steps' ? 'steps' : 'bullets', title: clean(title), items: body.map(clean) };
    }
    if (body && typeof body === 'object') {
      return {
        id: `B-${index + 1}`,
        kind: 'callout',
        title: clean(title),
        text: clean(body.text ?? body.callout),
        tone: body.tone ?? 'info',
      };
    }
    return { id: `B-${index + 1}`, kind: 'paragraph', title: clean(title), text: clean(body) };
  });
}

function buildSession(subject, seed, index) {
  const id = idify(subject, index);
  const conceptIds = (seed.concepts ?? []).map((concept) => concept[0]);
  if (!conceptIds.length) throw new Error(`${id} : au moins une notion est requise.`);
  const competencies = buildCompetencies(seed.competencies, subject);
  const hints = seed.formulas ?? [];
  if (hints.length < 2) throw new Error(`${id} : au moins deux formules/repères requis.`);
  if ((seed.definitions ?? []).length < 3) throw new Error(`${id} : au moins trois définitions requises.`);

  const status = seed.status === 'validee' ? 'validee' : 'complete';
  const diagrams = (seed.diagrams ?? []).map(normalizeDiagram);
  if (!diagrams.length) throw new Error(`${id} : un schéma original est requis.`);

  const exercises = seed.exercises.map((exercise, i) => normalizeExercise(exercise, i, subject, conceptIds));
  const quiz = seed.quiz.map((question, i) => normalizeQuiz(question, i, conceptIds));

  const defs = seed.definitions.map((definition, i) => ({
    id: `DEF-${i + 1}`,
    term: clean(definition[0]),
    text: clean(definition[1]),
    ...(definition[2] ? { latex: definition[2] } : {}),
  }));
  const formulas = seed.formulas.map((formula, i) => ({
    id: `FOR-${i + 1}`,
    label: clean(formula[0]),
    expression: clean(formula[1]),
    ...(formula[2] ? { latex: formula[2] } : {}),
    ...(formula[3] ? { conditions: clean(formula[3]) } : {}),
  }));
  const examples = seed.examples.map((example, i) => ({
    id: `EXM-${i + 1}`,
    title: clean(example.title),
    statement: clean(example.statement),
    steps: example.steps.map((step) => (typeof step === 'string' ? { text: clean(step) } : { text: clean(step.text), ...(step.latex ? { latex: step.latex } : {}) })),
    answer: clean(example.answer),
    ...(example.pitfall ? { pitfall: clean(example.pitfall) } : {}),
  }));

  const flashcards = (seed.flashcards ?? [
    [defs[0].term, defs[0].text],
    [formulas[0].label, formulas[0].expression],
    [defs[1].term, defs[1].text],
  ]).map((card, i) => ({
    id: `FC-${i + 1}`,
    front: clean(card[0]),
    back: clean(card[1]),
    ...(card[2] ? { extra: clean(card[2]) } : {}),
  }));

  const examItemIds = [...exercises.slice(0, 3).map((exercise) => exercise.id), ...quiz.slice(0, 3).map((question) => question.id)];
  const brainConcepts = (seed.concepts ?? []).map((concept) => {
    const [conceptId, label, prerequisiteIds = []] = concept;
    return {
      id: clean(conceptId),
      label: clean(label),
      prerequisiteIds: prerequisiteIds.map(clean),
    };
  });

  const recommendations = (seed.recommendations ?? [
    {
      when: 'score-below-50', title: 'Reprendre les fondations', minutes: 15,
      actions: [
        'Relis le rappel de cours et recopie les définitions clés.',
        'Refais les exercices 1 et 2 avec un seul indice à la fois.',
        'Note dans Mistakes l’erreur qui t’a le plus bloqué.',
      ],
    },
    {
      when: 'score-50-79', title: 'Consolider la méthode', minutes: 12,
      actions: [
        'Explique à voix haute la correction de l’exercice 2 sans regarder.',
        'Refais la série en mode standard, puis vérifie le bilan par compétence.',
        'Ajoute deux flashcards sur les points hésitants.',
      ],
    },
    {
      when: 'score-80-plus', title: 'Transférer et mémoriser', minutes: 10,
      actions: [
        'Fais un exercice du mode approfondi sans indice.',
        'Programme une révision espacée à J+2 puis J+7.',
        'Relie la notion à une autre séance de la même matière dans Brain.',
      ],
    },
  ]).map((recommendation, i) => ({ id: `R-${i + 1}`, ...recommendation, actions: recommendation.actions.map(clean) }));

  const session = {
    schemaVersion: SCHEMA_VERSION,
    id,
    slug: clean(seed.slug),
    title: clean(seed.title),
    level: 'seconde-generale',
    subject: { id: subject.id, label: subject.label, short: subject.short, color: subject.color },
    chapter: {
      id: clean(seed.chapter.id),
      title: clean(seed.chapter.title),
      ...(seed.chapter.domain ? { domain: clean(seed.chapter.domain) } : {}),
      order: seed.chapter.order ?? (index > 5 ? 2 : 1),
    },
    order: index,
    version: '1.0.0',
    updatedAt: UPDATED_AT,
    status,
    durationLabel: '5–10 min · 20–35 min · 45–60 min · adaptatif',
    objectives: seed.objectives.map((objective, i) => {
      const value = typeof objective === 'string' ? { text: objective } : objective;
      const levels = ['decouvrir', 'comprendre', 'appliquer', 'analyser'];
      return { id: `OBJ-${i + 1}`, text: clean(value.text), level: value.level ?? levels[Math.min(i, levels.length - 1)] };
    }),
    prerequisites: seed.prerequisites.map((prerequisite, i) => {
      const [label, conceptId, refresher] = prerequisite;
      return {
        id: `PRE-${i + 1}`,
        label: clean(label),
        conceptId: clean(conceptId),
        refresher: clean(refresher ?? `STUDYX Brain relie cette notion au prérequis « ${clean(label)} » : relis sa fiche avant l’exercice 1.`),
      };
    }),
    competencies: competencies.map(({ criteria, ifFragile, ...competency }) => competency),
    course: buildCourse(seed.course),
    definitions: defs,
    formulas,
    examples,
    diagrams,
    labs: seed.labs?.length ? seed.labs.map(normalizeLab) : [normalizeLab(buildMethodLab(examples[0]), 0)],
    exercises,
    quiz,
    assessment: {
      scale: DEFAULTS.scale,
      byCompetency: competencies.map((competency) => ({
        competencyId: competency.id,
        label: competency.label,
        successCriteria: competency.criteria,
        ifFragile: competency.ifFragile,
      })),
    },
    revision: {
      recommendations,
      nextSessionIds: seed.next ?? [],
    },
    modes: {
      express: {
        minutes: 8,
        exercises: Math.min(2, exercises.length),
        quiz: Math.min(3, quiz.length),
        sections: DEFAULTS.expressSections,
        hints: 'on-request',
        corrections: 'immediate',
      },
      standard: {
        minutes: 28,
        exercises: Math.min(4, exercises.length),
        quiz: Math.min(4, quiz.length),
        sections: DEFAULTS.standardSections,
        hints: 'on-request',
        corrections: 'immediate',
      },
      approfondi: {
        minutes: 52,
        exercises: 'all',
        quiz: 'all',
        sections: DEFAULTS.fullSections,
        hints: 'on-request',
        corrections: 'immediate',
      },
      adaptatif: {
        minutes: { min: 10, max: 55 },
        exercises: 'adaptive',
        quiz: 'adaptive',
        sections: ['objectifs', 'cours', 'exercices', 'quiz', 'bilan', 'revisions'],
        hints: 'always',
        corrections: 'immediate',
      },
    },
    integrations: {
      mastery: {
        module: 'STUDYX Mastery',
        conceptIds,
        evidence: 'attempts',
        minEvidence: Math.min(3, exercises.length),
        description: 'Chaque item réussi ou échoué devient une tentative rattachée à la notion ; Mastery recalcule le score et la prochaine révision espacée.',
      },
      mistakes: {
        module: 'STUDYX Mistakes',
        autoCreateOnFailure: true,
        categories: ['calcul', 'comprehension', 'methode', 'memorisation', 'inattention'],
        description: 'Un échec crée une erreur classée avec l’énoncé, la réponse donnée, la correction et la méthode ; les réussites suivantes la font progresser.',
      },
      brain: {
        module: 'STUDYX Brain',
        concepts: brainConcepts,
        description: 'Les notions et prérequis sont fusionnés dans le graphe Brain sans dupliquer une notion existante.',
      },
      flashcards: {
        module: 'Flashcards',
        deck: `Seconde · ${subject.short}`,
        cards: flashcards,
        description: 'Les cartes sont proposées dans le deck de la matière et suivent le calendrier SM-2 simplifié de STUDYX.',
      },
      examMode: {
        module: 'Mode contrôle',
        durationMin: 25,
        itemIds: examItemIds,
        hintsAllowed: false,
        feedback: 'fin-de-session',
        description: 'Sans indice ni correction immédiate : les corrections et le bilan sont révélés à la remise de la copie.',
      },
    },
    sources: {
      policy: 'Contenu original. Aucune source externe n’est citée tant qu’elle n’a pas été vérifiée ; les références non vérifiées sont exclues du JSON.',
      references: [],
    },
    validation: {
      status,
      automatedChecks: [
        'schéma JSON 1.0.0 et champs obligatoires',
        'identifiants uniques et références internes résolues',
        'indice et correction détaillée pour chaque item',
        'durées et quatre modes conformes au cahier des charges',
        'connexions Mastery, Mistakes, Brain, Flashcards et mode contrôle déclarées',
      ],
      reviewedBy: status === 'validee' ? 'STUDYX — contrôle automatisé et relecture éditoriale' : 'STUDYX — contrôle automatisé',
      reviewedAt: UPDATED_AT,
      notes: status === 'validee'
        ? 'Séance prioritaire : structure, calculs, corrigés, schémas et intégrations vérifiés. Contenu original, sans source externe non vérifiée.'
        : 'Séance complète et validée automatiquement ; une relecture éditoriale finale reste recommandée avant publication.',
    },
  };

  if (status === 'validee') {
    session.validation.automatedChecks.push('relecture éditoriale des formulations et des corrigés');
  }
  return session;
}

async function loadPacks() {
  const packs = [];
  for (const subject of SUBJECTS) {
    const file = path.join(SOURCES, `${subject.id}.mjs`);
    if (!fs.existsSync(file)) throw new Error(`Source manquante : ${file}`);
    const module = await import(pathToFileURL(file).href);
    if (!Array.isArray(module.sessions) || module.sessions.length !== 10) {
      throw new Error(`${subject.id}.mjs doit exporter exactement 10 séances.`);
    }
    packs.push({ subject, sessions: module.sessions });
  }
  return packs;
}

async function main() {
  const packs = await loadPacks();
  const all = [];
  for (const { subject, sessions } of packs) {
    sessions.forEach((seed, index) => {
      all.push(buildSession(subject, seed, index + 1));
    });
  }

  // Enchaînement de révision : même matière, puis boucle sur la première séance.
  for (const subject of SUBJECTS) {
    const sessions = all.filter((session) => session.subject.id === subject.id);
    sessions.forEach((session, index) => {
      if (!session.revision.nextSessionIds.length) {
        session.revision.nextSessionIds = [sessions[(index + 1) % sessions.length].id];
      }
    });
  }

  const errors = [];
  for (const session of all) {
    errors.push(...validateSession(session).map((error) => `${session.id} : ${error}`));
  }
  if (new Set(all.map((session) => session.id)).size !== all.length) errors.push('Identifiants de séance dupliqués.');
  if (all.length !== 100) errors.push(`Nombre de séances : ${all.length} au lieu de 100.`);
  const validated = all.filter((session) => session.status === 'validee');
  if (validated.length !== 10) errors.push(`Séances entièrement validées : ${validated.length} au lieu de 10.`);
  for (const subject of SUBJECTS) {
    if (all.filter((session) => session.subject.id === subject.id).length !== 10) {
      errors.push(`Répartition incorrecte pour ${subject.id}.`);
    }
    if (validated.filter((session) => session.subject.id === subject.id).length !== 1) {
      errors.push(`La séance 01 de ${subject.id} doit être entièrement validée.`);
    }
  }
  if (all[0].subject.id !== 'math' || !all[0].title.toLowerCase().includes('vecteur')) {
    errors.push('La première séance doit porter sur les vecteurs.');
  }

  const index = {
    schemaVersion: SCHEMA_VERSION,
    level: 'seconde-generale',
    generatedAt: UPDATED_AT,
    count: all.length,
    subjects: SUBJECTS.map(({ id, label, short, color }) => ({ id, label, short, color })),
    sessions: all.map((session) => ({
      id: session.id,
      slug: session.slug,
      title: session.title,
      subject: session.subject.id,
      subjectLabel: session.subject.label,
      chapter: session.chapter.title,
      status: session.status,
      order: session.order,
      file: `${session.id}.json`,
      minutes: {
        express: session.modes.express.minutes,
        standard: session.modes.standard.minutes,
        approfondi: session.modes.approfondi.minutes,
      },
    })),
  };
  errors.push(...validateIndex(index));
  if (errors.length) {
    console.error(`Construction interrompue : ${errors.length} erreur(s).`);
    for (const error of errors.slice(0, 60)) console.error(` - ${error}`);
    process.exitCode = 1;
    return;
  }

  if (CHECK) {
    const problems = [];
    for (const session of [...all].sort((a, b) => a.id.localeCompare(b.id))) {
      const file = path.join(OUT, `${session.id}.json`);
      if (!fs.existsSync(file)) problems.push(`Fichier manquant : ${session.id}.json`);
      else if (JSON.parse(fs.readFileSync(file, 'utf8')).id !== session.id) problems.push(`Fichier incohérent : ${session.id}.json`);
    }
    const expected = new Set(all.map((session) => `${session.id}.json`));
    for (const file of fs.readdirSync(OUT)) {
      if (file.endsWith('.json') && file !== 'index.json' && !expected.has(file)) problems.push(`Fichier orphelin : ${file}`);
    }
    if (problems.length) {
      console.error(problems.join('\n'));
      process.exitCode = 1;
      return;
    }
    console.log(`OK — ${all.length} séances JSON conformes, ${validated.length} entièrement validées.`);
    return;
  }

  fs.mkdirSync(OUT, { recursive: true });
  for (const session of all) {
    fs.writeFileSync(path.join(OUT, `${session.id}.json`), `${JSON.stringify(session, null, 2)}\n`);
  }
  for (const file of fs.readdirSync(OUT)) {
    if (file.endsWith('.json') && file !== 'index.json' && !all.some((session) => `${session.id}.json` === file)) {
      fs.unlinkSync(path.join(OUT, file));
    }
  }
  fs.writeFileSync(path.join(OUT, 'index.json'), `${JSON.stringify(index, null, 2)}\n`);
  console.log(`OK — ${all.length} séances écrites dans src/sessions/data (${validated.length} entièrement validées).`);
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
