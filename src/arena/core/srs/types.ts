/**
 * Types du moteur de mémorisation STUDYX (FSRS) et du format de cartes.
 * Le cœur algorithmique est en `.mjs` pur (testable sous Node) ; ces types
 * décrivent les formes persistées et échangées avec l’interface.
 */

/** Types de cartes du format v1. */
export type StudyCardType = 'text' | 'cloze' | 'math' | 'visual' | 'vocab' | 'hanzi';

/** États mémoire FSRS. */
export type SrsStateName = 'new' | 'learning' | 'review' | 'relearning';

/** Notes FSRS : 1 = À revoir, 2 = Difficile, 3 = Bien, 4 = Facile. */
export type SrsRating = 1 | 2 | 3 | 4;

/** État mémoire persisté sur une carte (`Flashcard.srs`). */
export interface SrsMemoryRecord {
  state: SrsStateName;
  /** Stabilité FSRS en jours (rétention 0,90). */
  stability: number;
  /** Difficulté FSRS bornée à [1, 10]. */
  difficulty: number;
  elapsedDays: number;
  scheduledDays: number;
  /** Étape d’apprentissage en cours (0 = aucune). */
  learningStep: number;
  reps: number;
  lapses: number;
  lastReview: number | null;
  /** Échéance epoch (ms), identique au champ `due` de la carte. */
  due: number;
}

/** Carte de contenu (format JSON v1, hors stockage). */
export interface StudyCard {
  id: string;
  type: StudyCardType;
  subject: string;
  front: string;
  back: string;
  extra?: string;
  chapter?: string;
  latex?: string;
  svg?: string;
  pinyin?: string;
  translation?: string;
  difficulty?: 1 | 2 | 3 | 4 | 5;
  tags?: string[];
  source?: string;
}

/** Paquet de contenu (fichier JSON v1). */
export interface StudyCardPack {
  format: 'studyx-flashcards';
  version: 1;
  pack: string;
  title: string;
  subject: string;
  language?: string;
  source?: string;
  cards: StudyCard[];
}

/**
 * Journal de réponse (table `cardReviews`) : une ligne par note donnée.
 * Conserve l’état AVANT la note + l’échéance issue de la note.
 */
export interface CardReviewLog {
  id: string;
  cardId: string;
  deckId: string;
  at: number;
  rating: SrsRating;
  /** État de la carte avant la note. */
  state: SrsStateName;
  elapsedDays: number;
  /** Intervalle planifié avant la note (0 = étape d’apprentissage). */
  scheduledDays: number;
  /** Stabilité et difficulté AVANT la note (comme la référence FSRS). */
  stability: number;
  difficulty: number;
  /** Rappel estimé au moment de la note (null = carte neuve). */
  retrievability: number | null;
  /** Intervalle obtenu APRÈS la note (jours, 0 = étape en minutes). */
  intervalDays: number;
  /** Échéance obtenue après la note (epoch ms). */
  dueAfter: number;
  /** Origine : 'memoire' (page dédiée), 'languages', 'mistakes'… */
  source?: string;
}

/** Compteurs d’échéances. */
export interface DueCounts {
  new: number;
  learning: number;
  review: number;
  total: number;
  suspended: number;
  ahead: number;
}

/** Synthèse de l’historique des réponses. */
export interface ReviewHistorySummary {
  total: number;
  byRating: Record<SrsRating, number>;
  byState: Record<SrsStateName, number>;
  reviewLogs: number;
  reviewCorrect: number;
  retention: number | null;
  lapses: number;
  avgIntervalDays: number;
  mature: number;
  distinctDays: number;
  streakDays: number;
  lastAt: number | null;
  firstAt: number | null;
}

/** Élément de prévision d’échéance (un jour local). */
export interface ForecastDay {
  key: string;
  start: number;
  end: number;
  count: number;
  newCount: number;
  reviewCount: number;
  learningCount: number;
  isToday: boolean;
}
