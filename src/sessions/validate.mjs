/**
 * Validation structurelle et sémantique des séances STUDYX.
 * Aucune dépendance externe : le même module est utilisé par le constructeur,
 * les tests Node et un éventuel contrôle d’intégration continue.
 */

export const SUBJECT_IDS = ['math', 'fr', 'pc', 'svt', 'hg', 'emc', 'en', 'zh', 'snt', 'ses'];
const STATUSES = ['validee', 'complete'];
const COMPETENCY_IDS = ['C1', 'C2', 'C3', 'C4', 'C5'];
const SECTION_IDS = ['objectifs', 'prerequis', 'cours', 'definitions', 'formules', 'exemples', 'schemas', 'laboratoire', 'exercices', 'quiz', 'bilan', 'revisions'];
const KINDS = ['qcm', 'saisie', 'vrai-faux', 'calcul', 'redaction'];
const DIAGRAM_KINDS = ['concept-map', 'timeline', 'cycle', 'layers', 'axes', 'vector-plane', 'table'];

const isObject = (value) => value !== null && typeof value === 'object' && !Array.isArray(value);
const isText = (value, min = 1) => typeof value === 'string' && value.trim().length >= min;
const isInt = (value, min = -Infinity, max = Infinity) => Number.isInteger(value) && value >= min && value <= max;
const isDate = (value) => typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value);

function uniqueIds(items, label, errors) {
  const seen = new Set();
  for (const item of items) {
    if (!isText(item?.id)) {
      errors.push(`${label} : identifiant manquant.`);
      continue;
    }
    if (seen.has(item.id)) errors.push(`${label} : identifiant dupliqué « ${item.id} ».`);
    seen.add(item.id);
  }
  return seen;
}

export function validateSession(session) {
  const errors = [];
  if (!isObject(session)) return ['La séance n’est pas un objet JSON.'];

  for (const key of [
    'schemaVersion', 'id', 'slug', 'title', 'level', 'subject', 'chapter', 'order', 'version',
    'updatedAt', 'status', 'durationLabel', 'objectives', 'prerequisites', 'competencies',
    'course', 'definitions', 'formulas', 'examples', 'diagrams', 'labs', 'exercises', 'quiz',
    'assessment', 'revision', 'modes', 'integrations', 'sources', 'validation',
  ]) {
    if (!(key in session)) errors.push(`Champ obligatoire absent : ${key}.`);
  }
  if (errors.length) return errors;

  if (session.schemaVersion !== '1.0.0') errors.push('schemaVersion doit valoir 1.0.0.');
  if (!/^SX2-[A-Z]{2,4}-\d{2}$/.test(session.id)) errors.push(`Identifiant de séance invalide : ${session.id}.`);
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(session.slug)) errors.push(`Slug invalide : ${session.slug}.`);
  if (!isText(session.title, 8)) errors.push('Titre trop court.');
  if (session.level !== 'seconde-generale') errors.push('Niveau attendu : seconde-generale.');
  if (!SUBJECT_IDS.includes(session.subject?.id)) errors.push(`Matière inconnue : ${session.subject?.id}.`);
  if (!/^#[0-9A-Fa-f]{6}$/.test(session.subject?.color ?? '')) errors.push('Couleur de matière invalide.');
  if (!isText(session.chapter?.id, 3) || !isText(session.chapter?.title, 3)) errors.push('Chapitre incomplet.');
  if (!isInt(session.order, 1, 10)) errors.push('order doit être compris entre 1 et 10.');
  if (session.version !== '1.0.0') errors.push('version doit valoir 1.0.0.');
  if (!isDate(session.updatedAt)) errors.push('updatedAt doit être une date AAAA-MM-JJ.');
  if (!STATUSES.includes(session.status)) errors.push('status invalide.');
  if (!/5.*10.*20.*35.*45.*60.*adapt/i.test(session.durationLabel)) errors.push('durationLabel doit annoncer les quatre modes.');
  if (!session.validation || session.validation.status !== session.status) errors.push('validation.status doit refléter session.status.');
  if (!Array.isArray(session.validation?.automatedChecks) || session.validation.automatedChecks.length < 3) errors.push('Trois contrôles automatisés minimum sont requis.');
  if (!isDate(session.validation?.reviewedAt)) errors.push('validation.reviewedAt invalide.');
  if (!isText(session.validation?.notes, 20)) errors.push('validation.notes trop courtes.');

  if (!Array.isArray(session.objectives) || session.objectives.length < 3) errors.push('Trois objectifs minimum.');
  uniqueIds(session.objectives ?? [], 'objectifs', errors);
  if ((session.objectives ?? []).some((objective) => !isText(objective.text, 10))) errors.push('Objectif trop court.');

  if (!Array.isArray(session.prerequisites) || session.prerequisites.length < 2) errors.push('Deux prérequis minimum.');
  uniqueIds(session.prerequisites ?? [], 'prérequis', errors);
  for (const prerequisite of session.prerequisites ?? []) {
    if (!isText(prerequisite.label, 5) || !isText(prerequisite.conceptId, 2) || !isText(prerequisite.refresher, 10)) {
      errors.push(`Prérequis incomplet : ${prerequisite.id}.`);
    }
  }

  if (!Array.isArray(session.competencies) || session.competencies.length < 2) errors.push('Deux compétences minimum.');
  const competencyIds = uniqueIds(session.competencies ?? [], 'compétences', errors);
  for (const competency of session.competencies ?? []) {
    if (!COMPETENCY_IDS.includes(competency.id)) errors.push(`Identifiant de compétence invalide : ${competency.id}.`);
    if (!isText(competency.label, 8) || !isText(competency.short, 3)) errors.push(`Compétence incomplète : ${competency.id}.`);
  }

  if (!Array.isArray(session.course) || session.course.length < 2) errors.push('Deux blocs de cours minimum.');
  uniqueIds(session.course ?? [], 'cours', errors);
  for (const block of session.course ?? []) {
    if (!['paragraph', 'bullets', 'callout', 'steps'].includes(block.kind)) errors.push(`Type de bloc inconnu : ${block.kind}.`);
    if (!isText(block.title, 3)) errors.push(`Bloc sans titre : ${block.id}.`);
    if (block.kind === 'paragraph' || block.kind === 'callout') {
      if (!isText(block.text, 15)) errors.push(`Bloc ${block.id} : texte trop court.`);
    } else if (!Array.isArray(block.items) || block.items.length < 2 || block.items.some((item) => !isText(item, 5))) {
      errors.push(`Bloc ${block.id} : deux items minimum.`);
    }
  }

  if (!Array.isArray(session.definitions) || session.definitions.length < 3) errors.push('Trois définitions minimum.');
  uniqueIds(session.definitions ?? [], 'définitions', errors);
  for (const definition of session.definitions ?? []) {
    if (!isText(definition.term, 1) || !isText(definition.text, 15)) errors.push(`Définition incomplète : ${definition.id}.`);
  }

  if (!Array.isArray(session.formulas) || session.formulas.length < 2) errors.push('Deux formules/repères minimum.');
  uniqueIds(session.formulas ?? [], 'formules', errors);
  for (const formula of session.formulas ?? []) {
    if (!isText(formula.label, 3) || !isText(formula.expression, 2)) errors.push(`Formule incomplète : ${formula.id}.`);
  }

  if (!Array.isArray(session.examples) || session.examples.length < 2) errors.push('Deux exemples corrigés minimum.');
  uniqueIds(session.examples ?? [], 'exemples', errors);
  for (const example of session.examples ?? []) {
    if (!isText(example.title, 5) || !isText(example.statement, 15) || !isText(example.answer, 2)) {
      errors.push(`Exemple incomplet : ${example.id}.`);
    }
    if (!Array.isArray(example.steps) || example.steps.length < 2) errors.push(`Exemple ${example.id} : deux étapes minimum.`);
  }

  if (!Array.isArray(session.diagrams) || session.diagrams.length < 1) errors.push('Un schéma original minimum.');
  uniqueIds(session.diagrams ?? [], 'schémas', errors);
  for (const diagram of session.diagrams ?? []) {
    if (!DIAGRAM_KINDS.includes(diagram.kind)) errors.push(`Schéma ${diagram.id} : type inconnu.`);
    if (!isText(diagram.alt, 10)) errors.push(`Schéma ${diagram.id} : texte alternatif requis.`);
    if (!isText(diagram.caption, 5)) errors.push(`Schéma ${diagram.id} : légende requise.`);
    if (diagram.kind === 'concept-map') {
      const nodeIds = uniqueIds(diagram.nodes ?? [], `schéma ${diagram.id}`, errors);
      for (const edge of diagram.edges ?? []) {
        if (!nodeIds.has(edge.from) || !nodeIds.has(edge.to)) errors.push(`Schéma ${diagram.id} : arête orpheline.`);
      }
    }
    if (['timeline', 'cycle', 'layers'].includes(diagram.kind)) {
      const key = diagram.kind === 'timeline' ? 'events' : diagram.kind === 'cycle' ? 'steps' : 'layers';
      if (!Array.isArray(diagram[key]) || diagram[key].length < 2) errors.push(`Schéma ${diagram.id} : deux éléments minimum.`);
    }
    if (diagram.kind === 'axes' || diagram.kind === 'vector-plane') {
      const pointIds = uniqueIds(diagram.points ?? [], `schéma ${diagram.id}`, errors);
      if ((diagram.points ?? []).length < 2) errors.push(`Schéma ${diagram.id} : deux points minimum.`);
      for (const vector of diagram.vectors ?? []) {
        if (!pointIds.has(vector.from) || !pointIds.has(vector.to)) errors.push(`Schéma ${diagram.id} : vecteur orphelin.`);
      }
      for (const segment of diagram.segments ?? []) {
        if (!pointIds.has(segment.from) || !pointIds.has(segment.to)) errors.push(`Schéma ${diagram.id} : segment orphelin.`);
      }
      if (diagram.parallelogram && diagram.parallelogram.points.some((id) => !pointIds.has(id))) {
        errors.push(`Schéma ${diagram.id} : parallélogramme orphelin.`);
      }
    }
    if (diagram.kind === 'table') {
      if (!Array.isArray(diagram.headers) || diagram.headers.length < 2) errors.push(`Schéma ${diagram.id} : en-têtes requis.`);
      if (!Array.isArray(diagram.rows) || diagram.rows.length < 2) errors.push(`Schéma ${diagram.id} : deux lignes minimum.`);
    }
  }

  const labIds = uniqueIds(session.labs ?? [], 'laboratoires', errors);
  if (!Array.isArray(session.labs) || session.labs.length < 1) errors.push('Un laboratoire interactif est requis.');
  for (const lab of session.labs ?? []) {
    if (!Array.isArray(lab.observations) || lab.observations.length < 1) errors.push(`Laboratoire ${lab.id} : observations requises.`);
    if (lab.kind === 'method-order') {
      const stepIds = uniqueIds(lab.steps ?? [], `étapes ${lab.id}`, errors);
      if (stepIds.size < 3) errors.push(`Laboratoire ${lab.id} : trois étapes minimum.`);
      if (!Array.isArray(lab.solution) || lab.solution.length !== stepIds.size || lab.solution.some((id) => !stepIds.has(id))) {
        errors.push(`Laboratoire ${lab.id} : solution incomplète.`);
      }
      for (const step of lab.steps ?? []) if (!isText(step.label, 3)) errors.push(`Laboratoire ${lab.id} : étape sans libellé.`);
      continue;
    }
    if (lab.kind !== 'vectors-two-points') errors.push(`Laboratoire ${lab.id} : type inconnu.`);
    if (!Array.isArray(lab.initial?.A) || lab.initial.A.length !== 2 || !Array.isArray(lab.initial?.B) || lab.initial.B.length !== 2) {
      errors.push(`Laboratoire ${lab.id} : coordonnées initiales A/B requises.`);
    }
    if (!isInt(lab.bounds?.min) || !isInt(lab.bounds?.max) || lab.bounds.min >= lab.bounds.max) errors.push(`Laboratoire ${lab.id} : bornes invalides.`);
    if (!Array.isArray(lab.tasks) || lab.tasks.length < 1) errors.push(`Laboratoire ${lab.id} : au moins une tâche.`);
    for (const task of lab.tasks ?? []) {
      if (!['ab-equals', 'norm-equals', 'collinear', 'perpendicular', 'area-equals'].includes(task.check)) {
        errors.push(`Laboratoire ${lab.id} : contrôle inconnu (${task.check}).`);
      }
      if (task.check === 'ab-equals' && (!Array.isArray(task.value) || task.value.length !== 2)) {
        errors.push(`Laboratoire ${lab.id} : coordonnées cibles requises.`);
      }
      if (task.check !== 'ab-equals' && typeof task.value !== 'number') {
        errors.push(`Laboratoire ${lab.id} : valeur numérique requise pour ${task.check}.`);
      }
    }
  }
  if (labIds.size > 2) errors.push('Deux laboratoires maximum par séance.');

  if (!Array.isArray(session.exercises) || session.exercises.length < 4) errors.push('Quatre exercices progressifs minimum.');
  if (!Array.isArray(session.quiz) || session.quiz.length < 4) errors.push('Quatre questions de quiz minimum.');
  const exerciseIds = uniqueIds(session.exercises ?? [], 'exercices', errors);
  const quizIds = uniqueIds(session.quiz ?? [], 'quiz', errors);
  for (const id of exerciseIds) if (quizIds.has(id)) errors.push(`Identifiant d’item dupliqué entre exercice et quiz : ${id}.`);

  const brainConceptIds = new Set((session.integrations?.brain?.concepts ?? []).map((concept) => concept.id));
  for (const exercise of session.exercises ?? []) {
    if (!isText(exercise.title, 5) || !isText(exercise.prompt, 15)) errors.push(`Exercice ${exercise.id} : énoncé incomplet.`);
    if (!KINDS.includes(exercise.kind)) errors.push(`Exercice ${exercise.id} : type inconnu.`);
    if (!isText(exercise.answer, 1)) errors.push(`Exercice ${exercise.id} : réponse absente.`);
    if (!COMPETENCY_IDS.includes(exercise.competencyId) || !competencyIds.has(exercise.competencyId)) errors.push(`Exercice ${exercise.id} : compétence inconnue.`);
    if (!isText(exercise.conceptId, 2) || !brainConceptIds.has(exercise.conceptId)) errors.push(`Exercice ${exercise.id} : notion absente du graphe Brain.`);
    if (!isInt(exercise.difficulty, 1, 5)) errors.push(`Exercice ${exercise.id} : difficulté hors 1–5.`);
    if (!isInt(exercise.progression, 1, 4)) errors.push(`Exercice ${exercise.id} : progression hors 1–4.`);
    if (!isInt(exercise.timeSec, 30, 900)) errors.push(`Exercice ${exercise.id} : durée hors 30–900 s.`);
    if (!Array.isArray(exercise.hints) || exercise.hints.length < 1) errors.push(`Exercice ${exercise.id} : indice requis.`);
    for (const hint of exercise.hints ?? []) {
      if (!isText(hint.text, 8) || ![0, 1, 2].includes(hint.cost)) errors.push(`Exercice ${exercise.id} : indice invalide.`);
    }
    if (!isText(exercise.correction?.summary, 5) || !Array.isArray(exercise.correction?.steps) || !exercise.correction.steps.length) {
      errors.push(`Exercice ${exercise.id} : correction détaillée requise.`);
    }
    if ((exercise.kind === 'qcm' || exercise.kind === 'vrai-faux')) {
      if (!Array.isArray(exercise.choices) || exercise.choices.length < 2) errors.push(`Exercice ${exercise.id} : choix requis.`);
      else if (!exercise.choices.some((choice) => choice.toLowerCase() === exercise.answer.toLowerCase())) {
        errors.push(`Exercice ${exercise.id} : la réponse ne correspond à aucun choix.`);
      }
    }
  }
  for (const question of session.quiz ?? []) {
    if (!isText(question.prompt, 10)) errors.push(`Quiz ${question.id} : énoncé trop court.`);
    if (!Array.isArray(question.choices) || question.choices.length < 2 || question.choices.length > 5) errors.push(`Quiz ${question.id} : 2 à 5 choix requis.`);
    if (!isInt(question.answerIndex, 0, (question.choices?.length ?? 1) - 1)) errors.push(`Quiz ${question.id} : answerIndex hors limites.`);
    if (!isText(question.correction, 10)) errors.push(`Quiz ${question.id} : correction requise.`);
    if (!COMPETENCY_IDS.includes(question.competencyId) || !competencyIds.has(question.competencyId)) errors.push(`Quiz ${question.id} : compétence inconnue.`);
    if (!isText(question.conceptId, 2) || !brainConceptIds.has(question.conceptId)) errors.push(`Quiz ${question.id} : notion absente du graphe Brain.`);
  }

  const assessment = session.assessment ?? {};
  if (!Array.isArray(assessment.scale) || assessment.scale.length < 3) errors.push('Barème par compétence incomplet.');
  else {
    const scale = [...assessment.scale].sort((a, b) => a.min - b.min);
    if (scale[0].min !== 0 || scale[scale.length - 1].max !== 100) errors.push('Le barème doit couvrir 0 à 100.');
    for (let i = 0; i < scale.length; i += 1) {
      if (!isInt(scale[i].min, 0, 100) || !isInt(scale[i].max, 0, 100) || scale[i].min > scale[i].max) errors.push('Échelon de barème invalide.');
      if (i > 0 && scale[i].min !== scale[i - 1].max + 1) errors.push('Les échelons du barème doivent être contigus.');
      if (!isText(scale[i].label, 2) || !isText(scale[i].advice, 10)) errors.push('Échelon de barème sans libellé ou conseil.');
    }
  }
  if (!Array.isArray(assessment.byCompetency) || assessment.byCompetency.length !== (session.competencies ?? []).length) {
    errors.push('Le bilan doit couvrir toutes les compétences.');
  }
  for (const entry of assessment.byCompetency ?? []) {
    if (!competencyIds.has(entry.competencyId)) errors.push(`Bilan : compétence inconnue ${entry.competencyId}.`);
    if (!Array.isArray(entry.successCriteria) || entry.successCriteria.length < 1) errors.push(`Bilan ${entry.competencyId} : critères manquants.`);
    if (!isText(entry.ifFragile, 10)) errors.push(`Bilan ${entry.competencyId} : remédiation manquante.`);
  }

  const revision = session.revision ?? {};
  if (!Array.isArray(revision.recommendations) || revision.recommendations.length < 2) errors.push('Deux recommandations de révision minimum.');
  const whens = new Set((revision.recommendations ?? []).map((recommendation) => recommendation.when));
  for (const band of ['score-below-50', 'score-50-79', 'score-80-plus']) {
    if (!whens.has(band)) errors.push(`Recommandation manquante pour ${band}.`);
  }
  for (const recommendation of revision.recommendations ?? []) {
    if (!isText(recommendation.title, 5) || !isInt(recommendation.minutes, 3, 90)) errors.push('Recommandation invalide.');
    if (!Array.isArray(recommendation.actions) || !recommendation.actions.length) errors.push(`Recommandation ${recommendation.id} : actions requises.`);
  }
  if (!Array.isArray(revision.nextSessionIds) || revision.nextSessionIds.length < 1) errors.push('Au moins une séance suivante recommandée.');
  for (const id of revision.nextSessionIds ?? []) if (!/^SX2-[A-Z]{2,4}-\d{2}$/.test(id)) errors.push(`Séance suivante invalide : ${id}.`);

  const modes = session.modes ?? {};
  for (const mode of ['express', 'standard', 'approfondi', 'adaptatif']) {
    if (!modes[mode]) errors.push(`Mode manquant : ${mode}.`);
  }
  if (modes.express) {
    if (!isInt(modes.express.minutes, 5, 10)) errors.push('Express doit durer 5 à 10 minutes.');
    if (!isInt(modes.express.exercises, 1, session.exercises.length) || !isInt(modes.express.quiz, 1, session.quiz.length)) errors.push('Sélection Express invalide.');
    if (!Array.isArray(modes.express.sections) || modes.express.sections.some((section) => !SECTION_IDS.includes(section))) errors.push('Sections Express invalides.');
  }
  if (modes.standard) {
    if (!isInt(modes.standard.minutes, 20, 35)) errors.push('Standard doit durer 20 à 35 minutes.');
    if (!isInt(modes.standard.exercises, 1, session.exercises.length) || !isInt(modes.standard.quiz, 1, session.quiz.length)) errors.push('Sélection Standard invalide.');
    if (!Array.isArray(modes.standard.sections) || modes.standard.sections.some((section) => !SECTION_IDS.includes(section))) errors.push('Sections Standard invalides.');
  }
  if (modes.approfondi) {
    if (!isInt(modes.approfondi.minutes, 45, 60)) errors.push('Approfondi doit durer 45 à 60 minutes.');
    if (modes.approfondi.exercises !== 'all' || modes.approfondi.quiz !== 'all') errors.push('Approfondi doit inclure tous les items.');
    if (!Array.isArray(modes.approfondi.sections) || modes.approfondi.sections.length < 8) errors.push('Sections Approfondi incomplètes.');
    if (session.labs?.length && !modes.approfondi.sections.includes('laboratoire')) errors.push('Le laboratoire doit figurer en mode approfondi.');
  }
  if (modes.adaptatif) {
    if (!isInt(modes.adaptatif.minutes?.min, 5, 30) || !isInt(modes.adaptatif.minutes?.max, 30, 90)) errors.push('Bornes adaptatives invalides.');
    if (modes.adaptatif.exercises !== 'adaptive' || modes.adaptatif.quiz !== 'adaptive') errors.push('Le mode adaptatif doit piloter les items.');
  }

  const integrations = session.integrations ?? {};
  for (const key of ['mastery', 'mistakes', 'brain', 'flashcards', 'examMode']) {
    if (!integrations[key]) errors.push(`Intégration manquante : ${key}.`);
  }
  if (integrations.mastery) {
    if (integrations.mastery.module !== 'STUDYX Mastery' || integrations.mastery.evidence !== 'attempts') errors.push('Contrat Mastery invalide.');
    if (!Array.isArray(integrations.mastery.conceptIds) || !integrations.mastery.conceptIds.length) errors.push('Mastery : notions requises.');
    for (const conceptId of integrations.mastery.conceptIds) if (!brainConceptIds.has(conceptId)) errors.push(`Mastery : notion absente de Brain (${conceptId}).`);
    if (!isInt(integrations.mastery.minEvidence, 1, 10)) errors.push('Mastery : preuve minimale invalide.');
  }
  if (integrations.mistakes) {
    if (integrations.mistakes.module !== 'STUDYX Mistakes' || typeof integrations.mistakes.autoCreateOnFailure !== 'boolean') errors.push('Contrat Mistakes invalide.');
    if (!Array.isArray(integrations.mistakes.categories) || !integrations.mistakes.categories.length) errors.push('Mistakes : catégories requises.');
  }
  if (integrations.brain) {
    if (integrations.brain.module !== 'STUDYX Brain' || !Array.isArray(integrations.brain.concepts) || !integrations.brain.concepts.length) errors.push('Contrat Brain invalide.');
    uniqueIds(integrations.brain.concepts, 'notions Brain', errors);
    for (const concept of integrations.brain.concepts) {
      if (!isText(concept.label, 3)) errors.push(`Notion ${concept.id} : libellé requis.`);
      for (const prerequisiteId of concept.prerequisiteIds) {
        if (!isText(prerequisiteId, 2)) errors.push(`Notion ${concept.id} : prérequis invalide.`);
      }
    }
  }
  if (integrations.flashcards) {
    if (integrations.flashcards.module !== 'Flashcards') errors.push('Contrat Flashcards invalide.');
    if (!Array.isArray(integrations.flashcards.cards) || integrations.flashcards.cards.length < 2) errors.push('Flashcards : deux cartes minimum.');
    uniqueIds(integrations.flashcards.cards, 'flashcards', errors);
    for (const card of integrations.flashcards.cards) {
      if (!isText(card.front, 2) || !isText(card.back, 2)) errors.push(`Flashcard ${card.id} incomplète.`);
    }
  }
  if (integrations.examMode) {
    if (integrations.examMode.module !== 'Mode contrôle' || integrations.examMode.hintsAllowed !== false || integrations.examMode.feedback !== 'fin-de-session') {
      errors.push('Contrat du mode contrôle invalide.');
    }
    if (!isInt(integrations.examMode.durationMin, 5, 120)) errors.push('Mode contrôle : durée invalide.');
    if (!Array.isArray(integrations.examMode.itemIds) || integrations.examMode.itemIds.length < 2) errors.push('Mode contrôle : deux items minimum.');
    for (const itemId of integrations.examMode.itemIds) {
      if (!exerciseIds.has(itemId) && !quizIds.has(itemId)) errors.push(`Mode contrôle : item inconnu (${itemId}).`);
    }
  }

  if (!isText(session.sources?.policy, 20)) errors.push('Politique de sources absente.');
  for (const reference of session.sources?.references ?? []) {
    if (!isText(reference.label, 3)) errors.push('Référence sans libellé.');
    if (reference.url && !/^https?:\/\//.test(reference.url)) errors.push('URL de référence invalide.');
    if (!reference.verified) errors.push(`Référence non vérifiée publiée : ${reference.label}.`);
  }

  if (session.id.endsWith('MATH-01')) validateVectorFlagship(session, errors);
  return errors;
}

function validateVectorFlagship(session, errors) {
  const corpus = JSON.stringify(session).toLowerCase();
  for (const term of ['coordonnées', 'norme', 'chasles', 'addition', 'multiplication', 'déterminant', 'colinéarité', 'parallélogramme']) {
    if (!corpus.includes(term)) errors.push(`Séance vecteurs : le terme « ${term} » doit être traité.`);
  }
  if (!session.labs?.some((lab) => lab.kind === 'vectors-two-points')) errors.push('Séance vecteurs : laboratoire à deux points déplaçables requis.');
  if ((session.exercises?.length ?? 0) < 6) errors.push('Séance vecteurs : six exercices progressifs minimum.');
  if ((session.quiz?.length ?? 0) < 5) errors.push('Séance vecteurs : cinq questions de quiz minimum.');
  if ((session.diagrams?.length ?? 0) < 2) errors.push('Séance vecteurs : deux schémas originaux minimum.');
  const lab = session.labs?.find((entry) => entry.kind === 'vectors-two-points');
  if (lab && lab.tasks.length < 3) errors.push('Séance vecteurs : trois tâches de laboratoire minimum.');
}

export function validateIndex(index) {
  const errors = [];
  if (!isObject(index)) return ['Index invalide.'];
  if (index.schemaVersion !== '1.0.0') errors.push('Index : schemaVersion invalide.');
  if (index.level !== 'seconde-generale') errors.push('Index : niveau invalide.');
  if (index.count !== 100) errors.push(`Index : count = ${index.count}, attendu 100.`);
  if (!Array.isArray(index.sessions) || index.sessions.length !== 100) errors.push('Index : 100 séances attendues.');
  if (!Array.isArray(index.subjects) || index.subjects.length !== 10) errors.push('Index : 10 matières attendues.');
  const ids = new Set();
  const counts = {};
  const validated = {};
  for (const session of index.sessions ?? []) {
    if (ids.has(session.id)) errors.push(`Index : identifiant dupliqué ${session.id}.`);
    ids.add(session.id);
    if (!SUBJECT_IDS.includes(session.subject)) errors.push(`Index : matière inconnue ${session.subject}.`);
    counts[session.subject] = (counts[session.subject] ?? 0) + 1;
    if (session.status === 'validee') validated[session.subject] = (validated[session.subject] ?? 0) + 1;
    if (!STATUSES.includes(session.status)) errors.push(`Index : statut invalide ${session.status}.`);
    if (session.file !== `${session.id}.json`) errors.push(`Index : fichier incohérent pour ${session.id}.`);
    if (!isInt(session.order, 1, 10)) errors.push(`Index : ordre invalide pour ${session.id}.`);
  }
  for (const subject of SUBJECT_IDS) {
    if (counts[subject] !== 10) errors.push(`Index : ${subject} doit compter 10 séances (${counts[subject] ?? 0}).`);
    if (validated[subject] !== 1) errors.push(`Index : la séance 01 de ${subject} doit être validée.`);
  }
  return errors;
}
