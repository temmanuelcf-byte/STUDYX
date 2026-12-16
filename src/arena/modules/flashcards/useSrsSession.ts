/**
 * Hook de session de révision : charge la file du jour, enregistre les notes,
 * recharge le bilan à la fin. Séparé de l’affichage pour rester testable.
 */
import { useCallback, useEffect, useState } from 'react';
import type { Flashcard, Deck } from '../../core/types';
import type { ForecastDay, ReviewHistorySummary, SrsRating } from '../../core/srs/types';
import {
  getReviewQueue,
  importBuiltinPacks,
  reviewCardFsrs,
  reviewForecast,
  reviewHistory,
} from '../../core/services/srsService';

export interface SrsSessionState {
  cards: Flashcard[];
  decks: Array<{ deck: Deck; total: number; due: number; retention: number | null }>;
  summary: ReviewHistorySummary | null;
  forecast: ForecastDay[];
  loading: boolean;
  error: string;
  imported: string;
  reload: () => void;
  rate: (card: Flashcard, grade: SrsRating) => Promise<void>;
  ensureImported: (announce?: boolean) => Promise<void>;
}

export function useSrsSession(deckId?: string): SrsSessionState {
  const [cards, setCards] = useState<Flashcard[]>([]);
  const [decks, setDecks] = useState<SrsSessionState['decks']>([]);
  const [summary, setSummary] = useState<ReviewHistorySummary | null>(null);
  const [forecast, setForecast] = useState<ForecastDay[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [imported, setImported] = useState('');
  const [nonce, setNonce] = useState(0);

  const reload = useCallback(() => setNonce((value) => value + 1), []);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        setLoading(true);
        const [queue, history, forecastDays] = await Promise.all([
          getReviewQueue({ deckId, limit: 40 }),
          reviewHistory(deckId ? { deckId } : {}),
          reviewForecast(14, deckId ? { deckId } : {}),
        ]);
        if (cancelled) return;
        setCards(queue.items);
        setSummary(history);
        setForecast(forecastDays);
        const overview = await import('../../core/services/srsService').then((service) =>
          service.deckOverview(),
        );
        if (cancelled) return;
        setDecks(
          overview.map((row) => ({
            deck: row.deck,
            total: row.total,
            due: row.due,
            retention: row.retention,
          })),
        );
        setError('');
      } catch (err) {
        if (!cancelled) setError(err instanceof Error ? err.message : 'Chargement impossible.');
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [deckId, nonce]);

  // La file de session reste stable pendant la révision : on ne recharge
  // qu’à la fin (reload) pour ne pas sauter de carte au milieu d’une série.
  const rate = useCallback(async (card: Flashcard, grade: SrsRating) => {
    await reviewCardFsrs(card.id, grade, { source: 'memoire' });
  }, []);

  const ensureImported = useCallback(
    async (announce = false) => {
      try {
        const result = await importBuiltinPacks();
        if (result.imported > 0 || announce) {
          setImported(
            result.imported > 0
              ? `${result.imported} carte(s) importée(s), ${result.skipped} déjà présente(s).`
              : `${result.skipped} carte(s) déjà importée(s) : contenu à jour.`,
          );
        }
        if (result.imported > 0) reload();
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Import impossible.');
      }
    },
    [reload],
  );

  return { cards, decks, summary, forecast, loading, error, imported, reload, rate, ensureImported };
}
