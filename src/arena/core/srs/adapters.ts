/**
 * Ports d’adaptation du moteur de mémorisation (FSRS) vers les modules
 * STUDYX : Mastery, Brain et Mistakes.
 *
 * Contrat d’intégration (voir docs/CODEX-CLOUD.md) :
 * - le moteur ne connaît JAMAIS les modules : il émet ses résultats vers ces
 *   ports, implémentés ici avec les services STUDYX existants ;
 * - un tiers (Codex Cloud, un test, une variante) peut remplacer une
 *   implémentation avec `setBridge()` sans toucher au moteur ;
 * - chaque port est idempotent : réévaluer une carte ne crée pas de doublon.
 *
 * Sens des flux :
 * - Mastery  : une note de carte liée à une notion devient une tentative
 *              alimentant le score explicable (masteryService) ;
 * - Brain    : une carte peut être attachée comme ressource d’une notion ;
 * - Mistakes : une note sur une carte liée à une erreur met à jour le statut
 *              de cette erreur (et inversement : créer une carte depuis une
 *              erreur reste dans flashcardService.createCardFromMistake).
 */
import { getDB } from '../database/db';
import { emit } from '../events/bus';
import { recordManualAttempt } from '../services/attemptService';
import { reviewMistake } from '../services/mistakeService';
import type { Flashcard } from '../types';
import type { CardReviewLog } from './types';

export interface ReviewBridgeInput {
  card: Flashcard;
  log: CardReviewLog;
  correct: boolean;
}

/** Pont vers STUDYX Mastery (score par notion). */
export interface MasteryPort {
  readonly id: string;
  /** Alimente le suivi de maîtrise de la notion liée à la carte. */
  syncFromReview(input: ReviewBridgeInput): Promise<boolean>;
}

/** Pont vers STUDYX Brain (graphe de notions et ressources). */
export interface BrainPort {
  readonly id: string;
  /** Attache la carte comme ressource de la notion (idempotent). */
  attachCard(input: { conceptId: string; card: Flashcard; label?: string }): Promise<boolean>;
  /** Détache la carte de la notion. */
  detachCard(input: { conceptId: string; cardId: string }): Promise<boolean>;
  /** Cartes liées à une notion (pour le panneau Brain). */
  cardsForConcept(conceptId: string): Promise<Flashcard[]>;
}

/** Pont vers STUDYX Mistakes (carnet d’erreurs). */
export interface MistakesPort {
  readonly id: string;
  /** Transmet la note à l’erreur d’origine de la carte (statut + révisions). */
  reviewFromCard(input: { mistakeId: string; correct: boolean; log: CardReviewLog }): Promise<boolean>;
}

export interface SrsBridge {
  mastery: MasteryPort;
  brain: BrainPort;
  mistakes: MistakesPort;
}

/* ------------------------------------------------------------------ */
/* Implémentations par défaut (services STUDYX)                        */
/* ------------------------------------------------------------------ */

export const masteryPort: MasteryPort = {
  id: 'mastery-attempts',
  async syncFromReview({ card, correct, log }) {
    if (!card.conceptId) return false;
    const concept = await getDB().concepts.get(card.conceptId);
    if (!concept) return false;
    // Tentative nominative par carte : l’historique reste lisible dans Mastery.
    await recordManualAttempt({
      id: 'attempt:' + log.id,
      conceptId: card.conceptId,
      correct,
      source: 'languages',
      exerciseId: `fc:${card.id}`,
    });
    return true;
  },
};

export const brainPort: BrainPort = {
  id: 'brain-concept-resources',
  async attachCard({ conceptId, card, label }) {
    const db = getDB();
    const concept = await db.concepts.get(conceptId);
    if (!concept) return false;
    const resources = concept.resources ?? [];
    const already = resources.some((r) => r.type === 'flashcard' && r.refId === card.id);
    if (already) return true;
    await db.concepts.put({
      ...concept,
      resources: [
        ...resources,
        {
          type: 'flashcard',
          label: (label ?? card.front).slice(0, 80),
          refId: card.id,
        },
      ],
      updatedAt: Date.now(),
    });
    emit('concept:updated', { conceptId });
    return true;
  },
  async detachCard({ conceptId, cardId }) {
    const db = getDB();
    const concept = await db.concepts.get(conceptId);
    if (!concept) return false;
    const resources = (concept.resources ?? []).filter(
      (r) => !(r.type === 'flashcard' && r.refId === cardId),
    );
    if (resources.length === (concept.resources ?? []).length) return false;
    await db.concepts.put({ ...concept, resources, updatedAt: Date.now() });
    emit('concept:updated', { conceptId });
    return true;
  },
  async cardsForConcept(conceptId) {
    const cards = await getDB().flashcards.toArray();
    return cards.filter((card) => card.conceptId === conceptId);
  },
};

export const mistakesPort: MistakesPort = {
  id: 'mistakes-card-reviews',
  async reviewFromCard({ mistakeId, correct, log }) {
    const updated = await reviewMistake(
      mistakeId,
      correct ? 'reussi' : 'echoue',
      `Flashcard ${log.rating}/4 le ${new Date(log.at).toLocaleDateString('fr-FR')}`,
      'review:' + log.id,
    );
    return updated !== null;
  },
};

/* ------------------------------------------------------------------ */
/* Registre remplaçable                                                */
/* ------------------------------------------------------------------ */

let activeBridge: SrsBridge = {
  mastery: masteryPort,
  brain: brainPort,
  mistakes: mistakesPort,
};

export function getBridge(): SrsBridge {
  return activeBridge;
}

/** Remplace partiellement le pont (tests, variantes, intégrations externes). */
export function setBridge(next: Partial<SrsBridge>): void {
  activeBridge = { ...activeBridge, ...next };
}
