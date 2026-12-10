import { useMemo, useState } from 'react';
import { CalendarRange, Plus, Shuffle, Trash2 } from 'lucide-react';
import { useLiveQuery } from '../../shared/hooks/useLiveQuery';
import { getDB } from '../../core/database/db';
import type { CustomTimeline, HistoryEvent, HistoryPeriod } from '../../core/types';
import { uid } from '../../core/ids';
import { Badge } from '../../shared/components/Badge';
import { Button, Card, EmptyState, Field, Input, Modal, PageHeader, SectionHeader, Select, useConfirm } from '../../shared/components/ui';
import { recordAttempt } from '../../core/services/attemptService';
import { notify } from '../../core/store';

const formatYear = (year: number) => (year < 0 ? `${Math.abs(year)} av. J.-C.` : String(year));

export function HistoryPanel() {
  const [periodFilter, setPeriodFilter] = useState('all');
  const [regionFilter, setRegionFilter] = useState('all');
  const [selected, setSelected] = useState<HistoryEvent | null>(null);
  const [customOpen, setCustomOpen] = useState(false);
  const [quiz, setQuiz] = useState<{ event: HistoryEvent; choices: number[]; } | null>(null);
  const [quizFeedback, setQuizFeedback] = useState<string | null>(null);
  const [customTitle, setCustomTitle] = useState('');
  const [customSelection, setCustomSelection] = useState<string[]>([]);
  const { confirm } = useConfirm();

  const { data: events } = useLiveQuery<HistoryEvent[]>(() => getDB().historyEvents.toArray());
  const { data: periods } = useLiveQuery<HistoryPeriod[]>(() => getDB().historyPeriods.orderBy('startYear').toArray());
  const { data: timelines } = useLiveQuery<CustomTimeline[]>(() => getDB().customTimelines.toArray());

  const regions = useMemo(() => [...new Set(events.flatMap((e) => e.regions))].sort(), [events]);

  const filtered = useMemo(
    () =>
      events
        .filter((e) => periodFilter === 'all' || e.periodId === periodFilter)
        .filter((e) => regionFilter === 'all' || e.regions.includes(regionFilter))
        .sort((a, b) => a.year - b.year),
    [events, periodFilter, regionFilter],
  );

  const minYear = Math.min(...filtered.map((e) => e.year), 1789);
  const maxYear = Math.max(...filtered.map((e) => e.year), 2026);

  function startQuiz() {
    if (filtered.length < 4) return;
    const event = filtered[Math.floor(Math.random() * filtered.length)];
    const others = [...new Set(filtered.filter((e) => e.id !== event.id).map((e) => e.year))].slice(0, 3);
    setQuiz({ event, choices: [event.year, ...others].sort((a, b) => a - b) });
    setQuizFeedback(null);
  }

  async function answerQuiz(year: number) {
    if (!quiz) return;
    const correct = year === quiz.event.year;
    setQuizFeedback(correct ? `Exact : ${formatYear(quiz.event.year)}.` : `Attendu : ${formatYear(quiz.event.year)}.`);
    await recordAttempt({
      exercise: {
        id: `atlas_${quiz.event.id}`,
        conceptId: 'c_revolution',
        subjectId: 'hg',
        chapterId: 'ch_hg_1',
        title: `Datation — ${quiz.event.title}`,
        prompt: `En quelle année : ${quiz.event.title} ?`,
        answer: String(quiz.event.year),
        solution: [`${quiz.event.title} — ${formatYear(quiz.event.year)}`, quiz.event.description],
        difficulty: 2,
      },
      given: String(year),
      source: 'atlas',
      durationMs: 15_000,
    });
  }

  async function saveCustom() {
    if (!customTitle.trim() || customSelection.length < 2) {
      notify('Frise incomplète', { description: 'Un titre et au moins deux événements sont nécessaires.', tone: 'error' });
      return;
    }
    await getDB().customTimelines.put({
      id: uid('ctl'),
      title: customTitle.trim(),
      eventIds: customSelection,
      createdAt: Date.now(),
    });
    setCustomOpen(false);
    setCustomTitle('');
    setCustomSelection([]);
    notify('Frise personnalisée créée', { tone: 'success' });
  }

  return (
    <div className="grid gap-3 lg:grid-cols-[1.6fr_1fr]">
      <div className="space-y-3">
        <Card padding="md">
          <SectionHeader
            title="Frise chronologique interactive"
            description={`${filtered.length} événement(s) vérifiés, de ${formatYear(minYear)} à ${formatYear(maxYear)}.`}
            icon={<CalendarRange size={15} />}
            action={<Button size="sm" variant="ghost" icon={<Plus size={13} />} onClick={() => setCustomOpen(true)}>Frise personnalisée</Button>}
          />
          <div className="mb-2 flex flex-wrap gap-1.5">
            <Select value={periodFilter} onChange={(e) => setPeriodFilter(e.target.value)} className="w-auto" aria-label="Période">
              <option value="all">Toutes les périodes</option>
              {periods.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
            </Select>
            <Select value={regionFilter} onChange={(e) => setRegionFilter(e.target.value)} className="w-auto" aria-label="Région">
              <option value="all">Toutes les régions</option>
              {regions.map((r) => <option key={r} value={r}>{r}</option>)}
            </Select>
          </div>

          <div className="relative overflow-x-auto">
            <div className="relative min-w-[520px] py-10">
              <div className="absolute left-0 right-0 top-1/2 h-px bg-line-strong" />
              {filtered.map((event, index) => {
                const pct = ((event.year - minYear) / Math.max(1, maxYear - minYear)) * 100;
                const above = index % 2 === 0;
                const period = periods.find((p) => p.id === event.periodId);
                return (
                  <button
                    key={event.id}
                    onClick={() => setSelected(event)}
                    className="group absolute flex -translate-x-1/2 flex-col items-center"
                    style={{ left: `${pct}%`, top: above ? 'calc(50% - 74px)' : 'calc(50% + 6px)' }}
                  >
                    <span
                      className="mb-1 max-w-[110px] truncate rounded-[6px] px-1.5 py-0.5 text-[10px] font-medium"
                      style={{ background: `var(--${period?.color ?? 'primary'}-soft)`, color: `var(--${period?.color ?? 'primary'})` }}
                    >
                      {formatYear(event.year)}
                    </span>
                    <span className={`h-8 w-px bg-line-strong ${above ? '' : 'order-2'}`} />
                    <span className="absolute left-1/2 top-1/2 h-2 w-2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-primary ring-2 ring-surface" />
                    <span className="mt-1 max-w-[120px] truncate text-[10.5px] text-ink-2 group-hover:text-primary-ink">{event.title}</span>
                  </button>
                );
              })}
            </div>
          </div>
          <div className="mt-1 flex flex-wrap gap-2">
            {periods.map((p) => (
              <span key={p.id} className="flex items-center gap-1 text-[10.5px] text-ink-3">
                <span className="h-2 w-2 rounded-full" style={{ background: `var(--${p.color})` }} />
                {p.name} ({formatYear(p.startYear)} → {formatYear(p.endYear)})
              </span>
            ))}
          </div>
        </Card>

        <Card padding="md">
          <SectionHeader title="Événements" description="Cliquez pour le détail et les personnages associés." />
          <ul className="divide-y divide-line">
            {filtered.map((event) => (
              <li key={event.id}>
                <button onClick={() => setSelected(event)} className="flex w-full items-center gap-2 py-1.5 text-left hover:bg-surface-2">
                  <span className="w-16 shrink-0 text-[11px] tabular-nums text-ink-3">{formatYear(event.year)}</span>
                  <span className="min-w-0 flex-1 truncate text-[12.5px]">{event.title}</span>
                  <Badge>{event.regions.join(', ')}</Badge>
                </button>
              </li>
            ))}
          </ul>
        </Card>
      </div>

      <div className="space-y-3">
        <Card padding="md">
          <SectionHeader title="Quiz chronologique" description="Association date ↔ événement." icon={<Shuffle size={15} />} />
          {quiz ? (
            <div>
              <p className="text-[12.5px]">En quelle année : <strong>{quiz.event.title}</strong> ?</p>
              <div className="mt-1.5 grid grid-cols-2 gap-1">
                {quiz.choices.map((year) => (
                  <button
                    key={year}
                    disabled={!!quizFeedback}
                    onClick={() => answerQuiz(year)}
                    className={`rounded-[9px] border px-2 py-1.5 text-[12.5px] tabular-nums ${quizFeedback ? (year === quiz.event.year ? 'border-ok bg-ok-soft' : 'border-line opacity-70') : 'border-line hover:bg-surface-2'}`}
                  >
                    {formatYear(year)}
                  </button>
                ))}
              </div>
              {quizFeedback && <p className="mt-1.5 text-[11.5px] text-ink-2">{quizFeedback}</p>}
              <Button size="sm" variant="outline" className="mt-1.5" onClick={startQuiz}>Question suivante</Button>
            </div>
          ) : (
            <Button size="sm" variant="primary" onClick={startQuiz} disabled={filtered.length < 4}>
              Commencer
            </Button>
          )}
        </Card>

        <Card padding="md">
          <SectionHeader title="Frises personnalisées" />
          {timelines.length ? (
            <ul className="space-y-1.5">
              {timelines.map((timeline) => {
                const items = timeline.eventIds
                  .map((id) => events.find((e) => e.id === id))
                  .filter((e): e is HistoryEvent => !!e)
                  .sort((a, b) => a.year - b.year);
                return (
                  <li key={timeline.id} className="rounded-[10px] border border-line px-2.5 py-2">
                    <div className="flex items-center gap-2">
                      <span className="min-w-0 flex-1 truncate text-[12px] font-medium">{timeline.title}</span>
                      <button
                        onClick={async () => {
                          const ok = await confirm({ title: 'Supprimer cette frise ?', description: 'Les événements d’origine restent inchangés.', confirmLabel: 'Supprimer', danger: true });
                          if (ok) await getDB().customTimelines.delete(timeline.id);
                        }}
                        className="text-ink-3 hover:text-danger"
                        aria-label="Supprimer la frise"
                      >
                        <Trash2 size={11} />
                      </button>
                    </div>
                    <p className="mt-0.5 text-[10.5px] leading-snug text-ink-3">
                      {items.map((e) => `${formatYear(e.year)} — ${e.title}`).join(' · ')}
                    </p>
                  </li>
                );
              })}
            </ul>
          ) : (
            <EmptyState title="Aucune frise personnalisée" description="Sélectionnez plusieurs événements pour créer une frise thématique." />
          )}
        </Card>

        <Card padding="md" className="bg-surface-2">
          <p className="section-title mb-1">Sources</p>
          <p className="text-[11px] leading-relaxed text-ink-3">
            Les dates et événements fournis sont des repères historiques vérifiables (programme de lycée).
            STUDYX n’affiche aucune frontière historique ni donnée non vérifiée : il n’existe pas de fond de carte
            historique dans cette version, et l’interface le signale explicitement.
          </p>
        </Card>
      </div>

      <Modal open={!!selected} onClose={() => setSelected(null)} title={selected?.title ?? ''} description={selected ? formatYear(selected.year) : ''}>
        {selected && (
          <div className="space-y-2">
            <p className="text-[13px] leading-relaxed text-ink-2">{selected.description}</p>
            <div className="flex flex-wrap gap-1">
              {selected.regions.map((r) => <Badge key={r} tone="primary">{r}</Badge>)}
              {selected.people?.map((p) => <Badge key={p} tone="violet">{p}</Badge>)}
              {selected.tags?.map((t) => <Badge key={t}>{t}</Badge>)}
            </div>
            <p className="text-[11px] text-ink-3">
              Période : {periods.find((p) => p.id === selected.periodId)?.name ?? '—'}
            </p>
          </div>
        )}
      </Modal>

      <Modal
        open={customOpen}
        onClose={() => setCustomOpen(false)}
        title="Créer une frise personnalisée"
        description="Sélectionnez au moins deux événements existants."
        size="lg"
        footer={
          <>
            <Button variant="outline" onClick={() => setCustomOpen(false)}>Annuler</Button>
            <Button variant="primary" onClick={saveCustom}>Créer</Button>
          </>
        }
      >
        <div className="space-y-3">
          <Field label="Titre"><Input value={customTitle} onChange={(e) => setCustomTitle(e.target.value)} placeholder="Ex. Révolutions et droits" /></Field>
          <div className="max-h-64 space-y-0.5 overflow-y-auto rounded-[10px] border border-line p-2">
            {events.map((event) => (
              <label key={event.id} className="flex items-center gap-2 text-[12px]">
                <input
                  type="checkbox"
                  checked={customSelection.includes(event.id)}
                  onChange={(e) =>
                    setCustomSelection((prev) => (e.target.checked ? [...prev, event.id] : prev.filter((id) => id !== event.id)))
                  }
                />
                <span className="w-16 shrink-0 tabular-nums text-ink-3">{formatYear(event.year)}</span>
                <span className="truncate">{event.title}</span>
              </label>
            ))}
          </div>
        </div>
      </Modal>
    </div>
  );
}
