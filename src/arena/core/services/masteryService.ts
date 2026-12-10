/** Service de maîtrise : lecture, agrégation, recalcul idempotent. */
import { getDB } from '../database/db';
import { DAY_MS, clamp } from '../ids';
import { computeMastery, isForgotten, suggestIntervalDays, type MasteryBreakdown } from '../../intelligence/mastery';
import type { Attempt, MasteryRecord, Subject } from '../types';

export async function getConceptBreakdown(conceptId: string): Promise<MasteryBreakdown> {
  const db = getDB();
  const attempts = await db.attempts.where('conceptId').equals(conceptId).toArray();
  return computeMastery(attempts);
}

export async function recomputeConceptMastery(conceptId: string): Promise<MasteryRecord | null> {
  const db = getDB();
  const concept = await db.concepts.get(conceptId);
  if (!concept) return null;
  const attempts = await db.attempts.where('conceptId').equals(conceptId).sortBy('at');
  if (!attempts.length) {
    const existing = await db.mastery.get(conceptId);
    if (existing) {
      const cleared: MasteryRecord = {
        ...existing,
        score: null,
        attempts: 0,
        correct: 0,
        updatedAt: Date.now(),
        history: [],
      };
      await db.mastery.put(cleared);
      return cleared;
    }
    return null;
  }
  const breakdown = computeMastery(attempts);
  const previous = await db.mastery.get(conceptId);
  const last = attempts[attempts.length - 1].at;
  const intervalDays = suggestIntervalDays(breakdown.score, breakdown.attempts);
  const record: MasteryRecord = {
    conceptId,
    subjectId: concept.subjectId,
    chapterId: concept.chapterId,
    score: breakdown.score,
    attempts: breakdown.attempts,
    correct: breakdown.correct,
    hintsUsed: attempts.reduce((s, a) => s + a.hintsUsed, 0),
    weightedAccuracy: breakdown.components[0]?.value ?? 0,
    lastPracticedAt: last,
    nextReviewAt: last + intervalDays * DAY_MS,
    intervalDays,
    ease: previous?.ease ?? 2.4,
    history: [
      ...(previous?.history ?? []).slice(-60),
      { at: Date.now(), score: breakdown.score ?? 0 },
    ],
    updatedAt: Date.now(),
  };
  await db.mastery.put(record);
  return record;
}

export interface AggregateMastery {
  score: number | null;
  evaluated: number;
  total: number;
  distribution: Record<'non-evalue' | 'fragile' | 'en-cours' | 'solide' | 'maitrise', number>;
}

export function aggregate(records: MasteryRecord[], totalConcepts: number): AggregateMastery {
  const evaluatedRecords = records.filter((r) => r.score !== null);
  const score = evaluatedRecords.length
    ? Math.round(evaluatedRecords.reduce((s, r) => s + (r.score ?? 0), 0) / evaluatedRecords.length)
    : null;
  const distribution = { 'non-evalue': 0, fragile: 0, 'en-cours': 0, solide: 0, maitrise: 0 };
  for (const r of records) {
    const s = r.score;
    if (s === null) distribution['non-evalue'] += 1;
    else if (s >= 85) distribution.maitrise += 1;
    else if (s >= 65) distribution.solide += 1;
    else if (s >= 45) distribution['en-cours'] += 1;
    else distribution.fragile += 1;
  }
  distribution['non-evalue'] += Math.max(0, totalConcepts - records.length);
  return { score, evaluated: evaluatedRecords.length, total: totalConcepts, distribution };
}

export async function subjectMastery(nowTs = Date.now()): Promise<
  Array<{ subject: Subject; average: number | null; evaluated: number; total: number; weakest: MasteryRecord[]; forgotten: MasteryRecord[] }>
> {
  const db = getDB();
  const [subjects, concepts, records] = await Promise.all([
    db.subjects.orderBy('order').toArray(),
    db.concepts.toArray(),
    db.mastery.toArray(),
  ]);
  const recMap = new Map(records.map((r) => [r.conceptId, r]));
  return subjects.map((subject) => {
    const subjectConcepts = concepts.filter((c) => c.subjectId === subject.id);
    const subjectRecords = subjectConcepts
      .map((c) => recMap.get(c.id))
      .filter((r): r is MasteryRecord => !!r);
    const evaluated = subjectRecords.filter((r) => r.score !== null);
    const average = evaluated.length
      ? Math.round(evaluated.reduce((s, r) => s + (r.score ?? 0), 0) / evaluated.length)
      : null;
    return {
      subject,
      average,
      evaluated: evaluated.length,
      total: subjectConcepts.length,
      weakest: evaluated.filter((r) => (r.score ?? 0) < 60).sort((a, b) => (a.score ?? 0) - (b.score ?? 0)).slice(0, 5),
      forgotten: evaluated.filter((r) => isForgotten(r, nowTs)).slice(0, 5),
    };
  });
}

export function progressDelta(history: Array<{ at: number; score: number }>, days = 7): number | null {
  if (history.length < 2) return null;
  const cutoff = Date.now() - days * DAY_MS;
  const recent = history.filter((h) => h.at >= cutoff);
  if (recent.length < 2) return null;
  const first = recent[0].score;
  const last = recent[recent.length - 1].score;
  return Math.round(last - first);
}

export function heatColor(score: number | null): string {
  if (score === null) return 'bg-surface-3';
  if (score >= 85) return 'bg-ok';
  if (score >= 65) return 'bg-primary';
  if (score >= 45) return 'bg-warn';
  return 'bg-danger';
}

/**
 * Couleur concrète pour une case de la carte thermique.
 * Utilisée en style inline : une classe Tailwind dynamique (`bg-warn`) n'est pas
 * toujours générée à la compilation, alors qu'un style inline est toujours appliqué.
 */
export function heatColorVar(score: number | null): string {
  if (score === null) return 'var(--surface-3)';
  if (score >= 85) return 'var(--ok)';
  if (score >= 65) return 'var(--primary)';
  if (score >= 45) return 'var(--warn)';
  return 'var(--danger)';
}

export function heatOpacity(score: number | null): number {
  if (score === null) return 1;
  return clamp(0.35 + score / 160, 0.35, 1);
}

export async function reviewQueue(limit = 20): Promise<MasteryRecord[]> {
  const db = getDB();
  const now = Date.now();
  const due = await db.mastery
    .filter((r) => r.score !== null && !!r.nextReviewAt && r.nextReviewAt <= now)
    .toArray();
  return due.sort((a, b) => (a.score ?? 0) - (b.score ?? 0)).slice(0, limit);
}

export async function attemptsFor(conceptIds: string[]): Promise<Attempt[]> {
  if (!conceptIds.length) return [];
  return getDB().attempts.where('conceptId').anyOf(conceptIds).toArray();
}
