/**
 * Connexion STUDYX Sessions → noyau Arena.
 *
 * Une séance peut introduire des notions absentes du graphe Brain et des
 * matières absentes de la base locale (PC, SVT, EMC, SES). Ce module crée les
 * enregistrements manquants de façon idempotente, puis alimente Flashcards et
 * Timeline. Les tentatives, elles, passent par `recordAttempt` : Mastery et
 * Mistakes restent donc les seuls responsables de leur propre mise à jour.
 */
import { getDB } from '../arena/core/database/db';
import { addTimelineEvent } from '../arena/core/database/timelineService';
import { createCard, ensureDeck } from '../arena/core/services/flashcardService';
import { emit } from '../arena/core/events/bus';
import type { Chapter, Concept, Subject } from '../arena/core/types';
import type { StudyxSession } from './types';

const SUBJECT_ICONS: Record<string, string> = {
  math: 'Sigma',
  fr: 'BookText',
  pc: 'FlaskConical',
  svt: 'Leaf',
  hg: 'Globe2',
  emc: 'Scale',
  en: 'Languages',
  zh: 'PenLine',
  snt: 'Terminal',
  ses: 'TrendingUp',
};

const SUBJECT_TONES: Record<string, string> = {
  math: 'primary',
  fr: 'violet',
  pc: 'ok',
  svt: 'ok',
  hg: 'warn',
  emc: 'warn',
  en: 'primary',
  zh: 'danger',
  snt: 'primary',
  ses: 'warn',
};

let lastSyncedSession: string | null = null;

/** Crée matière, chapitre et notions manquants ; renvoie les ids de notions. */
export async function ensureSessionGraph(session: StudyxSession): Promise<string[]> {
  const db = getDB();
  const now = Date.now();
  const subjectId = session.subject.id;

  const existingSubject = await db.subjects.get(subjectId);
  if (!existingSubject) {
    const subject: Subject = {
      id: subjectId,
      name: session.subject.label,
      short: session.subject.short,
      icon: SUBJECT_ICONS[subjectId] ?? 'BookOpen',
      color: SUBJECT_TONES[subjectId] ?? 'primary',
      order: 20 + Math.max(0, Object.keys(SUBJECT_ICONS).indexOf(subjectId)),
    };
    await db.subjects.put(subject);
  }

  const existingChapter = await db.chapters.get(session.chapter.id);
  if (!existingChapter) {
    const chapter: Chapter = {
      id: session.chapter.id,
      subjectId,
      name: session.chapter.title,
      description: session.chapter.domain
        ? `${session.chapter.domain} · séance ${String(session.order).padStart(2, '0')}`
        : `Séance ${String(session.order).padStart(2, '0')}`,
      order: session.chapter.order,
    };
    await db.chapters.put(chapter);
  }

  const concepts = session.integrations.brain.concepts;
  const conceptIds: string[] = [];
  for (const [index, concept] of concepts.entries()) {
    const existing = await db.concepts.get(concept.id);
    if (existing) {
      conceptIds.push(existing.id);
      continue;
    }
    const record: Concept = {
      id: concept.id,
      subjectId,
      chapterId: session.chapter.id,
      title: concept.label,
      description: `Notion travaillée dans la séance « ${session.title} ».`,
      prerequisiteIds: concept.prerequisiteIds,
      resources: [{ type: 'ce', label: session.title, refId: session.id }],
      position: { x: 80 + (index % 4) * 220, y: 80 + Math.floor(index / 4) * 150 },
      createdAt: now,
      updatedAt: now,
    };
    await db.concepts.put(record);
    conceptIds.push(record.id);
    emit('concept:created', { conceptId: record.id, subjectId });
  }
  return [...new Set(conceptIds)];
}

/** Ajoute les flashcards de la séance au deck de la matière, sans doublon. */
export async function ensureSessionFlashcards(session: StudyxSession): Promise<number> {
  const db = getDB();
  const deck = await ensureDeck(session.integrations.flashcards.deck, {
    subjectId: session.subject.id,
  });
  const existing = await db.flashcards.where('deckId').equals(deck.id).toArray();
  const known = new Set(existing.map((card) => `${card.front}::${card.back}`));
  let created = 0;
  for (const card of session.integrations.flashcards.cards) {
    const key = `${card.front}::${card.back}`;
    if (known.has(key)) continue;
    await createCard({
      deckId: deck.id,
      front: card.front,
      back: card.back,
      extra: card.extra,
      tags: ['sessions', session.id],
      subjectId: session.subject.id,
      conceptId: session.integrations.mastery.conceptIds[0],
    });
    known.add(key);
    created += 1;
  }
  return created;
}

export interface SessionSyncResult {
  concepts: number;
  flashcards: number;
}

/** Prépare le graphe et les cartes une seule fois par séance dans la session. */
export async function syncSession(session: StudyxSession): Promise<SessionSyncResult> {
  if (lastSyncedSession === session.id) return { concepts: 0, flashcards: 0 };
  const conceptIds = await ensureSessionGraph(session);
  const flashcards = await ensureSessionFlashcards(session);
  lastSyncedSession = session.id;
  return { concepts: conceptIds.length, flashcards };
}

/** Écrit la fin de séance dans Timeline (une seule ligne, lisible). */
export async function logSessionFinished(input: {
  session: StudyxSession;
  score: number;
  correct: number;
  total: number;
  durationMs: number;
  mode: string;
}): Promise<void> {
  await addTimelineEvent({
    module: 'sessions',
    kind: 'seance',
    title: `Séance terminée — ${input.session.title}`,
    detail: `${input.score} % · ${input.correct}/${input.total} · mode ${input.mode}`,
    subjectId: input.session.subject.id,
    conceptIds: input.session.integrations.mastery.conceptIds,
    durationMs: input.durationMs,
    payload: { sessionId: input.session.id, mode: input.mode, score: input.score },
  });
}
