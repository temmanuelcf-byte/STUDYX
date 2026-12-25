/**
 * Moteur pur de STUDYX Sessions — aucune dépendance React ni stockage.
 *
 * Responsabilités :
 *  - normaliser et comparer les réponses de façon déterministe ;
 *  - sélectionner les items selon les quatre modes (express, standard,
 *    approfondi, adaptatif) ;
 *  - piloter la difficulté du mode adaptatif ;
 *  - calculer le bilan par compétence et les recommandations de révision ;
 *  - évaluer les tâches du laboratoire vectoriel.
 *
 * Les composants React et les tests Node utilisent les mêmes fonctions : une
 * règle de notation ne peut donc pas diverger entre l'interface et les tests.
 */

export const SESSION_MODES = ['express', 'standard', 'approfondi', 'adaptatif'];

export const MODE_LABELS = {
  express: 'Express',
  standard: 'Standard',
  approfondi: 'Approfondi',
  adaptatif: 'Adaptatif',
};

/** Normalisation volontairement stricte mais tolérante aux usages scolaires. */
export function normalizeAnswer(input) {
  if (typeof input !== 'string') return '';
  let value = input
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[«»"`]/g, '')
    .replace(/[’′]/g, "'")
    .replace(/−/g, '-')
    .replace(/\s+/g, '')
    .replace(/[()[\]{}]/g, '')
    .replace(/^\$+|\$+$/g, '')
    .trim();
  if (value.includes(';')) {
    value = value.replace(/,/g, ';').replace(/;+/g, ';');
  } else {
    value = value.replace(/,/g, '.');
  }
  value = value.replace(/^x=/, '').replace(/;y=/, ';').replace(/^-?y=/, '');
  return value.replace(/\.0+$/, '').replace(/^\+/, '');
}

function numericValue(value) {
  if (!/^-?\d+(?:\.\d+)?$/.test(value)) return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

export function answersMatch(given, expected, alternatives = []) {
  const g = normalizeAnswer(given);
  if (!g) return false;
  for (const candidate of [expected, ...alternatives]) {
    const c = normalizeAnswer(candidate);
    if (!c) continue;
    if (g === c) return true;
    const gn = numericValue(g);
    const cn = numericValue(c);
    if (gn !== null && cn !== null && Math.abs(gn - cn) < 1e-9) return true;
  }
  return false;
}

/** Évalue un exercice ou une question de quiz sans effet de bord. */
export function isAnswerCorrect(item, given) {
  if (!item) return false;
  if (typeof item.answerIndex === 'number') {
    const index = typeof given === 'number' ? given : Number(given);
    if (Number.isInteger(index) && index === item.answerIndex) return true;
    // Une réponse peut aussi être fournie sous forme de texte (choix cliqué).
    if (Array.isArray(item.choices) && typeof given === 'string') {
      return normalizeAnswer(given) === normalizeAnswer(item.choices[item.answerIndex] ?? '');
    }
    return false;
  }
  if (item.kind === 'qcm' && Array.isArray(item.choices)) {
    const g = normalizeAnswer(given);
    if (g === normalizeAnswer(item.answer)) return true;
    const expected = item.choices.find((choice) => normalizeAnswer(choice) === normalizeAnswer(item.answer));
    if (expected) return g === normalizeAnswer(expected);
  }
  return answersMatch(given, item.answer, item.alternatives ?? []);
}

/** Taille de la sélection selon le mode. `null` = tous les items. */
export function plannedCounts(session, mode) {
  if (mode === 'approfondi') {
    return { exercises: session.exercises.length, quiz: session.quiz.length };
  }
  if (mode === 'adaptatif') {
    return {
      exercises: Math.min(3, session.exercises.length),
      quiz: Math.min(3, session.quiz.length),
    };
  }
  const config = session.modes?.[mode] ?? session.modes?.standard;
  return {
    exercises: Math.min(config?.exercises ?? 4, session.exercises.length),
    quiz: Math.min(config?.quiz ?? 4, session.quiz.length),
  };
}

/** Exercices d'une séance fixe, dans l'ordre de progression déclaré. */
export function plannedExercises(session, mode) {
  const { exercises } = plannedCounts(session, mode);
  return [...session.exercises]
    .sort((a, b) => a.progression - b.progression || a.difficulty - b.difficulty)
    .slice(0, exercises);
}

export function plannedQuiz(session, mode) {
  const { quiz } = plannedCounts(session, mode);
  return session.quiz.slice(0, quiz);
}

/**
 * Choisit le prochain item adaptatif.
 * Règles : deux réussites → difficulté +1 ; deux échecs → difficulté −1 ;
 * sinon on reste au même palier. On ne propose jamais deux fois le même item.
 */
export function nextAdaptiveItem(items, completed, results) {
  const remaining = items.filter((item) => !completed.includes(item.id));
  if (!remaining.length) return null;
  const last = results.slice(-2);
  let target = last.length === 0 ? 0 : last[last.length - 1].difficulty;
  if (last.length === 2 && last.every((r) => r.correct)) target += 1;
  if (last.length === 1 && last[0].correct) target = last[0].difficulty;
  if (last.length === 2 && last.every((r) => !r.correct)) target -= 1;
  if (last.length === 1 && !last[0].correct) target = Math.max(1, last[0].difficulty - 1);
  target = Math.max(1, Math.min(5, target));
  return [...remaining].sort((a, b) => {
    const da = Math.abs((a.difficulty ?? 2) - target);
    const db = Math.abs((b.difficulty ?? 2) - target);
    return da - db || (a.progression ?? 1) - (b.progression ?? 1);
  })[0];
}

/** Détermine si l'objectif de durée / nombre d'items adaptatifs est atteint. */
export function adaptiveShouldStop(session, completed, results, elapsedMs, minimumItems = 4) {
  const max = (session.modes?.adaptatif?.minutes?.max ?? 55) * 60_000;
  if (elapsedMs >= max) return true;
  if (results.length < minimumItems) return false;
  if (results.length >= Math.min(8, session.exercises.length + session.quiz.length)) return true;
  const last = results.slice(-2);
  return last.length === 2 && last.every((result) => result.correct) && results.length >= 6;
}

export function scaleFor(scale, score) {
  const value = Math.max(0, Math.min(100, Math.round(score)));
  return (
    scale.find((step) => value >= step.min && value <= step.max) ??
    scale[scale.length - 1] ?? {
      min: 0,
      max: 100,
      label: 'Non évalué',
      advice: 'Refais une série pour obtenir une estimation.',
      tone: 'info',
    }
  );
}

export function competencySummary(session, attempts) {
  return session.competencies.map((competency) => {
    const related = attempts.filter((attempt) => attempt.competencyId === competency.id);
    const correct = related.filter((attempt) => attempt.correct).length;
    const total = related.length;
    const score = total ? Math.round((correct / total) * 100) : null;
    const template = session.assessment.byCompetency.find(
      (entry) => entry.competencyId === competency.id,
    );
    return {
      competencyId: competency.id,
      label: competency.label,
      score,
      correct,
      total,
      status: score === null ? scaleFor(session.assessment.scale, 0) : scaleFor(session.assessment.scale, score),
      advice:
        score === null
          ? 'Compétence non évaluée dans cette série : ajoute un exercice du mode approfondi.'
          : score >= 70
            ? 'Compétence en voie de maîtrise : entretiens-la avec une flashcard.'
            : (template?.ifFragile ?? 'Reprends la méthode puis refais un exercice guidé.'),
    };
  });
}

export function matchingRecommendations(session, score) {
  return session.revision.recommendations.filter((recommendation) => {
    if (recommendation.when === 'always') return true;
    if (recommendation.when === 'score-below-50') return score < 50;
    if (recommendation.when === 'score-50-79') return score >= 50 && score < 80;
    if (recommendation.when === 'score-80-plus') return score >= 80;
    return false;
  });
}

/**
 * Construit le bilan final.
 * `attempts` : [{ itemId, itemKind, competencyId, correct, hintsUsed, durationMs }]
 */
export function buildReport(session, mode, attempts, startedAt, finishedAt = Date.now()) {
  const valid = attempts.filter((attempt) => attempt && typeof attempt.correct === 'boolean');
  const correct = valid.filter((attempt) => attempt.correct).length;
  const total = valid.length;
  const score = total ? Math.round((correct / total) * 100) : 0;
  return {
    sessionId: session.id,
    mode,
    startedAt,
    finishedAt,
    durationMs: Math.max(0, finishedAt - startedAt),
    score,
    correct,
    total,
    hintsUsed: valid.reduce((sum, attempt) => sum + (attempt.hintsUsed ?? 0), 0),
    competencies: competencySummary(session, valid),
    scale: scaleFor(session.assessment.scale, score),
    recommendations: matchingRecommendations(session, score),
    nextSessionIds: session.revision.nextSessionIds ?? [],
    attempts: valid,
  };
}

export function modeMinutes(session, mode) {
  if (mode === 'adaptatif') {
    return {
      min: session.modes.adaptatif.minutes.min,
      max: session.modes.adaptatif.minutes.max,
    };
  }
  return { min: session.modes[mode]?.minutes ?? 0, max: session.modes[mode]?.minutes ?? 0 };
}

export function formatDuration(seconds) {
  const safe = Math.max(0, Math.round(seconds));
  const min = Math.floor(safe / 60);
  const sec = safe % 60;
  return `${min} min ${String(sec).padStart(2, '0')} s`;
}

/** Évaluation des tâches du laboratoire « deux points déplaçables ». */
export function evaluateLabTask(task, points) {
  const A = points?.A ?? [0, 0];
  const B = points?.B ?? [0, 0];
  const ab = [B[0] - A[0], B[1] - A[1]];
  const norm = Math.hypot(ab[0], ab[1]);
  const tolerance = task.tolerance ?? 1e-9;
  switch (task.check) {
    case 'ab-equals': {
      const [x, y] = task.value ?? [0, 0];
      return ab[0] === x && ab[1] === y;
    }
    case 'norm-equals':
      return Math.abs(norm - Number(task.value ?? 0)) <= tolerance;
    case 'collinear':
      // OA et OB colinéaires ⇔ det(OA, OB) = 0, avec O l'origine.
      return Math.abs(A[0] * B[1] - A[1] * B[0]) <= tolerance;
    case 'perpendicular':
      return Math.abs(A[0] * B[0] + A[1] * B[1]) <= tolerance;
    case 'area-equals':
      // Aire du parallélogramme O-A-(A+B)-B = |det(OA, OB)|.
      return Math.abs(Math.abs(A[0] * B[1] - A[1] * B[0]) - Number(task.value ?? 0)) <= tolerance;
    default:
      return false;
  }
}

export function labProgress(lab, points) {
  return lab.tasks.map((task, index) => ({
    ...task,
    number: index + 1,
    done: evaluateLabTask(task, points),
  }));
}

/** Évalue un laboratoire « remettre la méthode dans l’ordre ». */
export function evaluateMethodOrder(lab, order = []) {
  const total = lab.steps.length;
  const correct = lab.steps.reduce(
    (sum, step, index) => sum + (order[index] === step.id ? 1 : 0),
    0,
  );
  return { correct, total, complete: total > 0 && correct === total };
}

export function sortedSessions(index) {
  return [...index.sessions].sort((a, b) => a.order - b.order || a.id.localeCompare(b.id));
}

export function sessionsBySubject(index, subjectId) {
  return sortedSessions(index).filter((session) => session.subject === subjectId);
}

export function subjectCounts(index) {
  const counts = {};
  for (const session of index.sessions) {
    counts[session.subject] = (counts[session.subject] ?? 0) + 1;
  }
  return counts;
}

/** Convertit une séance en exercices STUDYX (contrat Attempt/Mastery/Mistakes). */
export function toStudyxExercises(session) {
  return session.exercises.map((exercise) => ({
    id: exercise.id,
    title: exercise.title,
    prompt: exercise.prompt,
    answer: exercise.answer,
    alternatives: exercise.alternatives,
    solution: exercise.correction.steps,
    hints: exercise.hints.map((hint) => ({ text: hint.text })),
    difficulty: exercise.difficulty,
    conceptId: exercise.conceptId,
    subjectId: session.subject.id,
    chapterId: session.chapter.id,
  }));
}

export function examItemIds(session) {
  const exercises = [...session.exercises]
    .sort((a, b) => a.progression - b.progression || a.difficulty - b.difficulty)
    .slice(0, 3)
    .map((exercise) => exercise.id);
  const quiz = session.quiz.slice(0, 3).map((question) => question.id);
  return [...exercises, ...quiz];
}
