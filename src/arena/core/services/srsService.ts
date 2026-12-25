/**
 * Service du moteur de mémorisation STUDYX (FSRS-6).
 *
 * Relie le cœur pur (`core/srs/*.mjs`) au stockage local et aux ponts
 * Mastery / Brain / Mistakes :
 * - import idempotent des paquets de contenu (déjà embarqués hors connexion) ;
 * - file de révision du jour (quotas, ordre, suspension) ;
 * - enregistrement d’une note → carte mise à jour + journal de réponse ;
 * - historique, prévision des échéances et rapport de difficultés ;
 * - migration douce des anciennes cartes SM-2 (aucun progrès perdu).
 *
 * Aucune requête réseau : tout repose sur l’espace IndexedDB local.
 */
import { getDB, mutate, tablesState } from '../database/db';
import { uid, DAY_MS } from '../ids';
import { emit } from '../events/bus';
import { CARD_PACKS } from '../../content/flashcards';
import { fingerprint, validatePacks } from '../srs/format.mjs';
import {
  RATING_LABELS,
  applyReview,
  buildQueue,
  cardRetrievability,
  difficultyReport,
  dueCounts,
  endOfLocalDay,
  forecastDue,
  formatDelay,
  historySummary,
  memoryOfCard,
  previewCard,
  startOfLocalDay,
} from '../srs/scheduler.mjs';
import { getBridge } from '../srs/adapters';
import type { Deck, Flashcard } from '../types';
import type {
  CardReviewLog,
  DueCounts,
  ForecastDay,
  ReviewHistorySummary,
  SrsRating,
} from '../srs/types';

export interface ImportResult {
  imported: number;
  skipped: number;
  decks: number;
  invalid: string[];
}

/**
 * Importe les paquets embarqués dans l’espace local.
 * Idempotent : les identifiants étant stables, une seconde exécution n’importe
 * rien (sauf `force`, qui remet la ligne à zéro — progrès perdus).
 */
export async function importBuiltinPacks(opts: { force?: boolean } = {}): Promise<ImportResult> {
  const validation = validatePacks(CARD_PACKS);
  if (!validation.ok) {
    throw new Error(`Paquets de cartes invalides : ${validation.errors.slice(0, 3).join(' · ')}`);
  }
  const db = getDB();
  const result: ImportResult = { imported: 0, skipped: 0, decks: 0, invalid: [] };
  const now = Date.now();
  for (const pack of CARD_PACKS) {
    const deckId = `deck_${pack.pack}`;
    const existingDeck = await db.decks.get(deckId);
    if (!existingDeck) {
      const deck: Deck = {
        id: deckId,
        name: pack.title,
        subjectId: pack.subject,
        lang: pack.language as Deck['lang'],
        description: pack.source,
        createdAt: now,
      };
      await db.decks.put(deck);
      result.decks += 1;
    }
    for (const card of pack.cards) {
      const existing = await db.flashcards.get(card.id);
      if (existing && !opts.force) {
        result.skipped += 1;
        continue;
      }
      const row: Flashcard = {
        id: card.id,
        deckId,
        front: card.front,
        back: card.back,
        extra: card.extra,
        tags: card.tags ?? [],
        subjectId: pack.subject,
        createdAt: now,
        due: now,
        intervalDays: 0,
        ease: 2.4,
        reps: 0,
        lapses: 0,
        cardType: card.type,
        fingerprint: fingerprint(card),
        packId: pack.pack,
        origin: 'pack',
      };
      await db.flashcards.put(row);
      result.imported += 1;
      emit('flashcard:created', { cardId: row.id, front: row.front });
    }
  }
  return result;
}

/** Nombre de paquets et de cartes embarqués dans le bundle. */
export function builtinContentStats() {
  return {
    packs: CARD_PACKS.length,
    cards: CARD_PACKS.reduce((sum, pack) => sum + pack.cards.length, 0),
  };
}

/* ------------------------------------------------------------------ */
/* File et comptes                                                     */
/* ------------------------------------------------------------------ */

async function logsSince(fromMs: number): Promise<CardReviewLog[]> {
  return getDB()
    .cardReviews.filter((entry) => entry.at >= fromMs)
    .toArray();
}

export interface QueueResult {
  items: Flashcard[];
  counts: ReturnType<typeof buildQueue>['counts'];
  estimatedMinutes: number;
  due: DueCounts;
}

/** File de révision du jour (limitée à `limit` cartes affichables). */
export async function getReviewQueue(
  opts: {
    deckId?: string;
    now?: number;
    newPerDay?: number;
    maxReviews?: number;
    limit?: number;
  } = {},
): Promise<QueueResult> {
  const db = getDB();
  const now = opts.now ?? Date.now();
  const cards = opts.deckId
    ? await db.flashcards.where('deckId').equals(opts.deckId).toArray()
    : await db.flashcards.toArray();
  const logs = await logsSince(startOfLocalDay(now));
  const queue = buildQueue(cards, {
    now,
    newPerDay: opts.newPerDay ?? 20,
    maxReviews: opts.maxReviews ?? 400,
    logs,
  });
  const limit = opts.limit ?? 60;
  return {
    items: queue.items.slice(0, limit),
    counts: queue.counts,
    estimatedMinutes: queue.estimatedMinutes,
    due: dueCounts(cards, now),
  };
}

/* ------------------------------------------------------------------ */
/* Revue d’une carte                                                   */
/* ------------------------------------------------------------------ */

export interface ReviewResult {
  card: Flashcard;
  log: CardReviewLog;
  label: { label: string; hint: string; tone: string };
}

/**
 * Enregistre une note (1–4) : met à jour la carte FSRS, écrit le journal de
 * réponse, émet l’événement partagé et sollicite les ponts Mastery/Mistakes.
 */
export async function reviewCardFsrs(
  cardId: string,
  grade: SrsRating,
  opts: { source?: string; latencyMs?: number; id?: string } = {},
): Promise<ReviewResult> {
  if (![1, 2, 3, 4].includes(grade)) {
    throw new RangeError(`Note invalide : ${grade} (1 à 4 attendu).`);
  }
  const { card: updated, row, fresh } = await mutate(() => {
    const tables = tablesState();
    const cards = tables.flashcards as Flashcard[];
    const reviews = (tables.cardReviews ??= []) as CardReviewLog[];
    const index = cards.findIndex(card => card.id === cardId);
    if (index < 0) throw new Error('Carte introuvable.');
    const card = cards[index];
    const existing = opts.id ? reviews.find(review => review.id === opts.id) : undefined;
    if (existing) return { card, row: existing, fresh: false };
    const { card: next, log } = applyReview(card, grade, Date.now());
    const row: CardReviewLog = {
      id: opts.id ?? uid('cr'),
      cardId: card.id,
      deckId: card.deckId,
      at: log.at,
      rating: log.rating,
      state: log.state,
      elapsedDays: log.elapsedDays,
      scheduledDays: log.scheduledDays,
      stability: log.stability,
      difficulty: log.difficulty,
      retrievability: log.retrievability,
      intervalDays: log.intervalDays,
      dueAfter: log.dueAfter,
      source: opts.source,
    };
    cards[index] = next;
    reviews.push(row);
    return { card: next, row, fresh: true };
  });

  if (fresh) emit('flashcard:reviewed', {
    cardId,
    grade: row.rating,
    deckId: row.deckId,
    intervalDays: row.intervalDays,
    state: row.state,
  });

  const correct = row.rating >= 3;
  const bridge = getBridge();
  // Daily card ratings describe recall. Daily exercises supply assessed evidence.
  if (updated.conceptId && row.source !== 'daily') {
    await bridge.mastery.syncFromReview({ card: updated, log: row, correct });
  }
  if (updated.mistakeId && row.source !== 'daily') {
    await bridge.mistakes.reviewFromCard({ mistakeId: updated.mistakeId, correct, log: row });
  }
  return { card: updated, log: row, label: RATING_LABELS[grade as 1 | 2 | 3 | 4] };
}

/** Aperçu des quatre boutons pour une carte (délais proposés). */
export async function previewCardFsrs(cardId: string, now = Date.now()) {
  const card = await getDB().flashcards.get(cardId);
  if (!card) return null;
  const memory = memoryOfCard(card, now);
  return {
    preview: previewCard(memory, now),
    retrievability: cardRetrievability(card, now),
  };
}

/** Aperçu pour une carte déjà chargée (évite une relecture). */
export function previewForCard(card: Flashcard, now = Date.now()) {
  return previewCard(memoryOfCard(card, now), now);
}

/* ------------------------------------------------------------------ */
/* Historique, prévision, difficultés                                  */
/* ------------------------------------------------------------------ */

export async function cardHistory(cardId: string): Promise<CardReviewLog[]> {
  const rows = await getDB().cardReviews.where('cardId').equals(cardId).toArray();
  return rows.sort((a, b) => a.at - b.at);
}

/** Historique des réponses, filtrable par deck. */
export async function reviewHistory(opts: { deckId?: string } = {}): Promise<ReviewHistorySummary> {
  const logs = opts.deckId
    ? await getDB().cardReviews.where('deckId').equals(opts.deckId).toArray()
    : await getDB().cardReviews.toArray();
  return historySummary(logs, Date.now());
}

/** Prévision des échéances sur N jours. */
export async function reviewForecast(
  days = 14,
  opts: { deckId?: string } = {},
): Promise<ForecastDay[]> {
  const db = getDB();
  const cards = opts.deckId
    ? await db.flashcards.where('deckId').equals(opts.deckId).toArray()
    : await db.flashcards.toArray();
  return forecastDue(cards, { days });
}

/** Rapport de difficultés (leechs, fragiles, mûres). */
export async function reviewDifficulty(opts: { deckId?: string; lapseThreshold?: number } = {}) {
  const db = getDB();
  const cards = opts.deckId
    ? await db.flashcards.where('deckId').equals(opts.deckId).toArray()
    : await db.flashcards.toArray();
  return difficultyReport(cards, { lapseThreshold: opts.lapseThreshold ?? 3 });
}

/** Synthèse par deck : totaux, échéances, maturité, rétention. */
export async function deckOverview() {
  const db = getDB();
  const [decks, cards, logs] = await Promise.all([
    db.decks.toArray(),
    db.flashcards.toArray(),
    db.cardReviews.toArray(),
  ]);
  const now = Date.now();
  const byDeck = new Map<string, Flashcard[]>();
  for (const card of cards) {
    const list = byDeck.get(card.deckId) ?? [];
    list.push(card);
    byDeck.set(card.deckId, list);
  }
  const summaryByDeck = new Map<string, ReturnType<typeof historySummary>>();
  for (const deck of decks) {
    summaryByDeck.set(deck.id, historySummary(logs.filter((l) => l.deckId === deck.id), now));
  }
  return decks
    .map((deck) => {
      const list = byDeck.get(deck.id) ?? [];
      const counts = dueCounts(list, now);
      const summary = summaryByDeck.get(deck.id)!;
      return {
        deck,
        total: list.length,
        due: counts.total,
        newCount: counts.new,
        learningCount: counts.learning,
        reviewCount: counts.review,
        mature: list.filter((c) => (c.srs?.scheduledDays ?? 0) >= 21).length,
        lapses: list.reduce((sum, c) => sum + (c.lapses ?? 0), 0),
        retention: summary.retention,
        lastAt: summary.lastAt,
      };
    })
    .sort((a, b) => a.deck.name.localeCompare(b.deck.name, 'fr'));
}

/* ------------------------------------------------------------------ */
/* Actions sur les cartes                                              */
/* ------------------------------------------------------------------ */

/** Remet une carte à zéro (état neuve, échéance immédiate). */
export async function resetCard(cardId: string): Promise<Flashcard | null> {
  const db = getDB();
  const card = await db.flashcards.get(cardId);
  if (!card) return null;
  const now = Date.now();
  const { srs: _srs, ...rest } = card;
  const updated: Flashcard = {
    ...rest,
    due: now,
    intervalDays: 0,
    reps: 0,
    lapses: 0,
  };
  await db.flashcards.put(updated);
  return updated;
}

/** Suspendre / réactiver une carte (exclue de la file). */
export async function setCardSuspended(cardId: string, suspended: boolean): Promise<Flashcard | null> {
  const db = getDB();
  const card = await db.flashcards.get(cardId);
  if (!card) return null;
  const updated: Flashcard = { ...card, suspended };
  await db.flashcards.put(updated);
  return updated;
}

/** Lie une carte à une notion (Brain) — mise à jour idempotente. */
export async function attachCardToConcept(cardId: string, conceptId: string): Promise<boolean> {
  const db = getDB();
  const card = await db.flashcards.get(cardId);
  if (!card) return false;
  const concept = await db.concepts.get(conceptId);
  if (!concept) return false;
  const updated: Flashcard = { ...card, conceptId };
  await db.flashcards.put(updated);
  return getBridge().brain.attachCard({ conceptId, card: updated });
}

/** Détache la carte de sa notion. */
export async function detachCardFromConcept(cardId: string): Promise<boolean> {
  const db = getDB();
  const card = await db.flashcards.get(cardId);
  if (!card?.conceptId) return false;
  const conceptId = card.conceptId;
  await db.flashcards.put({ ...card, conceptId: undefined });
  return getBridge().brain.detachCard({ conceptId, cardId });
}

/** Cartes liées à une notion (panneau Brain). */
export function cardsForConcept(conceptId: string): Promise<Flashcard[]> {
  return getBridge().brain.cardsForConcept(conceptId);
}

/* ------------------------------------------------------------------ */
/* Lecture pour l’interface                                            */
/* ------------------------------------------------------------------ */

export { RATING_LABELS, formatDelay, startOfLocalDay, endOfLocalDay, DAY_MS };
