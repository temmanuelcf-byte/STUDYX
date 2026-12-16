/**
 * STUDYX — couche de planification au-dessus de FSRS-6.
 *
 * Ce module reste PUR (aucune base, aucun DOM) : il transforme des cartes et
 * des journaux de réponses en files de révision, statistiques et prévisions.
 * Il est testé par `tests/srs-scheduler.test.mjs` et consommé par le service
 * `srsService.ts` puis par les composants React.
 *
 * Responsabilités :
 * - file du jour (révisions apprises → à revoir → nouvelles, limites journalières) ;
 * - application d’une note à une carte (FSRS + journal de réponse) ;
 * - historique des réponses (rétention, lapses, régularité) ;
 * - prévision des échéances sur N jours ;
 * - gestion des difficultés (cartes « leech », cartes fragiles, cartes mûres).
 */
import {
  CARD_STATE,
  DEFAULT_PARAMS,
  createMemory,
  deserializeMemory,
  getRetrievability,
  previewRatings,
  retrievability,
  reviewMemory,
  serializeMemory,
} from './fsrs.mjs';

export const DAY_MS = 86_400_000;
export const MINUTE_MS = 60_000;

/** Libellés français des quatre notes (identité STUDYX). */
export const RATING_LABELS = Object.freeze({
  1: { label: 'À revoir', hint: 'Je ne savais pas', tone: 'danger' },
  2: { label: 'Difficile', hint: 'J’ai hésité longtemps', tone: 'warn' },
  3: { label: 'Bien', hint: 'Je savais', tone: 'ok' },
  4: { label: 'Facile', hint: 'Réponse immédiate', tone: 'primary' },
});

/* ------------------------------------------------------------------ */
/* Jour local (Pacific/Tahiti, identique à src/arena/core/ids.ts)      */
/* ------------------------------------------------------------------ */

export function localDayKey(at = Date.now()) {
  return new Intl.DateTimeFormat('sv-SE', { timeZone: 'Pacific/Tahiti' }).format(
    new Date(at),
  );
}

export function startOfLocalDay(at = Date.now()) {
  return new Date(`${localDayKey(at)}T00:00:00-10:00`).getTime();
}

export function endOfLocalDay(at = Date.now()) {
  return startOfLocalDay(at) + DAY_MS - 1;
}

/* ------------------------------------------------------------------ */
/* Carte ↔ mémoire                                                     */
/* ------------------------------------------------------------------ */

/**
 * Mémoire FSRS d’une carte.
 * - carte avec `srs` : état FSRS persistant ;
 * - carte SM-2 sans `srs` mais déjà révisée (intervalDays > 0) : migration
 *   douce, l’intervalle devient la stabilité (l’intervalle FSRS à rétention
 *   0,90 égale la stabilité) — aucun progrès n’est perdu ;
 * - sinon : carte neuve.
 */
export function memoryOfCard(card, now = Date.now()) {
  if (card?.srs) return deserializeMemory(card.srs, card.due ?? now);
  const interval = Number(card?.intervalDays) || 0;
  if (interval > 0 && (card?.reps ?? 0) > 0) {
    const due = Number.isFinite(card.due) ? card.due : now;
    return {
      due,
      stability: interval,
      difficulty: 5,
      elapsedDays: 0,
      scheduledDays: interval,
      reps: card.reps ?? 0,
      lapses: card.lapses ?? 0,
      learningStep: 0,
      state: CARD_STATE.REVIEW,
      lastReview: due - interval * DAY_MS,
    };
  }
  return createMemory(card?.due ?? now);
}

/**
 * Applique une note (1–4) à une carte STUDYX.
 * @returns {{ card: object, log: object }} carte mise à jour + journal de réponse
 */
export function applyReview(card, grade, now = Date.now(), params = DEFAULT_PARAMS) {
  const before = memoryOfCard(card, now);
  const r =
    before.state === CARD_STATE.NEW || !before.lastReview
      ? null
      : retrievability(before.stability, Math.max(0, Math.floor((now - before.lastReview) / DAY_MS)), params);
  const { memory: next, log } = reviewMemory(before, now, grade, params);
  const updated = {
    ...card,
    due: next.due,
    // Plafond d’affichage : pendant une étape d’apprentissage, 0 jour.
    intervalDays: next.scheduledDays,
    reps: next.reps,
    lapses: next.lapses,
    srs: serializeMemory(next),
  };
  const row = {
    at: now,
    rating: grade,
    state: log.state,
    elapsedDays: log.elapsedDays,
    scheduledDays: log.scheduledDays,
    stability: log.stability,
    difficulty: log.difficulty,
    retrievability: r,
    intervalDays: next.scheduledDays,
    dueAfter: next.due,
  };
  return { card: updated, log: row, before, next };
}

/** Aperçu des quatre boutons : délai proposé pour chaque note. */
export function previewCard(memory, now = Date.now(), params = DEFAULT_PARAMS) {
  const out = {};
  const previews = previewRatings(memory, now, params);
  for (const grade of [1, 2, 3, 4]) {
    out[grade] = {
      due: previews[grade].memory.due,
      scheduledDays: previews[grade].memory.scheduledDays,
      state: previews[grade].memory.state,
      delayMs: Math.max(0, previews[grade].memory.due - now),
    };
  }
  return out;
}

/* ------------------------------------------------------------------ */
/* File du jour                                                        */
/* ------------------------------------------------------------------ */

function countNewReviewedToday(logs, now) {
  const key = localDayKey(now);
  let count = 0;
  for (const entry of logs ?? []) {
    if (entry.state === CARD_STATE.NEW && localDayKey(entry.at) === key) count += 1;
  }
  return count;
}

/**
 * Construit la file de révision du jour.
 *
 * Ordre : cartes en cours d’apprentissage/réapprentissage (par échéance),
 * puis révisions dues (plus anciennes d’abord), puis nouvelles cartes
 * (plus anciennes d’abord) dans la limite du quota journalier.
 *
 * @param {Array} cartes cartes plates (Flashcard)
 * @param {{now?:number,newPerDay?:number,maxReviews?:number,logs?:Array,includeSuspended?:boolean}} opts
 */
export function buildQueue(cards, opts = {}) {
  const {
    now = Date.now(),
    newPerDay = 20,
    maxReviews = 400,
    logs = [],
    includeSuspended = false,
  } = opts;
  let suspended = 0;
  const active = [];
  for (const card of cards ?? []) {
    if (card.suspended) {
      suspended += 1;
      if (!includeSuspended) continue;
    }
    active.push(card);
  }
  const learning = [];
  const review = [];
  const fresh = [];
  for (const card of active) {
    if (card.suspended) continue;
    const memory = memoryOfCard(card, now);
    if (memory.state === CARD_STATE.NEW) {
      if ((card.due ?? 0) <= now) fresh.push(card);
    } else if ((card.due ?? 0) <= now) {
      if (memory.state === CARD_STATE.REVIEW) review.push(card);
      else learning.push(card);
    }
  }
  const byDue = (a, b) => (a.due ?? 0) - (b.due ?? 0);
  const byCreated = (a, b) => (a.createdAt ?? 0) - (b.createdAt ?? 0);
  learning.sort(byDue);
  review.sort(byDue);
  fresh.sort(byCreated);

  const newUsed = countNewReviewedToday(logs, now);
  const newBudget = Math.max(0, newPerDay - newUsed);
  const takenNew = fresh.slice(0, newBudget);
  const takenReview = review.slice(0, maxReviews);

  const items = [...learning, ...takenReview, ...takenNew];
  const counts = {
    learning: learning.length,
    review: review.length,
    new: fresh.length,
    newTaken: takenNew.length,
    newCapped: Math.max(0, fresh.length - takenNew.length),
    reviewCapped: Math.max(0, review.length - takenReview.length),
    suspended,
    total: items.length,
  };
  return { items, counts, estimatedMinutes: estimateSessionMinutes(counts) };
}

/** Estimation honnête : ~6 s par révision, 10 s par apprentissage, 15 s par neuve. */
export function estimateSessionMinutes(counts) {
  const seconds =
    (counts.review ?? 0) * 6 + (counts.learning ?? 0) * 10 + (counts.newTaken ?? 0) * 15;
  return Math.max(counts.total ? 1 : 0, Math.ceil(seconds / 60));
}

/** Compteurs d’échéances (sans construire la file). */
export function dueCounts(cards, now = Date.now()) {
  const out = { new: 0, learning: 0, review: 0, total: 0, suspended: 0, ahead: 0 };
  for (const card of cards ?? []) {
    if (card.suspended) {
      out.suspended += 1;
      continue;
    }
    const memory = memoryOfCard(card, now);
    if ((card.due ?? 0) > now) {
      out.ahead += 1;
      continue;
    }
    if (memory.state === CARD_STATE.NEW) out.new += 1;
    else if (memory.state === CARD_STATE.REVIEW) out.review += 1;
    else out.learning += 1;
  }
  out.total = out.new + out.learning + out.review;
  return out;
}

/* ------------------------------------------------------------------ */
/* Historique des réponses                                             */
/* ------------------------------------------------------------------ */

/**
 * Synthèse de l’historique des réponses.
 * La rétention ne porte que sur les cartes déjà apprises (état « review ») :
 * une note donnée à une carte neuve n’est pas un succès de mémoire.
 */
export function historySummary(logs, now = Date.now()) {
  const list = [...(logs ?? [])].sort((a, b) => a.at - b.at);
  const byRating = { 1: 0, 2: 0, 3: 0, 4: 0 };
  const byState = { new: 0, learning: 0, review: 0, relearning: 0 };
  let reviewLogs = 0;
  let reviewCorrect = 0;
  let lapses = 0;
  let intervalSum = 0;
  let intervalCount = 0;
  let mature = 0;
  for (const entry of list) {
    byRating[entry.rating] = (byRating[entry.rating] ?? 0) + 1;
    byState[entry.state] = (byState[entry.state] ?? 0) + 1;
    if (entry.state === CARD_STATE.REVIEW) {
      reviewLogs += 1;
      if (entry.rating >= 3) reviewCorrect += 1;
      if (entry.rating === 1) lapses += 1;
      if (entry.scheduledDays > 0) {
        intervalSum += entry.scheduledDays;
        intervalCount += 1;
        if (entry.scheduledDays >= 21) mature += 1;
      }
    }
  }
  const days = new Set(list.map((entry) => localDayKey(entry.at)));
  const todayKey = localDayKey(now);
  let streak = 0;
  let cursor = new Date(now);
  // Une session d’hier compte si rien n’a été fait aujourd’hui encore.
  if (!days.has(todayKey)) cursor = new Date(now - DAY_MS);
  while (days.has(localDayKey(cursor.getTime()))) {
    streak += 1;
    cursor = new Date(cursor.getTime() - DAY_MS);
  }
  return {
    total: list.length,
    byRating,
    byState,
    reviewLogs,
    reviewCorrect,
    /** Rétention observée sur cartes apprises (null si aucun échantillon). */
    retention: reviewLogs > 0 ? reviewCorrect / reviewLogs : null,
    lapses,
    avgIntervalDays: intervalCount ? Math.round((intervalSum / intervalCount) * 10) / 10 : 0,
    mature,
    distinctDays: days.size,
    streakDays: streak,
    lastAt: list.length ? list[list.length - 1].at : null,
    firstAt: list.length ? list[0].at : null,
  };
}

/* ------------------------------------------------------------------ */
/* Prévision des échéances                                             */
/* ------------------------------------------------------------------ */

/**
 * Nombre de cartes à revoir par jour local sur `days` jours (aujourd’hui inclus).
 * Les étapes d’apprentissage du jour sont comptées sur leur journée locale.
 */
export function forecastDue(cards, { now = Date.now(), days = 14 } = {}) {
  const buckets = [];
  const start = startOfLocalDay(now);
  for (let i = 0; i < days; i += 1) {
    const dayStart = start + i * DAY_MS;
    buckets.push({
      key: localDayKey(dayStart),
      start: dayStart,
      end: dayStart + DAY_MS - 1,
      count: 0,
      newCount: 0,
      reviewCount: 0,
      learningCount: 0,
      isToday: i === 0,
    });
  }
  for (const card of cards ?? []) {
    if (card.suspended) continue;
    const due = card.due ?? 0;
    const bucket = buckets.find((b) => due >= b.start && due <= b.end);
    if (!bucket) continue;
    const memory = memoryOfCard(card, now);
    bucket.count += 1;
    if (memory.state === CARD_STATE.NEW) bucket.newCount += 1;
    else if (memory.state === CARD_STATE.REVIEW) bucket.reviewCount += 1;
    else bucket.learningCount += 1;
  }
  return buckets;
}

/* ------------------------------------------------------------------ */
/* Gestion des difficultés                                             */
/* ------------------------------------------------------------------ */

/**
 * Signale les cartes à difficulté soutenue :
 * - « leech » (sangsue) : `lapseThreshold` oubliés ou plus ;
 * - « fragile » : stabilité < 2 jours alors que la difficulté FSRS ≥ 7 ;
 * - « mûre » : intervalle ≥ 21 jours (contre-exemple, saine).
 */
export function difficultyReport(cards, { lapseThreshold = 3, stabilityDays = 2, difficultyMin = 7 } = {}) {
  const leeches = [];
  const fragile = [];
  const mature = [];
  let difficultySum = 0;
  let stabilitySum = 0;
  let reviewed = 0;
  for (const card of cards ?? []) {
    const memory = memoryOfCard(card);
    if (memory.state !== CARD_STATE.NEW && memory.stability > 0) {
      difficultySum += memory.difficulty;
      stabilitySum += memory.stability;
      reviewed += 1;
      if (card.lapses >= lapseThreshold) {
        leeches.push({
          id: card.id,
          deckId: card.deckId,
          lapses: card.lapses,
          difficulty: memory.difficulty,
          stability: memory.stability,
          reason: `${card.lapses} oublis — à reformuler ou à suspendre`,
        });
      } else if (memory.stability < stabilityDays && memory.difficulty >= difficultyMin) {
        fragile.push({
          id: card.id,
          deckId: card.deckId,
          lapses: card.lapses,
          difficulty: memory.difficulty,
          stability: memory.stability,
          reason: 'Difficulté élevée et stabilité faible — révisions rapprochées',
        });
      }
      if (memory.scheduledDays >= 21) {
        mature.push({ id: card.id, deckId: card.deckId, scheduledDays: memory.scheduledDays });
      }
    }
  }
  leeches.sort((a, b) => b.lapses - a.lapses || b.difficulty - a.difficulty);
  fragile.sort((a, b) => b.difficulty - a.difficulty);
  mature.sort((a, b) => b.scheduledDays - a.scheduledDays);
  return {
    leeches,
    fragile,
    mature,
    stats: {
      reviewed,
      avgDifficulty: reviewed ? Math.round((difficultySum / reviewed) * 10) / 10 : null,
      avgStabilityDays: reviewed ? Math.round((stabilitySum / reviewed) * 10) / 10 : null,
      lapseThreshold,
    },
  };
}

/* ------------------------------------------------------------------ */
/* Affichage                                                            */
/* ------------------------------------------------------------------ */

/** Délai relatif en français : « dans 10 min », « demain », « dans 5 jours ». */
export function formatDelay(fromMs, toMs) {
  const delta = Math.max(0, toMs - fromMs);
  const minutes = Math.round(delta / MINUTE_MS);
  if (delta < MINUTE_MS) return 'à l’instant';
  if (minutes < 60) return `dans ${minutes} min`;
  const hours = Math.round(minutes / 60);
  if (hours < 24 && startOfLocalDay(fromMs) === startOfLocalDay(toMs)) {
    return `dans ${hours} h`;
  }
  const dayDiff = Math.round(
    (startOfLocalDay(toMs) - startOfLocalDay(fromMs)) / DAY_MS,
  );
  if (dayDiff <= 0) return 'plus tard aujourd’hui';
  if (dayDiff === 1) return 'demain';
  if (dayDiff < 30) return `dans ${dayDiff} jours`;
  const months = Math.round((dayDiff / 30) * 10) / 10;
  return `dans ${months} mois`;
}

/** Rappel estimé (0–1) d’une carte au moment de la revue. */
export function cardRetrievability(card, now = Date.now(), params = DEFAULT_PARAMS) {
  const memory = memoryOfCard(card, now);
  if (memory.state === CARD_STATE.NEW || !memory.lastReview) return null;
  return getRetrievability(memory, now, params);
}
