/**
 * Moteur de maîtrise local, déterministe et explicable.
 * Le score est une ESTIMATION (0–100) — jamais une mesure de l'intelligence.
 * Il est décomposé en composantes affichées à l'élève.
 */
import type { Attempt, MasteryRecord } from '../core/types';
import { DAY_MS, clamp } from '../core/ids';

export interface MasteryComponent {
  key: 'exactitude' | 'difficulte' | 'regularite' | 'anciennete' | 'indices';
  label: string;
  weight: number;
  /** Valeur normalisée 0–1. */
  value: number;
  detail: string;
}

export interface MasteryBreakdown {
  score: number | null;
  components: MasteryComponent[];
  attempts: number;
  correct: number;
  confidence: 'faible' | 'moyenne' | 'élevée';
  label: MasteryLabel;
}

export type MasteryLabel = 'non-evalue' | 'fragile' | 'en-cours' | 'solide' | 'maitrise';

export const MASTERY_LABELS: Record<MasteryLabel, { name: string; chip: string; hint: string }> = {
  'non-evalue': { name: 'Non évaluée', chip: 'chip', hint: 'Aucune tentative enregistrée : ce n’est pas un 0.' },
  fragile: { name: 'Fragile', chip: 'chip-danger', hint: 'Moins de 45 % : à retravailler rapidement.' },
  'en-cours': { name: 'En cours', chip: 'chip-warn', hint: 'Entre 45 et 64 % : consolidation nécessaire.' },
  solide: { name: 'Solide', chip: 'chip-primary', hint: 'Entre 65 et 84 % : bonne maîtrise.' },
  maitrise: { name: 'Maîtrisée', chip: 'chip-ok', hint: '85 % et plus, avec réussites récentes.' },
};

/** Écart de décroissance très doux : 3 points max après 30 jours sans pratique. */
function stalenessFactor(daysSinceLastPractice: number): number {
  if (daysSinceLastPractice <= 0) return 0;
  return clamp(Math.log2(1 + daysSinceLastPractice / 7) * 0.04, 0, 0.12);
}

export function labelFromScore(score: number | null): MasteryLabel {
  if (score === null) return 'non-evalue';
  if (score >= 85) return 'maitrise';
  if (score >= 65) return 'solide';
  if (score >= 45) return 'en-cours';
  return 'fragile';
}

export function computeMastery(
  attempts: Attempt[],
  record?: Pick<MasteryRecord, 'history' | 'lastPracticedAt'> | null,
  nowTs: number = Date.now(),
): MasteryBreakdown {
  if (!attempts.length) {
    return {
      score: null,
      components: [],
      attempts: 0,
      correct: 0,
      confidence: 'faible',
      label: 'non-evalue',
    };
  }
  const sorted = [...attempts].sort((a, b) => a.at - b.at);
  // Pondération par récence : demi-vie de 14 jours.
  const HALF_LIFE = 14 * DAY_MS;
  let weightSum = 0;
  let weightedCorrect = 0;
  let difficultyWeighted = 0;
  let hintsUsed = 0;
  for (const a of sorted) {
    const age = Math.max(0, nowTs - a.at);
    const w = Math.pow(0.5, age / HALF_LIFE);
    weightSum += w;
    weightedCorrect += w * (a.correct ? 1 : 0);
    difficultyWeighted += w * (a.correct ? a.difficulty / 5 : 0);
    hintsUsed += a.hintsUsed;
  }
  const accuracy = weightSum > 0 ? weightedCorrect / weightSum : 0;
  const difficulty = weightSum > 0 ? difficultyWeighted / weightSum : 0;

  // Régularité : réussites consécutives récentes + constance des sessions.
  let streak = 0;
  for (let i = sorted.length - 1; i >= 0; i--) {
    if (sorted[i].correct) streak += 1;
    else break;
  }
  const streakFactor = clamp(streak / 4, 0, 1);
  const distinctDays = new Set(sorted.map((a) => new Date(a.at).toDateString())).size;
  const regularity = clamp(0.6 * streakFactor + 0.4 * clamp(distinctDays / 3, 0, 1), 0, 1);

  // Indices : pénalité douce, jamais un jugement.
  const hintRate = hintsUsed / sorted.length;
  const hints = clamp(1 - clamp(hintRate / 3, 0, 1), 0, 1);

  // Ancienneté : légère décroissance si la notion n'est plus pratiquée.
  const lastAt = sorted[sorted.length - 1].at;
  const daysSince = (nowTs - lastAt) / DAY_MS;
  const freshness = 1 - stalenessFactor(daysSince);

  const raw =
    0.62 * accuracy + 0.12 * difficulty + 0.12 * regularity + 0.09 * hints + 0.05 * freshness;
  const score = Math.round(clamp(raw * 100, 0, 100));

  const confidence: MasteryBreakdown['confidence'] =
    sorted.length >= 8 ? 'élevée' : sorted.length >= 3 ? 'moyenne' : 'faible';

  return {
    score,
    label: labelFromScore(score),
    attempts: sorted.length,
    correct: sorted.filter((a) => a.correct).length,
    confidence,
    components: [
      {
        key: 'exactitude',
        label: 'Exactitude pondérée',
        weight: 0.62,
        value: accuracy,
        detail: `${Math.round(accuracy * 100)} % de réussite, les essais récents comptant davantage.`,
      },
      {
        key: 'difficulte',
        label: 'Difficulté des exercices réussis',
        weight: 0.12,
        value: difficulty,
        detail: 'Réussir des exercices difficiles renforce l’estimation.',
      },
      {
        key: 'regularite',
        label: 'Régularité des réussites',
        weight: 0.12,
        value: regularity,
        detail: `${streak} réussite(s) consécutive(s), ${distinctDays} jour(s) de pratique distincts.`,
      },
      {
        key: 'indices',
        label: 'Autonomie (indices)',
        weight: 0.09,
        value: hints,
        detail: hintsUsed === 0 ? 'Aucun indice utilisé.' : `${hintsUsed} indice(s) utilisé(s) au total : impact léger.`,
      },
      {
        key: 'anciennete',
        label: 'Fraîcheur',
        weight: 0.05,
        value: freshness,
        detail:
          daysSince < 1
            ? 'Pratiquée aujourd’hui.'
            : `Dernière pratique il y a ${Math.round(daysSince)} jour(s) : décroissance douce.`,
      },
    ],
  };
}

/** Intervalle de révision espaçée proposé (en jours) selon le score. */
export function suggestIntervalDays(score: number | null, attempts: number): number {
  if (score === null) return 1;
  if (attempts < 2) return 1;
  if (score >= 90) return 14;
  if (score >= 80) return 10;
  if (score >= 70) return 7;
  if (score >= 55) return 4;
  if (score >= 40) return 2;
  return 1;
}

/** SM-2 simplifié borné — utilisé pour les flashcards. */
export interface SrsState {
  intervalDays: number;
  ease: number;
  reps: number;
  lapses: number;
}

export function scheduleSrs(state: SrsState, grade: 1 | 2 | 3 | 4): SrsState & { delayDays: number } {
  let { intervalDays, ease, reps, lapses } = state;
  ease = clamp(ease, 1.3, 2.8);
  if (grade === 1) {
    lapses += 1;
    reps = 0;
    intervalDays = 1;
    ease = clamp(ease - 0.25, 1.3, 2.8);
  } else if (grade === 2) {
    lapses += 1;
    reps = 0;
    intervalDays = 2;
    ease = clamp(ease - 0.1, 1.3, 2.8);
  } else {
    reps += 1;
    ease = clamp(ease + (grade === 4 ? 0.1 : 0.02), 1.3, 2.8);
    if (reps === 1) intervalDays = 1;
    else if (reps === 2) intervalDays = grade === 4 ? 4 : 3;
    else intervalDays = clamp(Math.round(intervalDays * ease * (grade === 4 ? 1.15 : 1)), 2, 120);
  }
  return { intervalDays, ease, reps, lapses, delayDays: intervalDays };
}

export function isForgotten(record: MasteryRecord, nowTs: number = Date.now()): boolean {
  if (record.score === null || record.attempts < 2) return false;
  const last = record.lastPracticedAt ?? record.updatedAt;
  return nowTs - last > 21 * DAY_MS && record.score < 70;
}
