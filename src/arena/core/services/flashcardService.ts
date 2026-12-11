/** Flashcards : répétition espacée SM-2 borné, decks, pont vers Mistakes. */
import { getDB } from '../database/db';
import { DAY_MS, uid } from '../ids';
import { emit } from '../events/bus';
import { scheduleSrs } from '../../intelligence/mastery';
import { addTimelineEvent } from '../database/timelineService';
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
  const db = getDB();
  const card = await db.flashcards.get(cardId);
  if (!card) return null;
  const next = scheduleSrs(
    { intervalDays: card.intervalDays, ease: card.ease, reps: card.reps, lapses: card.lapses },
    grade,
  );
  const updated: Flashcard = {
    ...card,
    intervalDays: next.intervalDays,
    ease: next.ease,
    reps: next.reps,
    lapses: next.lapses,
    due: Date.now() + next.delayDays * DAY_MS,
  };
  await db.flashcards.put(updated);
  emit('flashcard:reviewed', { cardId, grade, deckId: card.deckId });
  return updated;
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
