/**
 * Lecteur de session de révision (recto/verso, notes, raccourcis clavier).
 * Composant indépendant : aucun accès au stockage — tout passe par les props.
 *
 * Raccourcis (iPad compatible via clavier externe, souris/tactile partout) :
 * - Espace / Entrée : retourner la carte ;
 * - 1 à 4 : noter (À revoir, Difficile, Bien, Facile) ;
 * - Échap : terminer la session.
 */
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Check } from 'lucide-react';
import CardRenderer, { type RenderableCard } from './CardRenderer';
import RatingBar, { type RatingPreview } from './RatingBar';

export interface PlayerCard extends RenderableCard {
  id: string;
  tags?: string[];
  subjectId?: string;
}

interface Props {
  cards: PlayerCard[];
  onReview: (card: PlayerCard, grade: 1 | 2 | 3 | 4) => Promise<void> | void;
  /** Aperçu des délais par note et par carte (optionnel). */
  previewFor?: (card: PlayerCard) => Record<number, RatingPreview | undefined>;
  onFinish?: () => void;
  /** Libellé affiché au-dessus (deck, matière…). */
  title?: string;
  emptyLabel?: string;
}

export function ReviewPlayer({ cards, onReview, previewFor, onFinish, title, emptyLabel }: Props) {
  const [index, setIndex] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(0);
  const [error, setError] = useState('');
  const startedAt = useRef(Date.now());
  const reviewRef = useRef(onReview);
  reviewRef.current = onReview;

  const current = cards[index];
  const finished = cards.length > 0 && index >= cards.length;

  const rate = useCallback(
    async (grade: 1 | 2 | 3 | 4) => {
      if (!current || busy || !revealed) return;
      setBusy(true);
      setError('');
      try {
        await reviewRef.current(current, grade);
        setDone((value) => value + 1);
        setRevealed(false);
        setIndex((value) => value + 1);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Enregistrement impossible.');
      } finally {
        setBusy(false);
      }
    },
    [current, busy, revealed],
  );

  const flip = useCallback(() => {
    if (current && !revealed && !busy) {
      setRevealed(true);
      startedAt.current = Date.now();
    }
  }, [current, revealed, busy]);

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      const target = event.target as HTMLElement | null;
      if (target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)) return;
      if (!current) return;
      if (event.key === ' ' || event.key === 'Enter') {
        event.preventDefault();
        if (!revealed) flip();
        return;
      }
      if (revealed && ['1', '2', '3', '4'].includes(event.key)) {
        event.preventDefault();
        void rate(Number(event.key) as 1 | 2 | 3 | 4);
      }
      if (event.key === 'Escape' && onFinish) onFinish();
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [current, revealed, flip, rate, onFinish]);

  const preview = useMemo(
    () => (current && previewFor ? previewFor(current) : undefined),
    [current, previewFor],
  );

  if (!cards.length) {
    return (
      <div className="srs-player srs-player-empty" role="status">
        <Check size={20} aria-hidden="true" />
        <p>{emptyLabel ?? 'Aucune carte à revoir pour le moment. Reviens plus tard : le moteur planifie tout seul.'}</p>
      </div>
    );
  }

  if (finished) {
    return (
      <div className="srs-player srs-player-done" role="status">
        <Check size={22} aria-hidden="true" />
        <h3>Révision terminée</h3>
        <p>
          {done} carte{done > 1 ? 's' : ''} notée{done > 1 ? 's' : ''} — le prochain passage est
          planifié automatiquement.
        </p>
        <div className="srs-player-actions">
          <button type="button" className="srs-button srs-button-primary" onClick={() => onFinish?.()}>
            Voir le bilan
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="srs-player" aria-label={title ?? 'Session de révision'}>
      <div className="srs-player-head">
        <span className="srs-player-progress">
          Carte {index + 1} / {cards.length}
          {done > 0 ? ` · ${done} notée${done > 1 ? 's' : ''}` : ''}
        </span>
        <span className="srs-player-hint">Espace pour retourner · 1–4 pour noter</span>
      </div>
      <progress
        className="srs-player-progressbar"
        max={cards.length}
        value={index}
        aria-label="Progression de la session"
      />
      <button
        type="button"
        className={`srs-card ${revealed ? 'srs-card-revealed' : ''}`}
        onClick={flip}
        disabled={busy}
        aria-label={revealed ? 'Carte retournée : verso' : 'Retourner la carte'}
      >
        <span className="srs-card-flip">
          <span className="srs-card-side srs-card-front" aria-hidden={revealed}>
            <span className="srs-card-side-label">Recto</span>
            <CardRenderer card={current} side="front" />
          </span>
          <span className="srs-card-side srs-card-back" aria-hidden={!revealed}>
            <span className="srs-card-side-label">Verso</span>
            <CardRenderer card={current} side="back" />
          </span>
        </span>
      </button>
      {revealed ? (
        <RatingBar preview={preview} onRate={(grade) => void rate(grade)} disabled={busy} />
      ) : (
        <div className="srs-player-wait" role="status">
          Reprends la réponse dans ta tête avant de retourner.
        </div>
      )}
      {error ? (
        <p className="srs-player-error" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}

export default ReviewPlayer;
