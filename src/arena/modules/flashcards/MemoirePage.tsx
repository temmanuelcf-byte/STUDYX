/**
 * STUDYX Mémoire — page du moteur de répétition espacée FSRS-6.
 * Identité STUDYX 01B : marque, tokens du design system Arena, libellés
 * français, interactions tactiles (iPad) et fonctionnement hors connexion
 * (contenus embarqués, stockage IndexedDB local).
 */
import { useEffect, useState } from 'react';
import { Download, Layers, RefreshCw, Target, TriangleAlert } from 'lucide-react';
import {
  Button,
  Card,
  EmptyState,
  PageHeader,
  SectionHeader,
  Select,
  Stat,
  Tabs,
} from '../../shared/components/ui';
import { useSrsSession } from './useSrsSession';
import './memoire.css';
import ReviewPlayer, { type PlayerCard } from './ReviewPlayer';
import type { RatingPreview } from './RatingBar';
import ForecastChart from './ForecastChart';
import HistoryPanel from './HistoryPanel';
import { previewForCard, reviewDifficulty, builtinContentStats } from '../../core/services/srsService';
import { buildQueue } from '../../core/srs/scheduler.mjs';
import type { SrsRating } from '../../core/srs/types';
import type { Flashcard } from '../../core/types';

type Tab = 'reviser' | 'paquets' | 'suivi';

export function MemoirePage() {
  const [tab, setTab] = useState<Tab>('reviser');
  const [deckId, setDeckId] = useState<string | undefined>(undefined);
  const [difficulty, setDifficulty] = useState<Awaited<
    ReturnType<typeof reviewDifficulty>
  > | null>(null);
  const [sessionKey, setSessionKey] = useState(0);
  const session = useSrsSession(deckId);
  const stats = builtinContentStats();
  const { ensureImported } = session;

  // Import idempotent des paquets embarqués au premier affichage.
  useEffect(() => {
    void ensureImported();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (tab !== 'suivi') return;
    let cancelled = false;
    void reviewDifficulty(deckId ? { deckId } : {}).then((report) => {
      if (!cancelled) setDifficulty(report);
    });
    return () => {
      cancelled = true;
    };
  }, [tab, deckId, sessionKey]);

  const dueCounts = buildQueue(session.cards, { now: Date.now() }).counts;

  return (
    <section className="module-page" data-testid="memoire-page">
      <PageHeader
        eyebrow="STUDYX · MÉMOIRE"
        title="Répétition espacée, sans magie"
        description={`Moteur FSRS-6 (rétention visée 90 %) : la file du jour, l’historique des réponses et les prévisions sont calculés sur ton appareil. ${stats.cards} cartes du programme de seconde embarquées dans ${stats.packs} paquets — utilisables hors connexion.`}
        actions={
          <Button
            variant="outline"
            icon={<Download size={14} />}
            onClick={() => void ensureImported(true)}
          >
            Synchroniser les paquets
          </Button>
        }
      />

      {session.error ? (
        <p className="mb-4 rounded-[12px] border border-line bg-danger-soft px-3 py-2 text-[12.5px] text-danger" role="alert">
          {session.error}
        </p>
      ) : null}
      {session.imported ? (
        <p className="mb-4 text-[12.5px] text-ink-3" role="status">
          {session.imported}
        </p>
      ) : null}

      <Tabs
        tabs={[
          { id: 'reviser', label: 'Réviser', icon: <Layers size={13} />, badge: session.cards.length },
          { id: 'paquets', label: 'Paquets', icon: <Download size={13} />, badge: stats.cards },
          { id: 'suivi', label: 'Suivi', icon: <Target size={13} /> },
        ]}
        value={tab}
        onChange={(next: Tab) => setTab(next)}
      />

      {tab === 'reviser' ? (
        <div className="mt-4 flex flex-col gap-4">
          <div className="flex flex-wrap items-center gap-3">
            <label className="flex items-center gap-2 text-[12.5px] text-ink-2">
              Paquet
              <Select
                className="h-8 min-w-[220px]"
                value={deckId ?? ''}
                onChange={(event) => setDeckId(event.target.value || undefined)}
              >
                <option value="">Tous les paquets</option>
                {session.decks.map((row) => (
                  <option key={row.deck.id} value={row.deck.id}>
                    {row.deck.name} ({row.total})
                  </option>
                ))}
              </Select>
            </label>
            <span className="text-[12px] text-ink-3">
              {session.loading
                ? 'Chargement…'
                : `${dueCounts.total} carte(s) à revoir · ~${Math.max(
                    1,
                    Math.ceil(
                      (dueCounts.review * 6 + dueCounts.learning * 10 + dueCounts.new * 15) / 60,
                    ),
                  )} min`}
            </span>
            <Button
              variant="ghost"
              icon={<RefreshCw size={14} />}
              onClick={() => {
                session.reload();
                setSessionKey((value) => value + 1);
              }}
            >
              Actualiser
            </Button>
          </div>

          <Card padding="lg">
            <ReviewPlayer
              key={`${deckId ?? 'all'}-${sessionKey}`}
              cards={session.cards as unknown as PlayerCard[]}
              onReview={(card, grade) =>
                session.rate(card as unknown as Flashcard, grade as SrsRating)
              }
              previewFor={(card) =>
                previewForCard(card as unknown as Flashcard) as Record<number, RatingPreview>
              }
              onFinish={() => {
                session.reload();
                setSessionKey((value) => value + 1);
              }}
              emptyLabel="File vide : toutes les cartes du jour sont faites, ou les paquets ne sont pas encore importés."
            />
          </Card>
        </div>
      ) : null}

      {tab === 'paquets' ? (
        <div className="mt-4">
          <SectionHeader
            title="Paquets du programme de seconde"
            description="Chaque paquet est un JSON validé (format v1) embarqué dans l’application : rien à télécharger, tout fonctionne hors connexion."
            action={
              <Button variant="outline" icon={<RefreshCw size={14} />} onClick={() => void ensureImported(true)}>
                Réimporter
              </Button>
            }
          />
          {session.decks.length === 0 ? (
            <EmptyState
              title="Aucun paquet importé"
              description="Clique sur « Synchroniser les paquets » pour charger les 100 cartes vérifiées dans ton espace local."
              action={
                <Button variant="primary" onClick={() => void ensureImported(true)}>
                  Importer les paquets
                </Button>
              }
            />
          ) : (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {session.decks.map((row) => (
                <Card key={row.deck.id} className="flex flex-col gap-2">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="text-[13.5px] font-semibold text-ink">{row.deck.name}</h3>
                    <span className="chip chip-primary">{row.total}</span>
                  </div>
                  <div className="flex flex-wrap gap-3 text-[11.5px] text-ink-3">
                    <span>{row.due} à revoir</span>
                    <span>
                      Rétention{' '}
                      {row.retention === null ? '—' : `${Math.round(row.retention * 100)} %`}
                    </span>
                  </div>
                  <Button
                    variant="outline"
                    onClick={() => {
                      setDeckId(row.deck.id);
                      setTab('reviser');
                      setSessionKey((value) => value + 1);
                    }}
                  >
                    Réviser ce paquet
                  </Button>
                </Card>
              ))}
            </div>
          )}
        </div>
      ) : null}

      {tab === 'suivi' ? (
        <div className="mt-4 flex flex-col gap-4">
          <Card padding="lg">
            <SectionHeader
              title="Historique des réponses"
              description="Une ligne par note donnée : état, stabilité, difficulté et échéance avant/après."
            />
            {session.summary ? (
              <HistoryPanel summary={session.summary} />
            ) : (
              <p className="text-[12.5px] text-ink-3">Chargement de l’historique…</p>
            )}
          </Card>

          <Card padding="lg">
            <SectionHeader
              title="Prévision des échéances"
              description="Nombre de cartes dues chaque jour sur les 14 prochains jours."
            />
            {session.forecast.some((day) => day.count > 0) ? (
              <ForecastChart days={session.forecast} />
            ) : (
              <p className="text-[12.5px] text-ink-3">Rien de prévu : file vide pour l’instant.</p>
            )}
          </Card>

          <Card padding="lg">
            <SectionHeader
              title="Gestion des difficultés"
              description="Cartes « leech » (oublis répétés), cartes fragiles et cartes mûres."
            />
            {difficulty ? (
              <div className="flex flex-col gap-3">
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                  <Stat label="Cartes suivies" value={String(difficulty.stats.reviewed)} />
                  <Stat
                    label="Difficulté moyenne"
                    value={difficulty.stats.avgDifficulty ?? '—'}
                    hint="FSRS, sur 10"
                  />
                  <Stat
                    label="Stabilité moyenne"
                    value={
                      difficulty.stats.avgStabilityDays !== null
                        ? `${difficulty.stats.avgStabilityDays} j`
                        : '—'
                    }
                  />
                  <Stat label="Cartes mûres" value={String(difficulty.mature.length)} hint="≥ 21 jours" />
                </div>
                {difficulty.leeches.length ? (
                  <div>
                    <h4 className="mb-1.5 flex items-center gap-1.5 text-[12.5px] font-semibold text-danger">
                      <TriangleAlert size={13} /> À traiter ({difficulty.leeches.length})
                    </h4>
                    <ul className="flex flex-col gap-1.5">
                      {difficulty.leeches.slice(0, 8).map((item) => (
                        <li key={item.id} className="rounded-[10px] border border-line px-3 py-2 text-[12px] text-ink-2">
                          <span className="font-medium text-ink">{item.id}</span> — {item.reason}
                        </li>
                      ))}
                    </ul>
                  </div>
                ) : (
                  <p className="text-[12.5px] text-ink-3">
                    Aucune sangsue : aucune carte n’a été oubliée 3 fois ou plus.
                  </p>
                )}
                {difficulty.fragile.length ? (
                  <div>
                    <h4 className="mb-1.5 text-[12.5px] font-semibold text-warn">
                      Fragiles ({difficulty.fragile.length})
                    </h4>
                    <ul className="flex flex-col gap-1.5">
                      {difficulty.fragile.slice(0, 8).map((item) => (
                        <li key={item.id} className="rounded-[10px] border border-line px-3 py-2 text-[12px] text-ink-2">
                          <span className="font-medium text-ink">{item.id}</span> — difficultés{' '}
                          {item.difficulty.toFixed(1)}, stabilité {item.stability.toFixed(1)} j
                        </li>
                      ))}
                    </ul>
                  </div>
                ) : null}
              </div>
            ) : (
              <p className="text-[12.5px] text-ink-3">Analyse en cours…</p>
            )}
          </Card>
        </div>
      ) : null}
    </section>
  );
}

export default MemoirePage;
