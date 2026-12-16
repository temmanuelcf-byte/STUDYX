/**
 * Panneau d’historique des réponses (statistiques issues du journal FSRS).
 * Composant pur : reçoit un `ReviewHistorySummary` en props.
 */
import React from 'react';
import type { ReviewHistorySummary } from '../../core/srs/types';

const RATING_LABELS: Record<number, string> = {
  1: 'À revoir',
  2: 'Difficile',
  3: 'Bien',
  4: 'Facile',
};

interface Props {
  summary: ReviewHistorySummary;
}

function Stat({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <div className="srs-stat">
      <span className="srs-stat-value">{value}</span>
      <span className="srs-stat-label">{label}</span>
      {hint ? <span className="srs-stat-hint">{hint}</span> : null}
    </div>
  );
}

export function HistoryPanel({ summary }: Props) {
  const retention =
    summary.retention === null ? '—' : `${Math.round(summary.retention * 100)} %`;
  const maxRating = Math.max(1, ...Object.values(summary.byRating));

  return (
    <div className="srs-history">
      <div className="srs-stats-grid">
        <Stat label="Réponses enregistrées" value={String(summary.total)} />
        <Stat
          label="Rétention observée"
          value={retention}
          hint={
            summary.reviewLogs
              ? `${summary.reviewCorrect}/${summary.reviewLogs} revues réussies`
              : 'Pas encore de revue planifiée'
          }
        />
        <Stat label="Oublis (lapses)" value={String(summary.lapses)} hint="Notes « À revoir » en révision" />
        <Stat
          label="Série en cours"
          value={`${summary.streakDays} j`}
          hint={`${summary.distinctDays} jours d’activité`}
        />
        <Stat
          label="Intervalle moyen"
          value={summary.avgIntervalDays ? `${summary.avgIntervalDays} j` : '—'}
          hint="Sur les revues planifiées"
        />
        <Stat label="Cartes mûres" value={String(summary.mature)} hint="Intervalles ≥ 21 jours" />
      </div>

      <div className="srs-rating-distribution" aria-label="Répartition des notes">
        {[1, 2, 3, 4].map((grade) => {
          const count = summary.byRating[grade as 1 | 2 | 3 | 4] ?? 0;
          return (
            <div key={grade} className="srs-rating-row">
              <span className="srs-rating-row-label">{RATING_LABELS[grade]}</span>
              <div className="srs-rating-row-track" aria-hidden="true">
                <div
                  className={`srs-rating-row-fill srs-rating-fill-${grade}`}
                  style={{ width: `${(count / maxRating) * 100}%` }}
                />
              </div>
              <span className="srs-rating-row-count">{count}</span>
            </div>
          );
        })}
      </div>

      <p className="srs-history-note">
        {summary.lastAt
          ? `Dernière réponse : ${new Date(summary.lastAt).toLocaleString('fr-FR', {
              dateStyle: 'medium',
              timeStyle: 'short',
            })}.`
          : 'Aucune réponse pour l’instant.'}{' '}
        La rétention ne compte que les cartes déjà apprises : une note sur une carte neuve n’est
        pas un succès de mémoire.
      </p>
    </div>
  );
}

export default HistoryPanel;
