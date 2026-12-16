/**
 * Flashcards : decks, création (utilisateur, erreur, note) et révision.
 * La révision passe désormais par le moteur FSRS-6 (srsService) ; la fonction
 * garde sa signature historique (grade 1–4) pour tous les appelants existants.
 * L’ancien SM-2 borné (intelligence/mastery.scheduleSrs) reste disponible pour
 * les autres consommateurs mais n’est plus utilisé par les flashcards.
 */
import { getDB } from '../database/db';
import { uid } from '../ids';
import { emit } from '../events/bus';
import { addTimelineEvent } from '../database/timelineService';
import { reviewCardFsrs } from './srsService';
import { fingerprint } from '../srs/format.mjs';
import type { Deck, Flashcard, Mistake } from '../types';

export async function dueCards(deckId?: string, limit = 30): Promise<Flashcard[]> {
  const db = getDB();
  const now = Date.now();
  const cards = deckId
    ? await db.flashcards.where('deckId').equals(deckId).toArray()
    : await db.flashcards.toArray();
  return cards
    .filter((c) => !c.suspended && c.due <= now)
    .sort((a, b) => a.due - b.due)
    .slice(0, limit);
}

export async function reviewCard(cardId: string, grade: 1 | 2 | 3 | 4): Promise<Flashcard | null> {
  try {
    const { card } = await reviewCardFsrs(cardId, grade, { source: 'flashcards' });
    return card;
  } catch (error) {
    // Carte introuvable ou note invalide : comportement historique (null).
    if (error instanceof RangeError) throw error;
    return null;
  }
}

export async function createCard(input: {
  deckId: string;
  front: string;
  back: string;
  extra?: string;
  tags?: string[];
  subjectId?: string;
  conceptId?: string;
  mistakeId?: string;
}): Promise<Flashcard> {
  const card: Flashcard = {
    id: uid('fc'),
    deckId: input.deckId,
    front: input.front,
    back: input.back,
    extra: input.extra,
    tags: input.tags ?? [],
    subjectId: input.subjectId,
    conceptId: input.conceptId,
    mistakeId: input.mistakeId,
    createdAt: Date.now(),
    due: Date.now(),
    intervalDays: 0,
    ease: 2.4,
    reps: 0,
    lapses: 0,
    origin: input.mistakeId ? 'erreur' : 'utilisateur',
    cardType: 'text',
    fingerprint: fingerprint({
      subject: input.subjectId ?? '',
      type: 'text',
      front: input.front,
      back: input.back,
    }),
  };
  await getDB().flashcards.put(card);
  emit('flashcard:created', { cardId: card.id, front: card.front });
  return card;
}

export async function createCardFromMistake(mistake: Mistake): Promise<Flashcard> {
  const db = getDB();
  let deck = await db.decks.where('subjectId').equals(mistake.subjectId).first();
  if (!deck) {
    deck = {
      id: uid('deck'),
      name: `Erreurs — ${mistake.title.slice(0, 24)}`,
      subjectId: mistake.subjectId,
      description: 'Deck créé depuis le carnet d’erreurs.',
      createdAt: Date.now(),
    };
    await db.decks.put(deck);
  }
  const card = await createCard({
    deckId: deck.id,
    front: mistake.prompt,
    back: mistake.correctAnswer,
    extra: mistake.explanation,
    tags: ['erreur', mistake.category],
    subjectId: mistake.subjectId,
    conceptId: mistake.conceptId ?? undefined,
    mistakeId: mistake.id,
  });
  await addTimelineEvent({
    module: 'languages',
    kind: 'flashcard',
    title: `Flashcard créée depuis une erreur`,
    detail: mistake.title,
    subjectId: mistake.subjectId,
    conceptIds: mistake.conceptId ? [mistake.conceptId] : [],
  });
  return card;
}

export async function ensureDeck(name: string, opts: { lang?: Deck['lang']; subjectId?: string } = {}): Promise<Deck> {
  const existing = await getDB().decks.filter((d) => d.name === name).first();
  if (existing) return existing;
  const deck: Deck = { id: uid('deck'), name, createdAt: Date.now(), ...opts };
  await getDB().decks.put(deck);
  return deck;
}

export async function deckStats(): Promise<
  Array<{ deck: Deck; total: number; due: number; mastered: number }>
> {
  const db = getDB();
  const [decks, cards] = await Promise.all([db.decks.toArray(), db.flashcards.toArray()]);
  const now = Date.now();
  return decks.map((deck) => {
    const list = cards.filter((c) => c.deckId === deck.id);
    return {
      deck,
      total: list.length,
      due: list.filter((c) => c.due <= now && !c.suspended).length,
      mastered: list.filter((c) => c.intervalDays >= 21).length,
    };
  });
}
