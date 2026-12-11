import { Activity, BarChart3, CalendarClock, Flame, Sparkles, Target, TrendingUp, TriangleAlert } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useLiveQuery } from '../../shared/hooks/useLiveQuery';
import { getDB } from '../../core/database/db';
import type { Attempt, Chapter, Concept, MasteryRecord, Subject } from '../../core/types';
import {
  aggregate,
  heatColorVar,
  heatOpacity,
  progressDelta,
  reviewQueue,
  subjectMastery,
} from '../../core/services/masteryService';
import { buildRecommendations } from '../../intelligence';
import { isForgotten, MASTERY_LABELS, suggestIntervalDays } from '../../intelligence/mastery';
import { Badge, MasteryBadge } from '../../shared/components/Badge';
import {
  Button,
  Card,
  EmptyState,
  Field,
  Input,
  Modal,
  PageHeader,
  ProgressBar,
  SectionHeader,
  Select,
  Stat,
  Tabs,
  useConfirm,
} from '../../shared/components/ui';
import { Sparkline, Bars } from '../../shared/components/Sparkline';
import { ExerciseRunner } from '../../shared/components/ExerciseRunner';
import { notify } from '../../core/store';
import { addTimelineEvent } from '../../core/database/timelineService';
import { relativeDay } from '../../core/ids';

type Tab = 'vue' | 'matieres' | 'revision' | 'objectifs';

export function MasteryPage() {
  const [params, setParams] = useSearchParams();
  const tab = (params.get('tab') as Tab) || 'vue';
  const [subjectFilter, setSubjectFilter] = useState('all');
  const [selectedConcept, setSelectedConcept] = useState<Concept | null>(null);
  const [targetOpen, setTargetOpen] = useState(false);
  const [target, setTarget] = useState({ conceptId: '', score: 80 });
  const { confirm } = useConfirm();

  const { data: subjects } = useLiveQuery<Subject[]>(() => getDB().subjects.orderBy('order').toArray());
  const { data: chapters } = useLiveQuery<Chapter[]>(() => getDB().chapters.toArray());
  const { data: concepts } = useLiveQuery<Concept[]>(() => getDB().concepts.toArray());
  const { data: records } = useLiveQuery<MasteryRecord[]>(() => getDB().mastery.toArray());
  const { data: attempts } = useLiveQuery<Attempt[]>(() => getDB().attempts.orderBy('at').reverse().toArray());
  const { data: mistakes } = useLiveQuery(() => getDB().mistakes.toArray());
  const { data: exercises } = useLiveQuery(() => getDB().exercises.toArray());
  const { data: sessions } = useLiveQuery(() => getDB().reviewSessions.orderBy('at').reverse().toArray());
  const [subjectStats, setSubjectStats] = useState<Awaited<ReturnType<typeof subjectMastery>>>([]);
  const [queue, setQueue] = useState<MasteryRecord[]>([]);
  const [revisionOpen, setRevisionOpen] = useState(false);

  useEffect(() => {
    void subjectMastery().then(setSubjectStats);
    void reviewQueue(12).then(setQueue);
  }, [records, concepts]);

  useEffect(() => {
    if (params.get('action') === 'reviser') {
      setRevisionOpen(true);
      params.delete('action');
      setParams(params, { replace: true });
    }
  }, [params, setParams]);

  const conceptById = useMemo(() => new Map(concepts.map((c) => [c.id, c])), [concepts]);
  const recordByConcept = useMemo(() => new Map(records.map((r) => [r.conceptId, r])), [records]);
  const chapterById = useMemo(() => new Map(chapters.map((c) => [c.id, c])), [chapters]);
  const subjectById = useMemo(() => new Map(subjects.map((s) => [s.id, s])), [subjects]);

  const global = useMemo(() => aggregate(records, concepts.length), [records, concepts]);
  const delta = useMemo(() => {
    const allHistory = records.flatMap((r) => r.history);
    if (!allHistory.length) return null;
    const byDay = new Map<string, number[]>();
    for (const h of allHistory) {
      const key = new Date(h.at).toDateString();
      byDay.set(key, [...(byDay.get(key) ?? []), h.score]);
    }
    const series = Array.from(byDay.entries())
      .sort((a, b) => new Date(a[0]).getTime() - new Date(b[0]).getTime())
      .map(([, v]) => Math.round(v.reduce((s, x) => s + x, 0) / v.length));
    return series.length > 1 ? series[series.length - 1] - series[series.length - 2] : null;
  }, [records]);

  const heatSeries = useMemo(() => {
    const allHistory = records.flatMap((r) => r.history);
    const byDay = new Map<string, number[]>();
    for (const h of allHistory) {
      const key = new Date(h.at).toDateString();
      byDay.set(key, [...(byDay.get(key) ?? []), h.score]);
    }
    return Array.from(byDay.entries())
      .sort((a, b) => new Date(a[0]).getTime() - new Date(b[0]).getTime())
      .slice(-24)
      .map(([key, v]) => ({ label: new Date(key).toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit' }), value: Math.round(v.reduce((s, x) => s + x, 0) / v.length) }));
  }, [records]);

  const filteredRecords = useMemo(
    () => (subjectFilter === 'all' ? records : records.filter((r) => r.subjectId === subjectFilter)),
    [records, subjectFilter],
  );

  const forgotten = useMemo(() => records.filter((r) => isForgotten(r)), [records]);
  const weak = useMemo(
    () => filteredRecords.filter((r) => r.score !== null && r.score < 65).sort((a, b) => (a.score ?? 0) - (b.score ?? 0)),
    [filteredRecords],
  );
  const notEvaluated = useMemo(
    () => concepts.filter((c) => (subjectFilter === 'all' || c.subjectId === subjectFilter) && !records.some((r) => r.conceptId === c.id)),
    [concepts, records, subjectFilter],
  );

  const recommendations = useMemo(
    () => buildRecommendations({ concepts, mastery: records, mistakes, attempts }),
    [concepts, records, mistakes, attempts],
  );

  const revisionExercises = useMemo(() => {
    const targetConcepts = queue.length ? queue.map((r) => r.conceptId) : recommendations.slice(0, 5).map((r) => r.conceptId);
    const set = new Set(targetConcepts);
    const picked = exercises.filter((e) => set.has(e.conceptId));
    return picked.length ? picked : exercises.slice(0, 5);
  }, [queue, recommendations, exercises]);

  function setTab(next: Tab) {
    const p = new URLSearchParams(params);
    p.set('tab', next);
    setParams(p, { replace: true });
  }

  async function logSession(summary: { items: number; correct: number; durationMs: number }) {
    const id = `rs_${Date.now()}`;
    await getDB().reviewSessions.put({
      id,
      at: Date.now(),
      kind: 'exercices',
      subjectId: subjectFilter === 'all' ? null : subjectFilter,
      conceptIds: revisionExercises.map((e) => e.conceptId),
      items: summary.items,
      correct: summary.correct,
      durationMs: summary.durationMs,
    });
    await addTimelineEvent({
      module: 'mastery',
      kind: 'revision',
      title: 'Session de révision terminée',
      detail: `${summary.correct}/${summary.items} réussis`,
      subjectId: subjectFilter === 'all' ? null : subjectFilter,
      durationMs: summary.durationMs,
    });
    setRevisionOpen(false);
    notify('Session enregistrée', { description: `${summary.correct}/${summary.items} réussis. La maîtrise est recalculée.`, tone: 'success' });
  }

  async function saveTarget() {
    if (!target.conceptId) {
      notify('Choisissez une notion', { tone: 'error' });
      return;
    }
    const concept = conceptById.get(target.conceptId);
    if (!concept) return;
    const existing = recordByConcept.get(target.conceptId);
    await getDB().mastery.put({
      conceptId: target.conceptId,
      subjectId: concept.subjectId,
      chapterId: concept.chapterId,
      score: existing?.score ?? null,
      attempts: existing?.attempts ?? 0,
      correct: existing?.correct ?? 0,
      hintsUsed: existing?.hintsUsed ?? 0,
      weightedAccuracy: existing?.weightedAccuracy ?? 0,
      lastPracticedAt: existing?.lastPracticedAt ?? null,
      nextReviewAt: existing?.nextReviewAt ?? null,
      intervalDays: existing?.intervalDays ?? 1,
      ease: existing?.ease ?? 2.4,
      history: existing?.history ?? [],
      updatedAt: Date.now(),
      targetScore: target.score,
    });
    setTargetOpen(false);
    notify('Objectif enregistré', { tone: 'success' });
  }

  const targets = records.filter((r) => r.targetScore);

  return (
    <div>
      <PageHeader
        eyebrow="Module 02"
        title="STUDYX Mastery"
        description="Estimation explicable de la maîtrise, par notion, chapitre et matière. Un score absent reste « non évalué » : il n’est jamais confondu avec 0 %."
        actions={
          <>
            <Button variant="outline" icon={<Target size={14} />} onClick={() => setTargetOpen(true)}>Définir un objectif</Button>
            <Button variant="primary" icon={<Flame size={14} />} onClick={() => setRevisionOpen(true)} disabled={!revisionExercises.length}>
              Réviser maintenant
            </Button>
          </>
        }
      />

      <div className="mb-3 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
        <Stat label="Maîtrise globale" value={global.score === null ? '—' : `${global.score} %`} hint={global.score === null ? 'Aucune notion évaluée' : `${global.evaluated}/${global.total} notions évaluées`} tone="primary" />
        <Stat label="Évolution (7 j)" value={delta === null ? '—' : `${delta > 0 ? '+' : ''}${delta} pts`} hint={delta === null ? 'Historique insuffisant' : 'Comparaison avec vos propres résultats'} tone={delta !== null && delta > 0 ? 'ok' : 'default'} />
        <Stat label="À revoir aujourd’hui" value={queue.length} hint="Répétition espacée locale" tone={queue.length > 0 ? 'warn' : 'ok'} />
        <Stat label="Notions oubliées" value={forgotten.length} hint="Non pratiquées depuis 21 j et &lt; 70 %" tone={forgotten.length ? 'danger' : 'default'} />
      </div>

      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <Tabs
          value={tab}
          onChange={setTab}
          tabs={[
            { id: 'vue', label: 'Vue d’ensemble', icon: <Activity size={13} /> },
            { id: 'matieres', label: 'Par matière', icon: <BarChart3 size={13} />, badge: subjects.length },
            { id: 'revision', label: 'Révision', icon: <CalendarClock size={13} />, badge: queue.length },
            { id: 'objectifs', label: 'Objectifs', icon: <Target size={13} />, badge: targets.length },
          ]}
        />
        <Select value={subjectFilter} onChange={(e) => setSubjectFilter(e.target.value)} className="w-auto" aria-label="Filtrer par matière">
          <option value="all">Toutes les matières</option>
          {subjects.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
        </Select>
      </div>

      {tab === 'vue' && (
        <div className="grid gap-3 lg:grid-cols-[1.4fr_1fr]">
          <Card padding="md">
            <SectionHeader title="Carte thermique des connaissances" description="Une case = une notion. Gris = non évaluée." icon={<Activity size={15} />} />
            <div className="flex flex-wrap gap-1">
              {filteredRecords.length ? (
                filteredRecords.map((r) => {
                  const concept = conceptById.get(r.conceptId);
                  const label = concept?.title ?? r.conceptId;
                  return (
                    <button
                      key={r.conceptId}
                      onClick={() => concept && setSelectedConcept(concept)}
                      title={`${label} — ${r.score === null ? 'non évaluée' : `${r.score} %`}`}
                      className="group relative h-7 w-7 rounded-[5px] transition-transform hover:scale-110 focus-visible:scale-110 max-sm:h-9 max-sm:w-9"
                      aria-label={`${label} : ${r.score === null ? 'non évaluée' : `${r.score} pour cent`}`}
                      style={{ background: heatColorVar(r.score), opacity: heatOpacity(r.score) }}
                    >
                      <span className="pointer-events-none absolute bottom-full left-1/2 z-20 mb-1 hidden -translate-x-1/2 whitespace-nowrap rounded-md bg-ink px-1.5 py-0.5 text-[10px] font-medium text-surface shadow-sm group-hover:block group-focus-visible:block">
                        {label}
                      </span>
                    </button>
                  );
                })
              ) : (
                <p className="text-[12.5px] text-ink-3">Aucune notion évaluée pour cette matière.</p>
              )}
            </div>
            <p className="mt-1.5 text-[11px] text-ink-3">
              {selectedConcept
                ? `Notion sélectionnée : ${selectedConcept.title}. Survolez une case pour voir son nom, cliquez pour ouvrir le détail.`
                : 'Survolez une case pour voir le nom de la notion, cliquez pour ouvrir son détail.'}
            </p>
            <div className="mt-3 flex flex-wrap items-center gap-2.5 text-[10.5px] text-ink-3">
              {[
                ['bg-surface-3', 'non évaluée'],
                ['bg-danger', 'fragile'],
                ['bg-warn', 'en cours'],
                ['bg-primary', 'solide'],
                ['bg-ok', 'maîtrisée'],
              ].map(([cls, label]) => (
                <span key={label} className="flex items-center gap-1">
                  <span className={`h-2.5 w-2.5 rounded-[3px] ${cls}`} />
                  {label}
                </span>
              ))}
            </div>
            <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-5">
              {(Object.keys(global.distribution) as Array<keyof typeof global.distribution>).map((key) => (
                <div key={key} className="rounded-lg bg-surface-2 px-2 py-1.5">
                  <p className="text-[10.5px] text-ink-3">{MASTERY_LABELS[key].name}</p>
                  <p className="text-[14px] font-semibold tabular-nums">{global.distribution[key]}</p>
                </div>
              ))}
            </div>

            <div className="mt-4">
              <p className="section-title mb-1">Évolution de votre maîtrise moyenne</p>
              <Sparkline points={heatSeries.map((h) => h.value)} label="Évolution de la maîtrise" />
              <div className="flex justify-between text-[10px] text-ink-3">
                <span>{heatSeries[0]?.label}</span>
                <span>{heatSeries[heatSeries.length - 1]?.label}</span>
              </div>
            </div>
          </Card>

          <div className="space-y-3">
            <Card padding="md">
              <SectionHeader title="Recommandations" description="Priorités calculées à partir de vos tentatives et erreurs." icon={<Sparkles size={15} />} />
              {recommendations.length ? (
                <ol className="space-y-1.5">
                  {recommendations.slice(0, 5).map((rec) => {
                    const concept = conceptById.get(rec.conceptId);
                    return (
                      <li key={rec.conceptId}>
                        <button
                          className="w-full rounded-[10px] border border-line px-2.5 py-2 text-left hover:bg-surface-2"
                          onClick={() => concept && setSelectedConcept(concept)}
                        >
                          <div className="flex items-center gap-1.5">
                            <span className="truncate text-[12.5px] font-medium">{rec.title}</span>
                            <Badge tone={rec.priorityScore > 45 ? 'danger' : rec.priorityScore > 25 ? 'warn' : 'primary'} className="ml-auto">
                              priorité {rec.priorityScore}
                            </Badge>
                          </div>
                          <p className="mt-0.5 line-clamp-2 text-[11.5px] leading-snug text-ink-3">{rec.reasons.join(' ')}</p>
                          <p className="mt-0.5 text-[10.5px] text-ink-3">≈ {rec.estimatedMinutes} min · {rec.action}</p>
                        </button>
                      </li>
                    );
                  })}
                </ol>
              ) : (
                <EmptyState title="Aucune action prioritaire" description="Vos notions évaluées ne présentent pas de faiblesse détectée." />
              )}
            </Card>

            <Card padding="md">
              <SectionHeader title="Notions oubliées" icon={<TriangleAlert size={15} />} description="Non pratiquées depuis plus de trois semaines et sous 70 %." />
              {forgotten.length ? (
                <ul className="space-y-1">
                  {forgotten.slice(0, 4).map((r) => (
                    <li key={r.conceptId} className="flex items-center gap-2 text-[12px]">
                      <span className="truncate">{conceptById.get(r.conceptId)?.title}</span>
                      <MasteryBadge score={r.score} />
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-[12px] text-ink-3">Aucune notion oubliée détectée.</p>
              )}
            </Card>

            <Card padding="md">
              <SectionHeader title="Non évaluées" description={`${notEvaluated.length} notion(s) sans tentative : ce n’est pas un échec.`} />
              <div className="flex flex-wrap gap-1">
                {notEvaluated.slice(0, 8).map((c) => (
                  <button key={c.id} className="chip hover:bg-surface-3" onClick={() => setSelectedConcept(c)}>
                    {c.title}
                  </button>
                ))}
                {notEvaluated.length > 8 && <span className="chip">+{notEvaluated.length - 8}</span>}
              </div>
            </Card>
          </div>
        </div>
      )}

      {tab === 'matieres' && (
        <div className="grid gap-3 sm:grid-cols-2">
          {subjectStats.map((stat) => {
            const subjectChapters = chapters.filter((c) => c.subjectId === stat.subject.id);
            return (
              <Card key={stat.subject.id} padding="md">
                <div className="mb-2 flex items-start justify-between gap-2">
                  <div>
                    <p className="text-[13.5px] font-semibold">{stat.subject.name}</p>
                    <p className="text-[11.5px] text-ink-3">{stat.evaluated}/{stat.total} notions évaluées</p>
                  </div>
                  <MasteryBadge score={stat.average} />
                </div>
                <ProgressBar value={stat.average ?? 0} tone={(stat.average ?? 0) >= 65 ? 'ok' : (stat.average ?? 0) >= 45 ? 'warn' : 'danger'} label={`Maîtrise en ${stat.subject.name}`} />
                <div className="mt-3 space-y-1.5">
                  {subjectChapters.map((chapter) => {
                    const chapterRecords = records.filter((r) => r.chapterId === chapter.id);
                    const evaluated = chapterRecords.filter((r) => r.score !== null);
                    const avg = evaluated.length ? Math.round(evaluated.reduce((s, r) => s + (r.score ?? 0), 0) / evaluated.length) : null;
                    return (
                      <div key={chapter.id} className="flex items-center gap-2">
                        <span className="min-w-0 flex-1 truncate text-[11.5px] text-ink-2">{chapter.name}</span>
                        <div className="w-20">
                          <ProgressBar value={avg ?? 0} height={4} tone={avg === null ? 'primary' : avg >= 65 ? 'ok' : avg >= 45 ? 'warn' : 'danger'} />
                        </div>
                        <span className="w-9 text-right text-[10.5px] tabular-nums text-ink-3">{avg === null ? '—' : `${avg}%`}</span>
                      </div>
                    );
                  })}
                </div>
                {stat.weakest.length > 0 && (
                  <div className="mt-2.5 rounded-lg bg-surface-2 px-2 py-1.5">
                    <p className="text-[10.5px] font-medium text-ink-3">Points faibles</p>
                    <p className="truncate text-[11.5px] text-ink-2">
                      {stat.weakest.map((r) => conceptById.get(r.conceptId)?.title).filter(Boolean).join(' · ')}
                    </p>
                  </div>
                )}
              </Card>
            );
          })}
        </div>
      )}

      {tab === 'revision' && (
        <div className="grid gap-3 lg:grid-cols-[1.3fr_1fr]">
          <div>
            {revisionOpen ? (
              <ExerciseRunner
                exercises={revisionExercises}
                source="brain"
                title="Révision recommandée"
                onFinished={logSession}
              />
            ) : (
              <Card padding="lg">
                <SectionHeader title="Session prête" description={`${revisionExercises.length} exercice(s) issus des notions les plus prioritaires.`} icon={<Flame size={15} />} />
                <ul className="mb-3 space-y-1">
                  {revisionExercises.slice(0, 6).map((e) => (
                    <li key={e.id} className="flex items-center gap-2 text-[12.5px] text-ink-2">
                      <span className="h-1 w-1 rounded-full bg-primary" />
                      {e.title}
                      <Badge className="ml-auto">difficulté {e.difficulty}</Badge>
                    </li>
                  ))}
                </ul>
                <Button variant="primary" onClick={() => setRevisionOpen(true)} icon={<Flame size={14} />}>Démarrer la session</Button>
              </Card>
            )}
          </div>
          <div className="space-y-3">
            <Card padding="md">
              <SectionHeader title="File de répétition espacée" description="Échéances calculées localement." />
              {queue.length ? (
                <ul className="space-y-1">
                  {queue.map((r) => (
                    <li key={r.conceptId} className="flex items-center gap-2 rounded-lg px-1.5 py-1 text-[12px]">
                      <span className="min-w-0 flex-1 truncate">{conceptById.get(r.conceptId)?.title}</span>
                      <MasteryBadge score={r.score} />
                      <span className="shrink-0 text-[10.5px] text-ink-3">{r.nextReviewAt ? relativeDay(r.nextReviewAt) : '—'}</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-[12px] text-ink-3">Aucune notion due. Le prochain passage sera planifié automatiquement après vos prochaines tentatives.</p>
              )}
            </Card>
            <Card padding="md">
              <SectionHeader title="Dernières sessions" />
              {sessions.length ? (
                <ul className="space-y-1.5">
                  {sessions.slice(0, 5).map((s) => (
                    <li key={s.id} className="flex items-center gap-2 text-[12px]">
                      <span className="text-ink-3">{new Date(s.at).toLocaleDateString('fr-FR', { day: '2-digit', month: 'short' })}</span>
                      <span className="truncate">{s.kind}</span>
                      <span className="ml-auto tabular-nums text-ink-2">{s.correct}/{s.items}</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-[12px] text-ink-3">Aucune session enregistrée.</p>
              )}
              <div className="mt-3">
                <p className="section-title mb-1">Réussites par session</p>
                <Bars
                  values={sessions.slice(0, 10).reverse().map((s) => s.correct)}
                  labels={sessions.slice(0, 10).reverse().map((s) => new Date(s.at).toLocaleDateString('fr-FR', { day: '2-digit' }))}
                />
              </div>
            </Card>
          </div>
        </div>
      )}

      {tab === 'objectifs' && (
        <div className="grid gap-3 lg:grid-cols-2">
          <Card padding="md">
            <SectionHeader title="Objectifs de progression" description="Un objectif par notion, évalué à partir de votre maîtrise estimée." icon={<Target size={15} />} />
            {targets.length ? (
              <div className="space-y-2">
                {targets.map((r) => {
                  const targetScore = r.targetScore ?? 80;
                  const concept = conceptById.get(r.conceptId);
                  const gap = Math.max(0, targetScore - (r.score ?? 0));
                  return (
                    <div key={r.conceptId} className="rounded-[10px] border border-line px-2.5 py-2">
                      <div className="flex items-center gap-2">
                        <span className="truncate text-[12.5px] font-medium">{concept?.title}</span>
                        <span className="ml-auto text-[11px] tabular-nums text-ink-3">{r.score ?? '—'} % / {targetScore} %</span>
                      </div>
                      <div className="mt-1.5">
                        <ProgressBar value={r.score ?? 0} tone={gap === 0 ? 'ok' : 'primary'} />
                      </div>
                      <p className="mt-1 text-[10.5px] text-ink-3">
                        {gap === 0
                          ? 'Objectif atteint — continuez à réviser pour maintenir le niveau.'
                          : `${gap} point(s) restants · prochaine révision ${r.nextReviewAt ? relativeDay(r.nextReviewAt) : 'à planifier'}`}
                      </p>
                    </div>
                  );
                })}
              </div>
            ) : (
              <EmptyState title="Aucun objectif défini" description="Choisissez une notion et un palier cible. L’avancement est calculé depuis vos tentatives réelles." action={<Button variant="primary" size="sm" onClick={() => setTargetOpen(true)}>Définir un objectif</Button>} />
            )}
          </Card>
          <Card padding="md">
            <SectionHeader title="Analyse des résultats récents" icon={<TrendingUp size={15} />} description="10 dernières tentatives enregistrées." />
            {attempts.slice(0, 10).length ? (
              <ul className="space-y-1">
                {attempts.slice(0, 10).map((a) => (
                  <li key={a.id} className="flex items-center gap-2 text-[12px]">
                    <span className={a.correct ? 'text-ok' : 'text-danger'}>{a.correct ? '✓' : '✗'}</span>
                    <span className="min-w-0 flex-1 truncate">{conceptById.get(a.conceptId ?? '')?.title ?? a.exerciseId}</span>
                    <Badge>{a.source}</Badge>
                    <span className="shrink-0 text-[10.5px] text-ink-3">{new Date(a.at).toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit' })}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-[12px] text-ink-3">Aucune tentative enregistrée pour l’instant.</p>
            )}
            <div className="mt-3 rounded-lg bg-surface-2 px-2.5 py-2">
              <p className="text-[11px] leading-relaxed text-ink-3">
                Le score de maîtrise est une <strong className="text-ink-2">estimation</strong> : exactitude pondérée,
                difficulté, régularité, indices et fraîcheur. Il ne mesure pas l’intelligence ni le potentiel.
              </p>
            </div>
          </Card>
        </div>
      )}

      {/* Détail notion */}
      <Modal
        open={!!selectedConcept}
        onClose={() => setSelectedConcept(null)}
        title={selectedConcept?.title ?? ''}
        description={selectedConcept ? `${subjectById.get(selectedConcept.subjectId)?.name} · ${chapterById.get(selectedConcept.chapterId)?.name}` : ''}
        size="lg"
      >
        {selectedConcept && (() => {
          const record = recordByConcept.get(selectedConcept.id);
          const conceptAttempts = attempts.filter((a) => a.conceptId === selectedConcept.id);
          return (
            <div className="space-y-3">
              <p className="text-[13px] leading-relaxed text-ink-2">{selectedConcept.description}</p>
              <div className="flex items-center gap-2">
                <MasteryBadge score={record?.score ?? null} />
                {record && <Badge tone="primary">{record.attempts} tentative(s)</Badge>}
                {record?.nextReviewAt && <Badge tone="violet">prochaine révision {relativeDay(record.nextReviewAt)}</Badge>}
              </div>
              {record?.score == null && (
                <div className="rounded-[10px] border border-dashed border-line-strong px-3 py-2 text-[12px] text-ink-3">
                  Cette notion n’a pas encore été évaluée. Utilisez l’entraînement pour obtenir une première estimation.
                </div>
              )}
              {record && record.score !== null && (
                <div>
                  <p className="section-title mb-1">Composantes du score</p>
                  <div className="space-y-1.5">
                    {[
                      ['Exactitude pondérée', 0.62],
                      ['Difficulté des réussites', 0.12],
                      ['Régularité', 0.12],
                      ['Autonomie (indices)', 0.09],
                      ['Fraîcheur', 0.05],
                    ].map(([label, weight]) => (
                      <div key={label as string} className="flex items-center gap-2 text-[11.5px]">
                        <span className="w-44 shrink-0 text-ink-2">{label as string}</span>
                        <div className="flex-1"><ProgressBar value={(record.weightedAccuracy ?? 0) * 100} height={4} /></div>
                        <span className="w-10 text-right text-[10.5px] tabular-nums text-ink-3">{Math.round((weight as number) * 100)} %</span>
                      </div>
                    ))}
                  </div>
                  <p className="mt-1.5 text-[11px] text-ink-3">
                    Intervalle proposé : {record.intervalDays || suggestIntervalDays(record.score, record.attempts)} jour(s).
                    Indices utilisés : {record.hintsUsed}. Score recalculé à chaque tentative.
                  </p>
                </div>
              )}
              <div>
                <p className="section-title mb-1">Tentatives ({conceptAttempts.length})</p>
                {conceptAttempts.length ? (
                  <ul className="max-h-40 space-y-1 overflow-y-auto">
                    {conceptAttempts.slice().reverse().map((a) => (
                      <li key={a.id} className="flex items-center gap-2 text-[11.5px]">
                        <span className={a.correct ? 'text-ok' : 'text-danger'}>{a.correct ? '✓' : '✗'}</span>
                        <span className="text-ink-3">{new Date(a.at).toLocaleString('fr-FR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })}</span>
                        <span className="truncate text-ink-2">réponse : {a.givenAnswer || '—'}</span>
                        <Badge className="ml-auto">{a.hintsUsed} indice(s)</Badge>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-[11.5px] text-ink-3">Aucune tentative.</p>
                )}
              </div>
              <div className="flex gap-1.5">
                <Button
                  variant="primary"
                  size="sm"
                  onClick={async () => {
                    const conceptExercises = exercises.filter((e) => e.conceptId === selectedConcept.id);
                    if (!conceptExercises.length) {
                      notify('Aucun exercice', { description: 'Créez une notion dédiée ou exercez-vous sur une notion proche.', tone: 'error' });
                      return;
                    }
                    setSelectedConcept(null);
                    setRevisionOpen(false);
                    setTab('revision');
                    notify('Exercices prêts', { description: `${conceptExercises.length} exercice(s) disponibles dans l’onglet Révision.`, tone: 'info' });
                  }}
                >
                  S’entraîner sur cette notion
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setTarget({ conceptId: selectedConcept.id, score: 80 });
                    setSelectedConcept(null);
                    setTargetOpen(true);
                  }}
                >
                  Définir un objectif
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={async () => {
                    const ok = await confirm({
                      title: 'Demander une révision immédiate ?',
                      description: 'La notion sera replacée en tête de file de révision.',
                      confirmLabel: 'Planifier',
                    });
                    if (!ok) return;
                    const existing = recordByConcept.get(selectedConcept.id);
                    if (existing) {
                      await getDB().mastery.put({ ...existing, nextReviewAt: Date.now(), updatedAt: Date.now() });
                    }
                    await reviewQueue(12).then(setQueue);
                    notify('Révision planifiée pour aujourd’hui', { tone: 'success' });
                  }}
                >
                  Replanifier
                </Button>
              </div>
            </div>
          );
        })()}
      </Modal>

      {/* Objectif */}
      <Modal
        open={targetOpen}
        onClose={() => setTargetOpen(false)}
        title="Définir un objectif de progression"
        description="Choisissez une notion et un palier cible. Aucun engagement, aucun classement."
        footer={
          <>
            <Button variant="outline" onClick={() => setTargetOpen(false)}>Annuler</Button>
            <Button variant="primary" onClick={saveTarget}>Enregistrer</Button>
          </>
        }
      >
        <div className="space-y-3">
          <Field label="Notion">
            <Select value={target.conceptId} onChange={(e) => setTarget({ ...target, conceptId: e.target.value })}>
              <option value="">Choisir une notion…</option>
              {concepts.map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}
            </Select>
          </Field>
          <Field label={`Palier cible : ${target.score} %`} hint="Objectif réaliste : 70 à 90 % selon la notion.">
            <Input type="range" min={50} max={100} step={5} value={target.score} onChange={(e) => setTarget({ ...target, score: Number(e.target.value) })} className="h-8 p-0" />
          </Field>
        </div>
      </Modal>
    </div>
  );
}
