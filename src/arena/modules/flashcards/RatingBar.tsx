/**
 * Barre des quatre notes FSRS avec les délais proposés (aperçu).
 * Composant pur : délais fournis en props par le service.
 */
import React from 'react';

export interface RatingPreview {
  due: number;
  scheduledDays: number;
  state: string;
  delayMs: number;
}

export interface RatingOption {
  grade: 1 | 2 | 3 | 4;
  label: string;
  hint: string;
  tone: 'danger' | 'warn' | 'ok' | 'primary';
}

export const RATING_OPTIONS: RatingOption[] = [
  { grade: 1, label: 'À revoir', hint: 'Je ne savais pas', tone: 'danger' },
  { grade: 2, label: 'Difficile', hint: 'J’ai hésité', tone: 'warn' },
  { grade: 3, label: 'Bien', hint: 'Je savais', tone: 'ok' },
  { grade: 4, label: 'Facile', hint: 'Réponse immédiate', tone: 'primary' },
];

/** Délai lisible : « 10 min », « demain », « 5 j ». */
export function formatShortDelay(delayMs: number): string {
  const minutes = Math.round(delayMs / 60_000);
  if (delayMs < 60_000) return 'à l’instant';
  if (minutes < 60) return `${minutes} min`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours} h`;
  const days = Math.round(hours / 24);
  if (days < 30) return `${days} j`;
  return `${Math.round((days / 30) * 10) / 10} mois`;
}

interface Props {
  /** Aperçu des quatre issues (optionnel : les boutons restent utilisables). */
  preview?: Record<number, RatingPreview | undefined>;
  onRate: (grade: 1 | 2 | 3 | 4) => void;
  disabled?: boolean;
  compact?: boolean;
}

export function RatingBar({ preview, onRate, disabled, compact }: Props) {
  return (
    <div
      className={`srs-rating-bar ${compact ? 'srs-rating-bar-compact' : ''}`}
      role="group"
      aria-label="Noter la carte"
    >
      {RATING_OPTIONS.map((option) => {
        const delay = preview?.[option.grade]?.due;
        return (
          <button
            key={option.grade}
            type="button"
            className={`srs-rating srs-rating-${option.tone}`}
            disabled={disabled}
            onClick={() => onRate(option.grade)}
            title={`${option.label} — ${option.hint} (touche ${option.grade})`}
          >
            <span className="srs-rating-label">{option.label}</span>
            {!compact ? (
              <span className="srs-rating-delay">
                {delay ? formatShortDelay(delay - Date.now()) : option.hint}
              </span>
            ) : null}
          </button>
        );
      })}
    </div>
  );
}

export default RatingBar;
