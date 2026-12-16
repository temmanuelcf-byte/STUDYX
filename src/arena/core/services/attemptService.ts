/**
 * Enregistrement d'une tentative d'exercice.
 * Chaîne sans couplage : tentative → maîtrise → (erreur éventuelle) → événement.
 * Les modules (Math, Languages, Code, Brain, Mistakes) passent tous par ici.
 */
import { getDB } from '../database/db';
import { uid } from '../ids';
import { emit } from '../events/bus';
import { recomputeConceptMastery } from './masteryService';
import { createMistakeFromAttempt } from './mistakeService';
import { addTimelineEvent } from '../database/timelineService';
import { answersMatch } from '../ids';
import type { Attempt, AttemptSource, Exercise } from '../types';

export interface RecordAttemptInput {
  exercise: Pick<
    Exercise,
    'id' | 'conceptId' | 'subjectId' | 'chapterId' | 'title' | 'prompt' | 'answer' | 'solution' | 'difficulty'
  > & { alternatives?: string[] };
  given: string;
  source: AttemptSource;
  hintsUsed?: number;
  durationMs: number;
  sessionId?: string;
  /** Vérité déjà évaluée par un moteur spécialisé (STUDYX Sessions). */
  correctOverride?: boolean;
  /** Désactive la création automatique d'une erreur (contrôle noté rapide…). */
  skipMistake?: boolean;
}

export interface RecordAttemptResult {
  attempt: Attempt;
  correct: boolean;
  mistakeId: string | null;
  masteryScore: number | null;
}

export async function recordAttempt(input: RecordAttemptInput): Promise<RecordAttemptResult> {
  const db = getDB();
  const correct = input.correctOverride ?? answersMatch(input.given, input.exercise.answer, input.exercise.alternatives ?? []);
  const attempt: Attempt = {
    id: uid('att'),
    exerciseId: input.exercise.id,
    conceptId: input.exercise.conceptId ?? null,
    subjectId: input.exercise.subjectId ?? null,
    at: Date.now(),
    correct,
    givenAnswer: input.given,
    hintsUsed: Math.max(0, input.hintsUsed ?? 0),
    durationMs: Math.max(0, Math.round(input.durationMs)),
    difficulty: input.exercise.difficulty ?? 2,
    source: input.source,
    sessionId: input.sessionId,
  };
  await db.attempts.put(attempt);

  let masteryScore: number | null = null;
  if (attempt.conceptId) {
    const record = await recomputeConceptMastery(attempt.conceptId);
    masteryScore = record?.score ?? null;
    emit('mastery:updated', { conceptId: attempt.conceptId, score: masteryScore });
  }

  let mistakeId: string | null = null;
  if (!correct && !input.skipMistake) {
    mistakeId = await createMistakeFromAttempt({
      attempt,
      exercise: input.exercise,
      given: input.given,
    });
  }

  emit('attempt:recorded', {
    exerciseId: attempt.exerciseId,
    conceptId: attempt.conceptId,
    subjectId: attempt.subjectId,
    correct,
    givenAnswer: attempt.givenAnswer,
    expectedAnswer: input.exercise.answer,
    exerciseTitle: input.exercise.title,
    prompt: input.exercise.prompt,
    solution: input.exercise.solution,
    hintsUsed: attempt.hintsUsed,
    durationMs: attempt.durationMs,
    difficulty: attempt.difficulty,
    source: attempt.source,
    chapterId: input.exercise.chapterId,
  });

  await addTimelineEvent({
    module:
      input.source === 'math'
        ? 'math'
        : input.source === 'code'
          ? 'code'
          : input.source === 'languages'
            ? 'languages'
            : input.source === 'atlas'
              ? 'atlas'
              : input.source === 'sessions'
                ? 'sessions'
                : 'brain',
    kind: 'exercice',
    title: input.exercise.title,
    detail: correct ? 'Réussi' : 'Échec — erreur enregistrée dans Mistakes',
    subjectId: attempt.subjectId,
    conceptIds: attempt.conceptId ? [attempt.conceptId] : [],
    durationMs: attempt.durationMs,
  });

  return { attempt, correct, mistakeId, masteryScore };
}

export async function recordManualAttempt(input: {
  conceptId: string;
  correct: boolean;
  source: AttemptSource;
  exerciseId?: string;
}): Promise<void> {
  const db = getDB();
  const concept = await db.concepts.get(input.conceptId);
  if (!concept) return;
  await db.attempts.put({
    id: uid('att'),
    exerciseId: input.exerciseId ?? `manual_${input.conceptId}`,
    conceptId: concept.id,
    subjectId: concept.subjectId,
    at: Date.now(),
    correct: input.correct,
    givenAnswer: input.correct ? 'réussi' : 'échec',
    hintsUsed: 0,
    durationMs: 0,
    difficulty: 2,
    source: input.source,
  });
  await recomputeConceptMastery(concept.id);
}
