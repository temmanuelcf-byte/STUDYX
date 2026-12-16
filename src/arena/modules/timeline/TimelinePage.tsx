import { CalendarDays, Download, Filter, Search, Trash2, History } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useLiveQuery } from '../../shared/hooks/useLiveQuery';
import { getDB } from '../../core/database/db';
import type { Subject, TimelineEvent } from '../../core/types';
import { DAY_MS, dayKey, formatDate, formatTime, relativeDay, startOfDay } from '../../core/ids';
import { Badge } from '../../shared/components/Badge';
import {
  Button, Card, EmptyState, PageHeader, SectionHeader, Select, Stat, Tabs, useConfirm,
} from '../../shared/components/ui';
import { Bars } from '../../shared/components/Sparkline';
import { notify } from '../../core/store';
import { writeFileDownload, toCsv } from '../../shared/utils/download';

type View = 'quotidien' | 'hebdomadaire' | 'mensuel' | 'annuel';

const MODULE_LABELS: Record<string, { label: string; tone: 'primary' | 'ok' | 'warn' | 'danger' | 'violet' | 'default' }> = {
  brain: { label: 'Brain', tone: 'violet' },
  mastery: { label: 'Mastery', tone: 'primary' },
  mistakes: { label: 'Mistakes', tone: 'danger' },
  oral: { label: 'Oral', tone: 'warn' },
  briefing: { label: 'Briefing', tone: 'ok' },
  projects: { label: 'Projects', tone: 'primary' },
  timeline: { label: 'Timeline', tone: 'default' },
  math: { label: 'Math', tone: 'primary' },
  languages: { label: 'Languages', tone: 'violet' },
  atlas: { label: 'Atlas', tone: 'warn' },
  code: { label: 'Code', tone: 'ok' },
  sessions: { label: 'Sessions', tone: 'violet' },
  command: { label: 'Command', tone: 'default' },
  system: { label: 'Système', tone: 'default' },
};

export function TimelinePage() {
  const [params, setParams] = useSearchParams();
  const view = (params.get('view') as View) || 'quotidien';
  const [search, setSearch] = useState('');
  const [subjectFilter, setSubjectFilter] = useState('all');
  const [moduleFilter, setModuleFilter] = useState('all');
  const { confirm } = useConfirm();

  const { data: events } = useLiveQuery<TimelineEvent[]>(() => getDB().timeline.orderBy('at').reverse().toArray());
  const { data: subjects } = useLiveQuery<Subject[]>(() => getDB().subjects.orderBy('order').toArray());

  const subjectById = useMemo(() => new Map(subjects.map((s) => [s.id, s])), [subjects]);

  const filtered = useMemo(() => {
    const q = search.toLowerCase().trim();
    return events.filter((event) => {
      if (event.deleted) return false;
      if (subjectFilter !== 'all' && event.subjectId !== subjectFilter) return false;
      if (moduleFilter !== 'all' && event.module !== moduleFilter) return false;
      if (q && !`${event.title} ${event.detail ?? ''}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [events, search, subjectFilter, moduleFilter]);

  const rangeStart = useMemo(() => {
    const now = Date.now();
    if (view === 'quotidien') return startOfDay(now) - 6 * DAY_MS;
    if (view === 'hebdomadaire') return startOfDay(now) - 27 * DAY_MS;
    if (view === 'mensuel') return startOfDay(now) - 180 * DAY_MS;
    return startOfDay(now) - 365 * DAY_MS;
  }, [view]);

  const inRange = filtered.filter((e) => e.at >= rangeStart);

  const grouped = useMemo(() => {
    const map = new Map<string, TimelineEvent[]>();
    for (const event of inRange) {
      const key = dayKey(event.at);
      map.set(key, [...(map.get(key) ?? []), event]);
    }
    return Array.from(map.entries()).sort((a, b) => (a[0] < b[0] ? 1 : -1));
  }, [inRange]);

  const activityByDay = useMemo(() => {
    const days = view === 'annuel' ? 12 : view === 'mensuel' ? 12 : 7;
    const buckets: number[] = Array(days).fill(0);
    const now = startOfDay();
    const bucketSize = view === 'annuel' ? 30 * DAY_MS : view === 'mensuel' ? 15 * DAY_MS : DAY_MS;
    for (const event of inRange) {
      const index = Math.floor((now - startOfDay(event.at)) / bucketSize);
      if (index >= 0 && index < days) buckets[days - 1 - index] += 1;
    }
    return buckets;
  }, [inRange, view]);

  const byModule = useMemo(() => {
    const map = new Map<string, number>();
    for (const event of inRange) map.set(event.module, (map.get(event.module) ?? 0) + 1);
    return Array.from(map.entries()).sort((a, b) => b[1] - a[1]);
  }, [inRange]);

  function setView(next: View) {
    const p = new URLSearchParams(params);
    p.set('view', next);
    setParams(p, { replace: true });
  }

  function exportTimeline(format: 'json' | 'csv') {
    if (format === 'json') {
      writeFileDownload(
        JSON.stringify({ format: 'studyx-timeline', exportedAt: new Date().toISOString(), events: inRange }, null, 2),
        'studyx-chronologie.json',
      );
    } else {
      const csv = toCsv(
        inRange.map((e) => ({
          date: new Date(e.at).toISOString(),
          module: e.module,
          type: e.kind,
          titre: e.title,
          detail: e.detail ?? '',
          matiere: e.subjectId ? subjectById.get(e.subjectId)?.name ?? '' : '',
          duree_ms: e.durationMs ?? '',
        })),
        ['date', 'module', 'type', 'titre', 'detail', 'matiere', 'duree_ms'],
      );
      writeFileDownload(csv, 'studyx-chronologie.csv', 'text/csv');
    }
    notify('Chronologie exportée', { tone: 'success' });
  }

  async function removeEvent(id: string) {
    const ok = await confirm({
      title: 'Supprimer cet événement ?',
      description: 'L’événement sera masqué définitivement de votre chronologie locale.',
      confirmLabel: 'Supprimer',
      danger: true,
    });
    if (!ok) return;
    const event = await getDB().timeline.get(id);
    if (event) await getDB().timeline.put({ ...event, deleted: true });
    notify('Événement supprimé', { tone: 'success' });
  }

  return (
    <div>
      <PageHeader
        eyebrow="Module 08"
        title="STUDYX Timeline"
        description="Frise de votre activité locale. Les événements sont créés uniquement par vos actions : aucun historique antérieur à l’installation n’est inventé."
        actions={
          <>
            <Button variant="outline" icon={<Download size={14} />} onClick={() => exportTimeline('json')}>JSON</Button>
            <Button variant="outline" onClick={() => exportTimeline('csv')}>CSV</Button>
          </>
        }
      />

      <div className="mb-3 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
        <Stat label="Événements (période)" value={inRange.length} tone="primary" />
        <Stat label="Modules actifs" value={byModule.length} hint={byModule[0] ? `le plus actif : ${MODULE_LABELS[byModule[0][0]]?.label ?? byModule[0][0]}` : '—'} />
        <Stat label="Aujourd’hui" value={inRange.filter((e) => dayKey(e.at) === dayKey()).length} />
        <Stat label="Temps total enregistré" value={`${Math.round(inRange.reduce((s, e) => s + (e.durationMs ?? 0), 0) / 60000)} min`} hint="Exercices, oraux et sessions" />
      </div>

      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <Tabs
          value={view}
          onChange={setView}
          tabs={[
            { id: 'quotidien', label: '7 jours', icon: <CalendarDays size={13} /> },
            { id: 'hebdomadaire', label: '4 semaines', icon: <CalendarDays size={13} /> },
            { id: 'mensuel', label: '6 mois', icon: <CalendarDays size={13} /> },
            { id: 'annuel', label: '1 an', icon: <CalendarDays size={13} /> },
          ]}
        />
        <div className="flex flex-wrap items-center gap-1.5">
          <div className="relative">
            <Search size={13} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-ink-3" />
            <input className="input w-[170px] pl-7" placeholder="Rechercher…" value={search} onChange={(e) => setSearch(e.target.value)} aria-label="Rechercher un événement" />
          </div>
          <Select value={subjectFilter} onChange={(e) => setSubjectFilter(e.target.value)} className="w-auto" aria-label="Filtrer par matière">
            <option value="all">Toutes matières</option>
            {subjects.map((s) => <option key={s.id} value={s.id}>{s.short}</option>)}
          </Select>
          <Select value={moduleFilter} onChange={(e) => setModuleFilter(e.target.value)} className="w-auto" aria-label="Filtrer par module">
            <option value="all">Tous modules</option>
            {Object.entries(MODULE_LABELS).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
          </Select>
        </div>
      </div>

      <div className="grid gap-3 lg:grid-cols-[1.5fr_1fr]">
        <Card padding="md">
          <SectionHeader title="Frise chronologique" description={`${inRange.length} événement(s) sur la période.`} icon={<History size={15} />} />
          {grouped.length ? (
            <div className="relative ml-2 border-l border-line pl-4">
              {grouped.map(([day, dayEvents]) => (
                <div key={day} className="mb-4">
                  <p className="mb-1.5 -ml-4 flex items-center gap-2">
                    <span className="h-2 w-2 rounded-full bg-primary ring-4 ring-surface" />
                    <span className="text-[12px] font-semibold capitalize">
                      {new Intl.DateTimeFormat('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' }).format(new Date(day))}
                    </span>
                    <span className="text-[10.5px] text-ink-3">({relativeDay(new Date(day).getTime())})</span>
                  </p>
                  <ul className="space-y-1">
                    {dayEvents.map((event) => (
                      <li key={event.id} className="group flex items-start gap-2 rounded-[10px] border border-line bg-surface px-2.5 py-1.5">
                        <span className="w-10 shrink-0 text-[10.5px] tabular-nums text-ink-3">{formatTime(event.at)}</span>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-[12.5px] font-medium">{event.title}</p>
                          <p className="truncate text-[11px] text-ink-3">
                            {event.detail}
                            {event.subjectId ? ` · ${subjectById.get(event.subjectId)?.short ?? ''}` : ''}
                            {event.durationMs ? ` · ${Math.round(event.durationMs / 60000) || 1} min` : ''}
                          </p>
                        </div>
                        <Badge tone={MODULE_LABELS[event.module]?.tone ?? 'default'}>{MODULE_LABELS[event.module]?.label ?? event.module}</Badge>
                        <button
                          onClick={() => removeEvent(event.id)}
                          className="text-ink-3 opacity-0 transition-opacity hover:text-danger group-hover:opacity-100"
                          aria-label="Supprimer l’événement"
                        >
                          <Trash2 size={12} />
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          ) : (
            <EmptyState
              icon={<History size={18} />}
              title="Aucun événement sur cette période"
              description="Faites un exercice, révisez une erreur ou créez un projet : les événements apparaissent automatiquement ici."
            />
          )}
        </Card>

        <div className="space-y-3">
          <Card padding="md">
            <SectionHeader title="Activité" description="Événements par intervalle (le plus récent à droite)." icon={<Filter size={15} />} />
            <Bars values={activityByDay} labels={activityByDay.map((_, i) => `${i + 1}`)} />
          </Card>
          <Card padding="md">
            <SectionHeader title="Répartition par module" />
            {byModule.length ? (
              <ul className="space-y-1">
                {byModule.map(([module, count]) => {
                  const pct = Math.round((count / inRange.length) * 100);
                  return (
                    <li key={module} className="flex items-center gap-2 text-[12px]">
                      <span className="w-20 shrink-0 truncate text-ink-2">{MODULE_LABELS[module]?.label ?? module}</span>
                      <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-surface-3">
                        <div className="h-full rounded-full bg-primary" style={{ width: `${pct}%` }} />
                      </div>
                      <span className="w-8 text-right text-[10.5px] tabular-nums text-ink-3">{count}</span>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <p className="text-[12px] text-ink-3">Aucune activité sur la période.</p>
            )}
          </Card>
          <Card padding="md" className="bg-surface-2">
            <p className="section-title mb-1">Confidentialité</p>
            <p className="text-[11.5px] leading-relaxed text-ink-3">
              La chronologie reste dans IndexedDB. Vous pouvez supprimer chaque événement personnel individuellement,
              ou l’intégralité des données depuis les paramètres. Aucun envoi réseau n’est effectué.
            </p>
          </Card>
          <Card padding="md">
            <p className="section-title mb-1">Dernière activité</p>
            <p className="text-[12px] text-ink-2">
              {inRange[0] ? `${inRange[0].title} — ${formatDate(inRange[0].at)} à ${formatTime(inRange[0].at)}` : 'Aucune activité enregistrée.'}
            </p>
          </Card>
        </div>
      </div>
    </div>
  );
}
