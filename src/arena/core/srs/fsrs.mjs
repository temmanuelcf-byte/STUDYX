/**
 * STUDYX — moteur de répétition espacée FSRS-6 (pur, déterministe, hors ligne).
 *
 * Référence documentée : FSRS-6.0 (Free Spaced Repetition Scheduler,
 * open-spaced-repetition), implémentée ici à partir des formules publiées sur
 * https://github.com/open-spaced-repetition/fsrs4anki/wiki/The-Algorithm
 * et vérifiée par les vecteurs de référence de `ts-fsrs` (MIT)
 * dans `tests/fixtures/fsrs-vectors.json`.
 *
 * Choix assumés, explicites et testés :
 * - 21 paramètres par défaut FSRS-6 (`w`), sans entraînement local (pas de
 *   personnalisation opaque) ;
 * - rétention demandée 0,90 ; intervalle maximum 36 500 jours ;
 * - mémoire à court terme ACTIVE (`enableShortTerm`) : les révisions du même
 *   jour suivent la formule courte terme ;
 * - étapes d'apprentissage 1 min puis 10 min ; étape de réapprentissage 10 min ;
 * - PAS de fuzz (hasard) : le même historique produit toujours la même
 *   planification — indispensable aux tests et à la reproductibilité.
 *
 * Aucune dépendance, aucun `Date` mutable : tout est fonction pure sur des
 * horodatages epoch (ms). Compatible navigateur, iPadOS et Node ≥ 22.
 */

/** Note FSRS : 1 = À revoir (Again), 2 = Difficile, 3 = Bien, 4 = Facile. */
export const RATING = Object.freeze({ AGAIN: 1, HARD: 2, GOOD: 3, EASY: 4 });
export const RATINGS = Object.freeze([1, 2, 3, 4]);

/** États mémoire d'une carte. */
export const CARD_STATE = Object.freeze({
  NEW: 'new',
  LEARNING: 'learning',
  REVIEW: 'review',
  RELEARNING: 'relearning',
});

/** Bornes de stabilité (jours) reprises de la référence. */
export const S_MIN = 1e-3;
export const S_MAX = 36500;

/** Paramètres par défaut FSRS-6.0 (valeurs publiées par le projet FSRS). */
export const FSRS6_DEFAULT_W = Object.freeze([
  0.212, 1.2931, 2.3065, 8.2956, 6.4133, 0.8334, 3.0194, 0.001, 1.8722,
  0.1666, 0.796, 1.4835, 0.0614, 0.2629, 1.6483, 0.6014, 1.8729, 0.5425,
  0.0912, 0.0658, 0.1542,
]);

export const DEFAULT_PARAMS = Object.freeze({
  w: FSRS6_DEFAULT_W,
  /** Rétention visée à chaque intervalle (0,90 = 90 % de rappel). */
  requestRetention: 0.9,
  maximumInterval: 36500,
  enableShortTerm: true,
  /** Étapes en minutes. */
  learningSteps: Object.freeze([1, 10]),
  relearningSteps: Object.freeze([10]),
});

const MS_PER_DAY = 86_400_000;
const MS_PER_MINUTE = 60_000;

function roundTo(num, decimals = 8) {
  const factor = 10 ** decimals;
  return Math.round(num * factor) / factor;
}

function clamp(value, min, max) {
  return Math.min(Math.max(value, min), max);
}

function assertGrade(grade) {
  if (!Number.isInteger(grade) || grade < 1 || grade > 4) {
    throw new RangeError(`Note FSRS invalide : ${grade} (entier 1 à 4 attendu).`);
  }
}

function assertParams(params) {
  const w = params?.w;
  if (!Array.isArray(w) || w.length !== 21 || w.some((v) => !Number.isFinite(v))) {
    throw new RangeError('Paramètres FSRS invalides : 21 poids finis attendus.');
  }
  if (!(params.requestRetention > 0 && params.requestRetention <= 1)) {
    throw new RangeError('Rétention demandée hors (0, 1].');
  }
}

/* ------------------------------------------------------------------ */
/* Courbe d’oubli et intervalles                                       */
/* ------------------------------------------------------------------ */

/** Facteur de décroissance : decay = −w20, factor tel que R(S) = 0,9. */
export function computeDecayFactor(params = DEFAULT_PARAMS) {
  const decay = -params.w[20];
  // factor tel que (1 + factor)^decay = 0,9 → R(S) = 0,9.
  const factor = roundTo(Math.exp((1 / decay) * Math.log(0.9)) - 1, 8);
  return { decay, factor };
}

/**
 * R(t, S) = (1 + FACTOR × t / S)^DECAY — probabilité de rappel à t jours
 * d’une carte de stabilité S. R(0) = 1, R(S) = 0,9.
 */
export function retrievability(stability, elapsedDays, params = DEFAULT_PARAMS) {
  assertParams(params);
  if (!(stability > 0)) return 0;
  const { decay, factor } = computeDecayFactor(params);
  const t = Math.max(0, elapsedDays);
  return roundTo((1 + (factor * t) / stability) ** decay, 8);
}

/** Modificateur d’intervalle : I(0,90) = 1 exactement pour FSRS-6. */
export function intervalModifier(params = DEFAULT_PARAMS) {
  assertParams(params);
  const { decay, factor } = computeDecayFactor(params);
  return roundTo((params.requestRetention ** (1 / decay) - 1) / factor, 8);
}

/** Intervalle entier (jours) pour une stabilité donnée, borné. */
export function nextIntervalDays(stability, elapsedDays = 0, params = DEFAULT_PARAMS) {
  assertParams(params);
  const im = intervalModifier(params);
  const raw = Math.round(stability * im);
  const bounded = Math.min(Math.max(1, raw), params.maximumInterval);
  // sans fuzz : déterministe
  return Math.min(Math.max(bounded, 1), params.maximumInterval);
}

/* ------------------------------------------------------------------ */
/* Stabilité et difficulté                                             */
/* ------------------------------------------------------------------ */

/** S₀(G) = w[G−1], borné à 0,1. */
export function initStability(grade, params = DEFAULT_PARAMS) {
  assertGrade(grade);
  return Math.max(params.w[grade - 1], 0.1);
}

/** D₀(G) = w₄ − e^((G−1)·w₅) + 1 (borné à l’usage). */
export function initDifficulty(grade, params = DEFAULT_PARAMS) {
  assertGrade(grade);
  const w = params.w;
  return roundTo(w[4] - Math.exp((grade - 1) * w[5]) + 1, 8);
}

function linearDamping(deltaD, oldD) {
  return roundTo((deltaD * (10 - oldD)) / 9, 8);
}

function meanReversion(init, current, params) {
  const w = params.w;
  return roundTo(w[7] * init + (1 - w[7]) * current, 8);
}

/** D′(D, G) : amortissement du delta puis retour à la moyenne vers D₀(4). */
export function nextDifficulty(difficulty, grade, params = DEFAULT_PARAMS) {
  assertGrade(grade);
  const deltaD = -params.w[6] * (grade - 3);
  const next = difficulty + linearDamping(deltaD, difficulty);
  return clamp(meanReversion(initDifficulty(4, params), next, params), 1, 10);
}

/** S′ après réussite : mémoire renforcée, pondérée par R et G. */
export function nextRecallStability(difficulty, stability, r, grade, params = DEFAULT_PARAMS) {
  assertGrade(grade);
  const w = params.w;
  const hardPenalty = grade === RATING.HARD ? w[15] : 1;
  const easyBound = grade === RATING.EASY ? w[16] : 1;
  const value =
    stability *
    (1 +
      Math.exp(w[8]) *
        (11 - difficulty) *
        stability ** -w[9] *
        (Math.exp((1 - r) * w[10]) - 1) *
        hardPenalty *
        easyBound);
  return roundTo(clamp(value, S_MIN, S_MAX), 8);
}

/** S′ après oubli : chute dépendante de la difficulté et de R. */
export function nextForgetStability(difficulty, stability, r, params = DEFAULT_PARAMS) {
  const w = params.w;
  const value =
    w[11] *
    difficulty ** -w[12] *
    ((stability + 1) ** w[13] - 1) *
    Math.exp((1 - r) * w[14]);
  return roundTo(clamp(value, S_MIN, S_MAX), 8);
}

/** S′ à court terme (révisions du même jour, t = 0). */
export function nextShortTermStability(stability, grade, params = DEFAULT_PARAMS) {
  assertGrade(grade);
  const w = params.w;
  const sinc = stability ** -w[19] * Math.exp(w[17] * (grade - 3 + w[18]));
  const masked = grade >= RATING.HARD ? Math.max(sinc, 1) : sinc;
  return roundTo(clamp(stability * masked, S_MIN, S_MAX), 8);
}

/**
 * État mémoire suivant (cœur de l’algorithme, sans planification).
 * `memory` = { difficulty, stability } ; `t` = jours écoulés ; `r` optionnel.
 */
export function nextMemoryState(memory, t, grade, params = DEFAULT_PARAMS, r) {
  assertParams(params);
  assertGrade(grade);
  if (!(t >= 0)) throw new RangeError(`Délai invalide : ${t}`);
  const d = memory?.difficulty ?? 0;
  const s = memory?.stability ?? 0;
  if (d === 0 && s === 0) {
    // Première note : initialisation pure.
    return {
      difficulty: clamp(initDifficulty(grade, params), 1, 10),
      stability: initStability(grade, params),
    };
  }
  if (d < 1 || s < S_MIN) {
    throw new RangeError(`État mémoire invalide : D=${d}, S=${s}`);
  }
  const retrievabilityAt =
    typeof r === 'number' ? r : retrievability(s, t, params);
  let newS;
  if (t === 0 && params.enableShortTerm) {
    newS = nextShortTermStability(s, grade, params);
  } else if (grade === RATING.AGAIN) {
    const sAfterFail = nextForgetStability(d, s, retrievabilityAt, params);
    const w17 = params.enableShortTerm ? params.w[17] : 0;
    const w18 = params.enableShortTerm ? params.w[18] : 0;
    const nextSMin = s / Math.exp(w17 * w18);
    newS = clamp(roundTo(nextSMin, 8), S_MIN, sAfterFail);
  } else {
    newS = nextRecallStability(d, s, retrievabilityAt, grade, params);
  }
  const newD = nextDifficulty(d, grade, params);
  return { difficulty: newD, stability: newS };
}

/* ------------------------------------------------------------------ */
/* Cartes mémoire                                                      */
/* ------------------------------------------------------------------ */

/**
 * Carte mémoire vierge.
 * @param {number} [now] horodatage epoch (ms)
 */
export function createMemory(now = Date.now()) {
  return {
    due: now,
    stability: 0,
    difficulty: 0,
    elapsedDays: 0,
    scheduledDays: 0,
    reps: 0,
    lapses: 0,
    learningStep: 0,
    state: CARD_STATE.NEW,
    lastReview: null,
  };
}

/** Copie profonde simplifiée (objets plats uniquement). */
export function cloneMemory(memory) {
  return { ...memory };
}

function utcDayDiff(fromMs, toMs) {
  const a = new Date(fromMs);
  const b = new Date(toMs);
  const utc1 = Date.UTC(a.getUTCFullYear(), a.getUTCMonth(), a.getUTCDate());
  const utc2 = Date.UTC(b.getUTCFullYear(), b.getUTCMonth(), b.getUTCDate());
  return Math.floor((utc2 - utc1) / MS_PER_DAY);
}

function floorDayDiff(fromMs, toMs) {
  return Math.floor((toMs - fromMs) / MS_PER_DAY);
}

/** Rappel estimé d’une carte (0 pour une carte neuve). */
export function getRetrievability(memory, now = Date.now(), params = DEFAULT_PARAMS) {
  if (!memory || memory.state === CARD_STATE.NEW || !memory.lastReview) return 0;
  const t = Math.max(0, floorDayDiff(memory.lastReview, now));
  return retrievability(memory.stability, t, params);
}

function learningStepsInfo(params, state, step) {
  const steps =
    state === CARD_STATE.RELEARNING || state === CARD_STATE.REVIEW
      ? params.relearningSteps
      : params.learningSteps;
  const length = steps.length;
  if (length === 0 || step >= length) return {};
  const first = steps[0];
  const result = {};
  if (state === CARD_STATE.REVIEW) {
    // Revue échouée → réapprentissage : une seule étape.
    result[RATING.AGAIN] = { scheduledMinutes: steps[Math.max(0, step)], nextStep: 0 };
    return result;
  }
  result[RATING.AGAIN] = { scheduledMinutes: first, nextStep: 0 };
  result[RATING.HARD] = {
    scheduledMinutes:
      length === 1 ? Math.round(first * 1.5) : Math.round((first + steps[1]) / 2),
    nextStep: step,
  };
  const nextInfo = steps[step + 1];
  if (nextInfo) {
    result[RATING.GOOD] = { scheduledMinutes: Math.round(nextInfo), nextStep: step + 1 };
  }
  // Easy : pas d’étape → graduation immédiate vers la révision planifiée.
  return result;
}

function applyLearningSteps(next, grade, toState, ctx) {
  const { params, now, elapsedDays, preState, preStep } = ctx;
  const info = learningStepsInfo(params, preState, preStep)[grade];
  const scheduledMinutes = Math.max(0, info?.scheduledMinutes ?? 0);
  const nextStep = Math.max(0, info?.nextStep ?? 0);
  if (scheduledMinutes > 0 && scheduledMinutes < 1440) {
    next.learningStep = nextStep;
    next.scheduledDays = 0;
    next.state = toState;
    next.due = now + Math.round(scheduledMinutes) * MS_PER_MINUTE;
  } else {
    next.state = CARD_STATE.REVIEW;
    if (scheduledMinutes >= 1440) {
      next.learningStep = nextStep;
      next.due = now + Math.round(scheduledMinutes) * MS_PER_MINUTE;
      next.scheduledDays = Math.floor(scheduledMinutes / 1440);
    } else {
      next.learningStep = 0;
      const interval = nextIntervalDays(next.stability, elapsedDays, params);
      next.scheduledDays = interval;
      next.due = now + interval * MS_PER_DAY;
    }
  }
}

function nextDs(memory, t, grade, params, r) {
  const nextState = nextMemoryState(
    { difficulty: memory.difficulty, stability: memory.stability },
    t,
    grade,
    params,
    r,
  );
  return { ...memory, difficulty: nextState.difficulty, stability: nextState.stability };
}

function buildLog(rating, pre, ctx) {
  return {
    rating,
    state: pre.state,
    due: pre.lastReview || pre.due,
    stability: pre.stability,
    difficulty: pre.difficulty,
    elapsedDays: ctx.elapsedDays,
    lastElapsedDays: pre.elapsedDays,
    scheduledDays: pre.scheduledDays,
    learningStep: pre.learningStep,
    review: ctx.now,
  };
}

/**
 * Applique une note (1–4) à une carte mémoire à l’instant `now`.
 * Reprend la logique de planification de la référence : étapes d’apprentissage,
 * graduation, réapprentissage après oubli, intervalles ordonnés
 * (hard ≤ good < easy), compteur de lapses.
 *
 * @returns {{ memory: object, log: object }} nouvelle carte + journal de revue
 */
export function reviewMemory(memory, now, grade, params = DEFAULT_PARAMS) {
  assertParams(params);
  assertGrade(grade);
  const pre = cloneMemory(memory ?? createMemory(now));
  const preState = pre.state;
  const preStep = pre.learningStep;
  let elapsedDays = 0;
  if (preState !== CARD_STATE.NEW && pre.lastReview) {
    elapsedDays = utcDayDiff(pre.lastReview, now);
  }
  const current = {
    ...pre,
    lastReview: now,
    elapsedDays,
    reps: pre.reps + 1,
  };
  const ctx = { params, now, elapsedDays, preState, preStep };
  const log = buildLog(grade, pre, ctx);

  let next;
  if (preState === CARD_STATE.NEW) {
    next = nextDs(current, elapsedDays, grade, params);
    applyLearningSteps(next, grade, CARD_STATE.LEARNING, ctx);
  } else if (preState === CARD_STATE.LEARNING || preState === CARD_STATE.RELEARNING) {
    next = nextDs(current, elapsedDays, grade, params);
    applyLearningSteps(next, grade, preState, ctx);
  } else {
    // Revue planifiée : calcul des quatre issues possibles, puis sélection.
    const r = retrievability(current.stability, elapsedDays, params);
    const hard = nextDs(current, elapsedDays, RATING.HARD, params, r);
    const good = nextDs(current, elapsedDays, RATING.GOOD, params, r);
    const easy = nextDs(current, elapsedDays, RATING.EASY, params, r);
    const again = nextDs(current, elapsedDays, RATING.AGAIN, params, r);

    let hardDays = nextIntervalDays(hard.stability, elapsedDays, params);
    let goodDays = nextIntervalDays(good.stability, elapsedDays, params);
    hardDays = Math.min(hardDays, goodDays);
    goodDays = Math.max(goodDays, hardDays + 1);
    const easyDays = Math.max(
      nextIntervalDays(easy.stability, elapsedDays, params),
      goodDays + 1,
    );
    hard.scheduledDays = hardDays;
    hard.due = now + hardDays * MS_PER_DAY;
    hard.state = CARD_STATE.REVIEW;
    hard.learningStep = 0;
    good.scheduledDays = goodDays;
    good.due = now + goodDays * MS_PER_DAY;
    good.state = CARD_STATE.REVIEW;
    good.learningStep = 0;
    easy.scheduledDays = easyDays;
    easy.due = now + easyDays * MS_PER_DAY;
    easy.state = CARD_STATE.REVIEW;
    easy.learningStep = 0;

    again.lapses = current.lapses + 1;
    applyLearningSteps(again, RATING.AGAIN, CARD_STATE.RELEARNING, ctx);

    if (grade === RATING.AGAIN) next = again;
    else if (grade === RATING.HARD) next = hard;
    else if (grade === RATING.GOOD) next = good;
    else next = easy;
  }
  return { memory: next, log };
}

/**
 * Prévisualisation des quatre notes possibles (pour afficher les délais
 * sous les boutons, exactement comme Anki/FSRS).
 */
export function previewRatings(memory, now, params = DEFAULT_PARAMS) {
  const out = {};
  for (const grade of RATINGS) {
    out[grade] = reviewMemory(memory, now, grade, params);
  }
  return out;
}

/** État canonique vers la forme persistée (JSON propre). */
export function serializeMemory(memory) {
  return {
    state: memory.state,
    stability: roundTo(memory.stability, 8),
    difficulty: roundTo(memory.difficulty, 8),
    elapsedDays: memory.elapsedDays,
    scheduledDays: memory.scheduledDays,
    learningStep: memory.learningStep,
    reps: memory.reps,
    lapses: memory.lapses,
    lastReview: memory.lastReview,
    due: memory.due,
  };
}

/** Forme persistée (ou absente) vers mémoire exploitable. */
export function deserializeMemory(raw, fallbackDue = Date.now()) {
  if (!raw || typeof raw !== 'object' || !raw.state) return createMemory(fallbackDue);
  return {
    due: Number.isFinite(raw.due) ? raw.due : fallbackDue,
    stability: Number(raw.stability) || 0,
    difficulty: Number(raw.difficulty) || 0,
    elapsedDays: Number(raw.elapsedDays) || 0,
    scheduledDays: Number(raw.scheduledDays) || 0,
    reps: Number(raw.reps) || 0,
    lapses: Number(raw.lapses) || 0,
    learningStep: Number(raw.learningStep) || 0,
    state: Object.values(CARD_STATE).includes(raw.state) ? raw.state : CARD_STATE.NEW,
    lastReview: Number.isFinite(raw.lastReview) ? raw.lastReview : null,
  };
}
