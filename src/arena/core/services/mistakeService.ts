/** Carnet d'erreurs : création (auto/manuelle), révision espacée, statuts. */
import { getDB } from '../database/db';
import { DAY_MS, uid } from '../ids';
import { emit } from '../events/bus';
import { classifyMistake } from '../../intelligence';
import { addTimelineEvent } from '../database/timelineService';
import { recomputeConceptMastery } from './masteryService';
import type { Attempt, Exercise, Mistake, MistakeCategory, MistakeStatus } from '../types';

/** Une erreur n'est maîtrisée qu'après 3 réussites consécutives. */
export const SUCCESSES_TO_MASTER = 3;

export function statusFor(reviews: Mistake['reviews']): {
  status: MistakeStatus;
  consecutiveSuccess: number;
} {
  let streak = 0;
  for (let i = reviews.length - 1; i >= 0; i--) {
    if (reviews[i].outcome === 'reussi') streak += 1;
    else break;
  }
  if (streak >= SUCCESSES_TO_MASTER) return { status: 'maitrise', consecutiveSuccess: streak };
  if (streak >= 1) return { status: 'en-progression', consecutiveSuccess: streak };
  return { status: 'a-revoir', consecutiveSuccess: streak };
}

function nextIntervalDays(streak: number): number {
  return [1, 2, 4, 7, 14, 30][Math.min(streak, 5)];
}

export async function createMistakeFromAttempt(input: {
  id?: string;
  attempt: Attempt;
  exercise: Pick<Exercise, 'id' | 'conceptId' | 'subjectId' | 'chapterId' | 'title' | 'prompt' | 'answer' | 'solution'>;
  given: string;
}): Promise<string> {
  const db = getDB();
  if (input.id && await db.mistakes.get(input.id)) return input.id;
  const { category, confidence } = classifyMistake({
    prompt: input.exercise.prompt,
    givenAnswer: input.given,
    correctAnswer: input.exercise.answer,
  });
  const now = Date.now();
  const mistake: Mistake = {
    id: input.id ?? uid('ms'),
    subjectId: input.exercise.subjectId,
    chapterId: input.exercise.chapterId ?? null,
    conceptId: input.exercise.conceptId ?? null,
    exerciseId: input.exercise.id,
    title: input.exercise.title,
    prompt: input.exercise.prompt,
    givenAnswer: input.given || '(réponse vide)',
    correctAnswer: input.exercise.answer,
    explanation: input.exercise.solution.join('\n'),
    method: '',
    category,
    createdAt: now,
    updatedAt: now,
    status: 'a-revoir',
    reviews: [],
    nextReviewAt: now + DAY_MS,
    consecutiveSuccess: 0,
    origin: 'auto',
  };
  await db.mistakes.put(mistake);
  emit('mistake:created', { mistakeId: mistake.id, conceptId: mistake.conceptId, subjectId: mistake.subjectId });
  emit('mistake:classified', { mistakeId: mistake.id });
  console.debug(`[mistakes] classement heuristique : ${category} (confiance ${confidence})`);
  await addTimelineEvent({
    module: 'mistakes',
    kind: 'erreur',
    title: mistake.title,
    detail: `Nouvelle erreur — ${category}`,
    subjectId: mistake.subjectId,
    conceptIds: mistake.conceptId ? [mistake.conceptId] : [],
  });
  return mistake.id;
}

export interface ManualMistakeInput {
  subjectId: string;
  chapterId?: string | null;
  conceptId?: string | null;
  title: string;
  prompt: string;
  givenAnswer: string;
  correctAnswer: string;
  explanation?: string;
  method?: string;
  category: MistakeCategory;
}

export async function createManualMistake(input: ManualMistakeInput): Promise<Mistake> {
  const now = Date.now();
  const mistake: Mistake = {
    id: uid('ms'),
    subjectId: input.subjectId,
    chapterId: input.chapterId ?? null,
    conceptId: input.conceptId ?? null,
    exerciseId: null,
    title: input.title,
    prompt: input.prompt,
    givenAnswer: input.givenAnswer,
    correctAnswer: input.correctAnswer,
    explanation: input.explanation ?? '',
    method: input.method ?? '',
    category: input.category,
    createdAt: now,
    updatedAt: now,
    status: 'a-revoir',
    reviews: [],
    nextReviewAt: now + DAY_MS,
    consecutiveSuccess: 0,
    origin: 'manuel',
  };
  await getDB().mistakes.put(mistake);
  emit('mistake:created', { mistakeId: mistake.id, conceptId: mistake.conceptId, subjectId: mistake.subjectId });
  return mistake;
}

export async function reviewMistake(
  id: string,
  outcome: 'reussi' | 'echoue',
  note?: string,
  reviewId?: string,
): Promise<Mistake | null> {
  const db = getDB();
  const mistake = await db.mistakes.get(id);
  if (!mistake) return null;
  if (reviewId && mistake.reviews.some(review => review.id === reviewId)) return mistake;
  const reviews = [...mistake.reviews, { id: reviewId, at: Date.now(), outcome, note }];
  const { status, consecutiveSuccess } = statusFor(reviews);
  const interval = outcome === 'reussi' ? nextIntervalDays(consecutiveSuccess) : 1;
  const updated: Mistake = {
    ...mistake,
    reviews,
    status,
    consecutiveSuccess,
    nextReviewAt: Date.now() + interval * DAY_MS,
    updatedAt: Date.now(),
  };
  await db.mistakes.put(updated);
  if (updated.conceptId) await recomputeConceptMastery(updated.conceptId);
  if (status === 'maitrise') emit('mistake:resolved', { mistakeId: id });
  await addTimelineEvent({
    module: 'mistakes',
    kind: 'revision-erreur',
    title: updated.title,
    detail: outcome === 'reussi' ? 'Réussie — progression' : 'Encore échouée — à revoir',
    subjectId: updated.subjectId,
    conceptIds: updated.conceptId ? [updated.conceptId] : [],
  });
  return updated;
}

export async function dueMistakes(limit = 20): Promise<Mistake[]> {
  const now = Date.now();
  const all = await getDB().mistakes.toArray();
  return all
    .filter((m) => m.status !== 'maitrise' && m.nextReviewAt <= now)
    .sort((a, b) => a.nextReviewAt - b.nextReviewAt)
    .slice(0, limit);
}

export async function recurringMistakes(): Promise<
  Array<{ category: MistakeCategory; count: number; conceptIds: string[]; title: string }>
> {
  const mistakes = await getDB().mistakes.toArray();
  const open = mistakes.filter((m) => m.status !== 'maitrise');
  const groups = new Map<MistakeCategory, Mistake[]>();
  for (const m of open) {
    groups.set(m.category, [...(groups.get(m.category) ?? []), m]);
  }
  const labels: Record<MistakeCategory, string> = {
    calcul: 'Erreurs de calcul',
    comprehension: 'Compréhension de la consigne',
    methode: 'Méthode',
    memorisation: 'Mémorisation',
    inattention: 'Inattention',
  };
  return Array.from(groups.entries())
    .filter(([, list]) => list.length >= 2)
    .map(([category, list]) => ({
      category,
      count: list.length,
      conceptIds: Array.from(new Set(list.map((m) => m.conceptId).filter((x): x is string => !!x))),
      title: labels[category],
    }))
    .sort((a, b) => b.count - a.count);
}

/** Exercice similaire : même notion, autre exercice, ou généré depuis un modèle. */
export async function similarExercises(mistake: Mistake, limit = 3): Promise<
  Array<{ kind: 'existant'; exercise: Exercise } | { kind: 'genere'; generator: string; prompt: string; answer: string; solution: string[] }>
> {
  const db = getDB();
  const out: Array<
    { kind: 'existant'; exercise: Exercise } | { kind: 'genere'; generator: string; prompt: string; answer: string; solution: string[] }
  > = [];
  if (mistake.conceptId) {
    const existing = (await db.exercises.toArray()).filter(
      (e) => e.conceptId === mistake.conceptId && e.id !== mistake.exerciseId,
    );
    for (const exercise of existing.slice(0, limit)) out.push({ kind: 'existant', exercise });
  }
  if (out.length < limit) {
    const subject = mistake.subjectId;
    const generatorBySubject: Record<string, string> = {
      math: mistake.category === 'calcul' ? 'linear-equation' : 'percentage',
      snt: 'python-loop-count',
      en: 'percentage',
    };
    const generator = generatorBySubject[subject];
    if (generator) {
      const { generateExercise } = await import('../../intelligence');
      const generated = generateExercise(generator, 2, Math.random());
      if (generated) {
        out.push({ kind: 'genere', generator, prompt: generated.prompt, answer: generated.answer, solution: generated.solution });
      }
    }
  }
  return out.slice(0, limit);
}
