import {
  AlarmClock, BookOpen, CalendarDays, Check, ChevronRight, ClipboardList, Clock3, FileText,
  LayoutGrid, ListChecks, Moon, Plus, Sparkles, Sun, Target, Trash2, TrendingUp,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { useNavigate,useSearchParams } from 'react-router-dom';
import { useLiveQuery } from '../../shared/hooks/useLiveQuery';
import { getDB } from '../../core/database/db';
import type {
  Assessment, Chapter, Concept, DailyGoal, Homework, MasteryRecord, Mistake, Project, Subject, TimetableSlot,
} from '../../core/types';
import { tahitiDate, currentQuarter, DAY_MS, dayKey, formatDuration, formatMinutes, formatTime, relativeDay, startOfDay } from '../../core/ids';
import { buildRecommendations } from '../../intelligence';
import { Badge } from '../../shared/components/Badge';
import {
  Button, Card, EmptyState, Field, Input, Modal, PageHeader, ProgressBar, SectionHeader, Select, Stat, Switch, Tabs, Textarea, useConfirm,
} from '../../shared/components/ui';
import { usePrefs, notify } from '../../core/store';
import { emit } from '../../core/events';
import { addTimelineEvent } from '../../core/database/timelineService';

type Mode = 'matin' | 'soir' | 'semaine';

const DAY_NAMES = ['', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'];

interface PriorityItem {
  id: string;
  kind: 'devoir' | 'controle' | 'revision' | 'projet';
  title: string;
  subtitle: string;
  score: number;
  minutes: number;
  route?: string;
  reasons: string[];
}

export function BriefingPage() {
  const navigate=useNavigate();
  const [params, setParams] = useSearchParams();
  const [mode, setMode] = useState<Mode>('matin');
  const [homeworkOpen, setHomeworkOpen] = useState(false);
  const [goalDraft, setGoalDraft] = useState('');
  const { prefs, setBriefing } = usePrefs();
  const { confirm } = useConfirm();

  const { data: subjects } = useLiveQuery<Subject[]>(() => getDB().subjects.orderBy('order').toArray());
  const { data: chapters } = useLiveQuery<Chapter[]>(() => getDB().chapters.toArray());
  const { data: timetable } = useLiveQuery<TimetableSlot[]>(() => getDB().timetable.toArray());
  const { data: homework } = useLiveQuery<Homework[]>(() => getDB().homework.toArray());
  const { data: assessments } = useLiveQuery<Assessment[]>(() => getDB().assessments.toArray());
  const { data: projects } = useLiveQuery<Project[]>(() => getDB().projects.toArray());
  const { data: goals } = useLiveQuery<DailyGoal[]>(() => getDB().goals.where('day').equals(dayKey()).toArray());
  const { data: mastery } = useLiveQuery<MasteryRecord[]>(() => getDB().mastery.toArray());
  const { data: concepts } = useLiveQuery<Concept[]>(() => getDB().concepts.toArray());
  const { data: mistakes } = useLiveQuery<Mistake[]>(() => getDB().mistakes.toArray());
  const { data: attempts } = useLiveQuery(() => getDB().attempts.toArray());

  useEffect(() => {
    if (params.get('action') === 'ajouter-devoir') {
      setHomeworkOpen(true);
      params.delete('action');
      setParams(params, { replace: true });
    }
  }, [params, setParams]);

  const subjectById = useMemo(() => new Map(subjects.map((s) => [s.id, s])), [subjects]);
  const chapterById = useMemo(() => new Map(chapters.map((c) => [c.id, c])), [chapters]);
  const now = Date.now();
  const quarter = currentQuarter();
  const weekday = tahitiDate().getDay(); // 0 = dimanche

  const todaySlots = useMemo(
    () =>
      timetable
        .filter((slot) => slot.date ? slot.date===dayKey() : slot.day === weekday && (slot.week === 'ALL' || slot.week === quarter))
        .sort((a, b) => a.start.localeCompare(b.start)),
    [timetable, weekday, quarter],
  );

  const tomorrowSlots = useMemo(() => {
    const nextDay = (weekday+1)%7;
    return timetable
      .filter((slot) => slot.date ? slot.date===dayKey(Date.now()+DAY_MS) : slot.day === nextDay && (slot.week === 'ALL' || slot.week === quarter))
      .sort((a, b) => a.start.localeCompare(b.start));
  }, [timetable, weekday, quarter]);

  const nowMinutes = tahitiDate().getHours() * 60 + tahitiDate().getMinutes();
  const nextCourse = todaySlots.find((slot) => {
    const [h, m] = slot.start.split(':').map(Number);
    return h * 60 + m >= nowMinutes;
  });

  const pendingHomework = homework.filter((h) => !h.done).sort((a, b) => a.dueAt - b.dueAt);
  const recentDone = homework.filter((h) => h.done && h.doneAt && now - h.doneAt < 3 * DAY_MS);
  const upcomingAssessments = assessments
    .filter((a) => a.at >= startOfDay(now))
    .sort((a, b) => a.at - b.at);

  const recommendations = useMemo(
    () => buildRecommendations({ concepts, mastery, mistakes, attempts }, 8),
    [concepts, mastery, mistakes, attempts],
  );

  const activeProjects = projects.filter((p) => !p.archived);

  /* ------------------------- Priorisation explicable ------------------------ */

  const priorities = useMemo<PriorityItem[]>(() => {
    const items: PriorityItem[] = [];
    for (const hw of pendingHomework) {
      const daysLeft = Math.ceil((startOfDay(hw.dueAt) - startOfDay(now)) / DAY_MS);
      const urgency = daysLeft <= 0 ? 60 : daysLeft === 1 ? 45 : daysLeft <= 3 ? 28 : 12;
      const boost = hw.priority === 'haute' ? 12 : hw.priority === 'basse' ? -4 : 0;
      const preparation = mastery
        .filter((m) => m.subjectId === hw.subjectId && m.score !== null && m.score < 55)
        .length;
      items.push({
        id: hw.id,
        kind: 'devoir',
        title: hw.title,
        subtitle: `${subjectById.get(hw.subjectId)?.short ?? ''} · pour ${relativeDay(hw.dueAt)} · ≈ ${formatMinutes(hw.estimatedMinutes)}`,
        score: urgency + boost + preparation * 4,
        minutes: hw.estimatedMinutes,
        reasons: [
          daysLeft <= 0 ? 'Échéance aujourd’hui' : daysLeft === 1 ? 'Échéance demain' : `Échéance dans ${daysLeft} jours`,
          `Priorité ${hw.priority}`,
          preparation > 0 ? `${preparation} notion(s) fragile(s) dans cette matière` : 'Aucune faiblesse marquée dans la matière',
        ],
      });
    }
    for (const ev of upcomingAssessments) {
      const daysLeft = Math.ceil((startOfDay(ev.at) - startOfDay(now)) / DAY_MS);
      if (daysLeft > 14) continue;
      const urgency = daysLeft <= 1 ? 58 : daysLeft <= 3 ? 44 : daysLeft <= 7 ? 30 : 16;
      const relatedMastery = mastery.filter((m) => ev.chapterIds.includes(m.chapterId) && m.score !== null);
      const avg = relatedMastery.length
        ? Math.round(relatedMastery.reduce((s, m) => s + (m.score ?? 0), 0) / relatedMastery.length)
        : null;
      items.push({
        id: ev.id,
        kind: 'controle',
        title: ev.title,
        subtitle: `${subjectById.get(ev.subjectId)?.short ?? ''} · ${relativeDay(ev.at)}${ev.prepared ? ' · préparé' : ' · non préparé'}`,
        score: urgency + (ev.prepared ? -10 : 8) + (avg !== null && avg < 60 ? 16 : 0),
        minutes: 30,
        reasons: [
          `Évaluation dans ${daysLeft} jour(s)`,
          ev.prepared ? 'Marquée comme préparée' : 'Préparation non cochée',
          avg === null ? 'Aucune maîtrise mesurée sur ces chapitres' : `Maîtrise moyenne des chapitres : ${avg} %`,
        ],
      });
    }
    for (const rec of recommendations.slice(0, 5)) {
      items.push({
        id: rec.conceptId,
        kind: 'revision',
        title: `Réviser : ${rec.title}`,
        subtitle: `${subjectById.get(rec.subjectId)?.short ?? ''} · ≈ ${rec.estimatedMinutes} min`,
        score: Math.round(rec.priorityScore * 0.75),
        minutes: rec.estimatedMinutes,
        route: '/mastery?action=reviser',
        reasons: rec.reasons,
      });
    }
    for (const project of activeProjects) {
      if (!project.dueAt) continue;
      const daysLeft = Math.ceil((startOfDay(project.dueAt) - startOfDay(now)) / DAY_MS);
      if (daysLeft > 10 || daysLeft < 0) continue;
      const open = project.tasks.filter((t) => !t.done).length;
      items.push({
        id: project.id,
        kind: 'projet',
        title: project.title,
        subtitle: `${open} tâche(s) restante(s) · échéance ${relativeDay(project.dueAt)}`,
        score: 20 + Math.max(0, 10 - daysLeft) * 3 + open,
        minutes: Math.min(60, open * 15),
        route: `/projects/${project.id}`,
        reasons: [`Échéance dans ${daysLeft} jour(s)`, `${open} tâche(s) ouverte(s)`],
      });
    }
    return items.sort((a, b) => b.score - a.score);
  }, [pendingHomework, upcomingAssessments, recommendations, activeProjects, mastery, subjectById, now]);

  const totalMinutes = priorities.slice(0, 5).reduce((s, p) => s + p.minutes, 0);

  const weekDays = useMemo(() => {
    const today = new Date(startOfDay());
    const monday = new Date(today);
    monday.setUTCDate(today.getUTCDate() - ((today.getUTCDay() + 6) % 7));
    return Array.from({ length: 7 }, (_, i) => {
      const date = new Date(monday);
      date.setUTCDate(monday.getUTCDate() + i);
      const slots = timetable.filter(
        (slot) => slot.date ? slot.date===dayKey(date) : slot.day === (i + 1 === 7 ? 0 : i + 1) && (slot.week === 'ALL' || slot.week === quarter),
      );
      const dueHw = pendingHomework.filter((h) => dayKey(h.dueAt) === dayKey(date));
      const evs = upcomingAssessments.filter((a) => dayKey(a.at) === dayKey(date));
      return { date, slots, dueHw, evs, isToday: dayKey(date) === dayKey() };
    });
  }, [timetable, quarter, pendingHomework, upcomingAssessments]);

  async function addHomework(form: {
    subjectId: string; chapterId: string; title: string; details: string; dueDate: string; estimatedMinutes: number; priority: 'basse' | 'normale' | 'haute';
  }) {
    if (!form.subjectId || !form.title.trim() || !form.dueDate) {
      notify('Champs requis', { description: 'Matière, titre et échéance sont nécessaires.', tone: 'error' });
      return;
    }
    const id = `hw_${Date.now()}`;
    await getDB().homework.put({
      id,
      subjectId: form.subjectId,
      chapterId: form.chapterId || null,
      title: form.title.trim(),
      details: form.details.trim(),
      dueAt: new Date(`${form.dueDate}T08:00:00-10:00`).getTime(),
      done: false,
      estimatedMinutes: form.estimatedMinutes,
      priority: form.priority,
      createdAt: Date.now(),
    });
    emit('homework:created', { homeworkId: id, title: form.title, subjectId: form.subjectId });
    await addTimelineEvent({ module: 'briefing', kind: 'devoir', title: `Devoir ajouté : ${form.title}`, subjectId: form.subjectId });
    setHomeworkOpen(false);
    notify('Devoir ajouté', { tone: 'success' });
  }

  async function toggleHomework(hw: Homework) {
    await getDB().homework.put({ ...hw, done: !hw.done, doneAt: hw.done ? null : Date.now() });
    if (!hw.done) {
      emit('homework:completed', { homeworkId: hw.id, title: hw.title, subjectId: hw.subjectId });
      await addTimelineEvent({ module: 'briefing', kind: 'devoir-termine', title: `Devoir terminé : ${hw.title}`, subjectId: hw.subjectId });
    }
  }

  async function removeHomework(hw: Homework) {
    const ok = await confirm({
      title: 'Supprimer ce devoir ?',
      description: 'Cette action ne supprime pas vos données de maîtrise associées.',
      confirmLabel: 'Supprimer',
      danger: true,
    });
    if (!ok) return;
    await getDB().homework.delete(hw.id);
    notify('Devoir supprimé', { tone: 'success' });
  }

  async function addGoal() {
    if (!goalDraft.trim()) return;
    await getDB().goals.put({ id: `goal_${Date.now()}`, day: dayKey(), text: goalDraft.trim(), done: false, createdAt: Date.now() });
    setGoalDraft('');
  }

  const greeting = (() => {
    const h = tahitiDate().getHours();
    if (h < 12) return 'Bonjour';
    if (h < 18) return 'Bon après-midi';
    return 'Bonsoir';
  })();

  const dateLabel = new Intl.DateTimeFormat('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).format(new Date());

  return (
    <div>
      <PageHeader
        eyebrow="Module 05"
        title={`${greeting}, ${prefs.profileName.split(' ')[0]}`}
        description={`${dateLabel} · semaine ${quarter === 'Q1' ? 'impaire (Q1)' : 'paire (Q2)'}. Toutes les informations proviennent de vos données locales ; rien n’est inventé si une donnée manque.`}
        actions={
          <>
            <Button variant="outline" icon={<Plus size={14} />} onClick={() => setHomeworkOpen(true)}>Ajouter un devoir</Button>
            <Button variant="outline" icon={<LayoutGrid size={14} />} onClick={() => { setMode('semaine'); }}>Vue semaine</Button>
          </>
        }
      />

      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <Tabs
          value={mode}
          onChange={setMode}
          tabs={[
            { id: 'matin', label: 'Briefing du matin', icon: <Sun size={13} /> },
            { id: 'soir', label: 'Préparer demain', icon: <Moon size={13} /> },
            { id: 'semaine', label: 'Vue hebdomadaire', icon: <CalendarDays size={13} /> },
          ]}
        />
        <div className="flex items-center gap-2">
          <Badge tone="primary" icon={<Clock3 size={11} />}>≈ {formatMinutes(totalMinutes)} de travail prioritaire</Badge>
          <Badge tone="violet">{quarter}</Badge>
        </div>
      </div>

      <div className="mb-3 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
        <Stat label="Cours aujourd’hui" value={todaySlots.length} hint={nextCourse ? `prochain : ${subjectById.get(nextCourse.subjectId)?.short} à ${nextCourse.start}` : 'Aucun cours restant'} />
        <Stat label="Devoirs ouverts" value={pendingHomework.length} tone={pendingHomework.length ? 'warn' : 'ok'} hint={`${recentDone.length} terminé(s) ces 3 jours`} />
        <Stat label="Évaluations à venir" value={upcomingAssessments.length} hint={upcomingAssessments[0] ? `prochaine ${relativeDay(upcomingAssessments[0].at)}` : 'Aucune planifiée'} tone={upcomingAssessments.length ? 'primary' : 'default'} />
        <Stat label="Révisions recommandées" value={recommendations.length} hint="Calculées localement" tone="primary" />
      </div>

      {mode === 'semaine' ? (
        <Card padding="md">
          <SectionHeader title="Semaine en cours" description={`Emploi du temps filtré sur la semaine ${quarter}.`} icon={<CalendarDays size={15} />} />
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-7">
            {weekDays.map((day) => (
              <div key={day.date.toISOString()} className={`rounded-[11px] border p-2 ${day.isToday ? 'border-primary bg-primary-softer' : 'border-line bg-surface'}`}>
                <p className="text-[11.5px] font-semibold capitalize">
                  {new Intl.DateTimeFormat('fr-FR', { weekday: 'short', day: 'numeric' }).format(day.date)}
                </p>
                <div className="mt-1 space-y-0.5">
                  {day.slots.map((slot) => (
                    <div key={slot.id} className="truncate rounded bg-surface-2 px-1 py-0.5 text-[10.5px]">
                      <span className="tabular-nums text-ink-3">{slot.start}</span> {subjectById.get(slot.subjectId)?.short}
                    </div>
                  ))}
                  {!day.slots.length && <p className="text-[10.5px] text-ink-3">Pas de cours</p>}
                </div>
                {day.dueHw.length > 0 && (
                  <p className="mt-1 text-[10.5px] font-medium text-warn">{day.dueHw.length} devoir(s)</p>
                )}
                {day.evs.length > 0 && (
                  <p className="text-[10.5px] font-medium text-danger">{day.evs.length} évaluation(s)</p>
                )}
              </div>
            ))}
          </div>
        </Card>
      ) : (
        <div className="grid gap-3 lg:grid-cols-[1.45fr_1fr]">
          <div className="space-y-3">
            {prefs.briefing.showTimetable && (
              <Card padding="md">
                <SectionHeader
                  title={mode === 'matin' ? 'Emploi du temps du jour' : 'Cours de demain'}
                  description={`Semaine ${quarter} — alternance Q1 (impaire) / Q2 (paire).`}
                  icon={<Clock3 size={15} />}
                  action={<Badge>{DAY_NAMES[weekday] || 'dimanche'}</Badge>}
                />
                {(mode === 'matin' ? todaySlots : tomorrowSlots).length ? (
                  <ol className="space-y-1">
                    {(mode === 'matin' ? todaySlots : tomorrowSlots).map((slot) => {
                      const isNext = nextCourse?.id === slot.id && mode === 'matin';
                      const passed = mode === 'matin' && Number(slot.end.slice(0, 2)) * 60 + Number(slot.end.slice(3)) < nowMinutes;
                      return (
                        <li
                          key={slot.id}
                          className={`flex items-center gap-2.5 rounded-[10px] border px-2.5 py-1.5 ${isNext ? 'border-primary bg-primary-softer' : 'border-line'} ${passed ? 'opacity-55' : ''}`}
                        >
                          <span className="shrink-0 whitespace-nowrap text-[11.5px] tabular-nums text-ink-3 sm:w-20">
                            {slot.start}–{slot.end}
                          </span>
                          <span className="min-w-0 flex-1 truncate text-[12.5px] font-medium">
                            {subjectById.get(slot.subjectId)?.name}
                          </span>
                          {slot.room && <Badge className="shrink-0">{slot.room}</Badge>}
                          {isNext && <Badge tone="primary" className="shrink-0">à venir</Badge>}
                        </li>
                      );
                    })}
                  </ol>
                ) : (
                  <p className="text-[12.5px] leading-relaxed text-ink-3">
                    Aucun cours enregistré pour ce jour dans votre emploi du temps. STUDYX n’affiche pas de cours fictif.
                  </p>
                )}
              </Card>
            )}

            {prefs.briefing.showHomework && (
              <Card padding="md">
                <SectionHeader title="Devoirs à terminer" description="Triés par échéance réelle." icon={<ClipboardList size={15} />} action={<Button size="sm" variant="ghost" icon={<Plus size={13} />} onClick={() => setHomeworkOpen(true)}>Ajouter</Button>} />
                {pendingHomework.length ? (
                  <ul className="space-y-1">
                    {pendingHomework.map((hw) => (
                      <li key={hw.id} className="flex items-center gap-2 rounded-[10px] border border-line px-2.5 py-1.5">
                        <button
                          onClick={() => toggleHomework(hw)}
                          className="checkbox-btn"
                          aria-label={`Marquer ${hw.title} comme terminé`}
                        >
                          <span className="checkbox-box" />
                        </button>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-[12.5px] font-medium">{hw.title}</p>
                          <p className="truncate text-[11px] text-ink-3">
                            {subjectById.get(hw.subjectId)?.short}
                            {hw.chapterId ? ` · ${chapterById.get(hw.chapterId)?.name}` : ''} · {relativeDay(hw.dueAt)} · ≈ {formatMinutes(hw.estimatedMinutes)}
                          </p>
                        </div>
                        <Badge tone={hw.priority === 'haute' ? 'danger' : hw.priority === 'basse' ? 'default' : 'warn'}>{hw.priority}</Badge>
                        <Button size="sm" variant="ghost" icon={<Trash2 size={12} />} onClick={() => removeHomework(hw)} aria-label="Supprimer" />
                      </li>
                    ))}
                  </ul>
                ) : (
                  <EmptyState icon={<Check size={17} />} title="Aucun devoir en attente" description="Ajoutez un devoir pour qu’il apparaisse dans le briefing, la chronologie et la recherche." />
                )}
              </Card>
            )}

            {prefs.briefing.showAssessments && (
              <Card padding="md">
                <SectionHeader title="Contrôles et évaluations" description="Niveau de préparation et maîtrise moyenne des chapitres concernés." icon={<AlarmClock size={15} />} />
                {upcomingAssessments.length ? (
                  <ul className="space-y-1.5">
                    {upcomingAssessments.slice(0, 5).map((ev) => {
                      const related = mastery.filter((m) => ev.chapterIds.includes(m.chapterId) && m.score !== null);
                      const avg = related.length ? Math.round(related.reduce((s, m) => s + (m.score ?? 0), 0) / related.length) : null;
                      return (
                        <li key={ev.id} className="rounded-[10px] border border-line px-2.5 py-2">
                          <div className="flex items-center gap-2">
                            <span className="min-w-0 flex-1 truncate text-[12.5px] font-medium">{ev.title}</span>
                            <Badge tone={ev.prepared ? 'ok' : 'warn'}>{ev.prepared ? 'préparé' : 'à préparer'}</Badge>
                          </div>
                          <p className="mt-0.5 text-[11px] text-ink-3">
                            {subjectById.get(ev.subjectId)?.name} · {relativeDay(ev.at)} · {new Date(ev.at).toLocaleDateString('fr-FR')}
                            {ev.coefficient ? ` · coef. ${ev.coefficient}` : ''}
                          </p>
                          <div className="mt-1 flex items-center gap-2">
                            <div className="flex-1"><ProgressBar value={avg ?? 0} height={4} tone={avg === null ? 'primary' : avg >= 65 ? 'ok' : avg >= 45 ? 'warn' : 'danger'} /></div>
                            <span className="text-[10.5px] tabular-nums text-ink-3">{avg === null ? 'non évalué' : `${avg} %`}</span>
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={async () => {
                                await getDB().assessments.put({ ...ev, prepared: !ev.prepared });
                                notify(ev.prepared ? 'Marqué à préparer' : 'Marqué comme préparé', { tone: 'success' });
                              }}
                            >
                              {ev.prepared ? 'Dépréparer' : 'Marquer préparé'}
                            </Button>
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                ) : (
                  <p className="text-[12.5px] text-ink-3">Aucune évaluation à venir enregistrée.</p>
                )}
              </Card>
            )}

            {prefs.briefing.showRevisions && (
              <Card padding="md">
                <SectionHeader title="Révisions recommandées" description="Basées sur votre maîtrise réelle et vos erreurs ouvertes." icon={<Sparkles size={15} />} action={<Button size="sm" variant="soft" onClick={() => { navigate('/mastery?action=reviser'); }}>Réviser</Button>} />
                {recommendations.length ? (
                  <ul className="space-y-1">
                    {recommendations.slice(0, 4).map((rec) => (
                      <li key={rec.conceptId} className="flex items-center gap-2 rounded-[10px] px-1.5 py-1">
                        <span className="h-1.5 w-1.5 rounded-full bg-primary" />
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-[12px] font-medium">{rec.title}</p>
                          <p className="truncate text-[11px] text-ink-3">{rec.reasons[0]}</p>
                        </div>
                        <Badge tone={rec.priorityScore > 45 ? 'danger' : rec.priorityScore > 25 ? 'warn' : 'primary'}>{rec.priorityScore}</Badge>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-[12.5px] text-ink-3">Aucune révision prioritaire détectée.</p>
                )}
              </Card>
            )}
          </div>

          <div className="space-y-3">
            <Card padding="md">
              <SectionHeader title="Priorités du jour" description="Score = échéance + difficulté + préparation." icon={<Target size={15} />} />
              {priorities.length ? (
                <ol className="space-y-1.5">
                  {priorities.slice(0, 6).map((item, index) => (
                    <li key={`${item.kind}-${item.id}`} className="rounded-[10px] border border-line px-2.5 py-2">
                      <div className="flex items-start gap-1.5">
                        <span className="mt-0.5 grid h-4 w-4 shrink-0 place-items-center rounded-full bg-primary-soft text-[9.5px] font-semibold text-primary-ink">{index + 1}</span>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-[12px] font-medium">{item.title}</p>
                          <p className="truncate text-[10.5px] text-ink-3">{item.subtitle}</p>
                        </div>
                        <button
                          onClick={() => item.route ? navigate(item.route) : undefined}
                          className="text-ink-3 hover:text-primary"
                          aria-label="Ouvrir"
                        >
                          <ChevronRight size={13} />
                        </button>
                      </div>
                      <p className="mt-1 text-[10px] leading-snug text-ink-3">{item.reasons.join(' · ')}</p>
                    </li>
                  ))}
                </ol>
              ) : (
                <p className="text-[12.5px] text-ink-3">Rien d’urgent : ajoutez un devoir ou une évaluation pour alimenter les priorités.</p>
              )}
              <p className="mt-2 text-[10.5px] leading-relaxed text-ink-3">
                Aucune priorité n’est inventée : chaque ligne provient d’un devoir, d’une évaluation, d’un projet ou d’une notion existants.
              </p>
            </Card>

            {prefs.briefing.showGoals && (
              <Card padding="md">
                <SectionHeader title="Objectifs du jour" description="Deux à trois objectifs réalistes." icon={<ListChecks size={15} />} />
                <div className="mb-2 flex gap-1.5">
                  <Input value={goalDraft} onChange={(e) => setGoalDraft(e.target.value)} placeholder="Nouvel objectif…" onKeyDown={(e) => e.key === 'Enter' && addGoal()} aria-label="Nouvel objectif" />
                  <Button size="sm" variant="primary" icon={<Plus size={13} />} onClick={addGoal} aria-label="Ajouter l’objectif" />
                </div>
                {goals.length ? (
                  <ul className="space-y-1">
                    {goals.map((goal) => (
                      <li key={goal.id} className="flex items-center gap-2">
                        <button
                          onClick={async () => {
                            await getDB().goals.put({ ...goal, done: !goal.done });
                          }}
                          className="checkbox-btn"
                          aria-label={goal.done ? 'Marquer non fait' : 'Marquer fait'}
                          aria-pressed={goal.done}
                        >
                          <span className={`checkbox-box ${goal.done ? 'border-ok bg-ok-soft' : ''}`}>
                            {goal.done && <Check size={10} className="text-ok" />}
                          </span>
                        </button>
                        <span className={`flex-1 truncate text-[12px] ${goal.done ? 'text-ink-3 line-through' : ''}`}>{goal.text}</span>
                        <button onClick={async () => { await getDB().goals.delete(goal.id); }} className="icon-btn text-ink-3 hover:text-danger" aria-label="Supprimer l’objectif">
                          <Trash2 size={11} />
                        </button>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-[11.5px] text-ink-3">Aucun objectif pour aujourd’hui.</p>
                )}
              </Card>
            )}

            {prefs.briefing.showProjects && (
              <Card padding="md">
                <SectionHeader title="Projets en cours" icon={<FileText size={15} />} />
                {activeProjects.length ? (
                  <ul className="space-y-1">
                    {activeProjects.map((p) => {
                      const done = p.tasks.filter((t) => t.done).length;
                      const pct = p.tasks.length ? Math.round((done / p.tasks.length) * 100) : 0;
                      return (
                        <li key={p.id} className="rounded-lg px-1 py-1">
                          <div className="flex items-center gap-2">
                            <span className="min-w-0 flex-1 truncate text-[12px]">{p.title}</span>
                            <span className="text-[10.5px] tabular-nums text-ink-3">{pct} %</span>
                          </div>
                          <ProgressBar value={pct} height={3} />
                        </li>
                      );
                    })}
                  </ul>
                ) : (
                  <p className="text-[12px] text-ink-3">Aucun projet actif.</p>
                )}
              </Card>
            )}

            {prefs.briefing.showDocuments && (
              <Card padding="md">
                <SectionHeader title="Documents utiles" description="Associés à vos projets en cours." icon={<BookOpen size={15} />} />
                {activeProjects.flatMap((p) => p.documents.map((d) => ({ ...d, project: p.title }))).length ? (
                  <ul className="space-y-1">
                    {activeProjects.flatMap((p) => p.documents.map((d) => ({ ...d, project: p.title }))).slice(0, 5).map((doc) => (
                      <li key={doc.id} className="flex items-center gap-2 text-[12px]">
                        <FileText size={12} className="shrink-0 text-ink-3" />
                        <span className="min-w-0 flex-1 truncate">{doc.name}</span>
                        <Badge>{doc.project}</Badge>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-[12px] text-ink-3">Aucun document associé pour l’instant.</p>
                )}
              </Card>
            )}

            <Card padding="md">
              <SectionHeader title="Personnaliser le briefing" description="Choisissez les blocs affichés." icon={<TrendingUp size={15} />} />
              <div className="divide-y divide-line">
                <Switch label="Emploi du temps" checked={prefs.briefing.showTimetable} onChange={(v) => setBriefing({ showTimetable: v })} />
                <Switch label="Devoirs" checked={prefs.briefing.showHomework} onChange={(v) => setBriefing({ showHomework: v })} />
                <Switch label="Évaluations" checked={prefs.briefing.showAssessments} onChange={(v) => setBriefing({ showAssessments: v })} />
                <Switch label="Révisions recommandées" checked={prefs.briefing.showRevisions} onChange={(v) => setBriefing({ showRevisions: v })} />
                <Switch label="Projets" checked={prefs.briefing.showProjects} onChange={(v) => setBriefing({ showProjects: v })} />
                <Switch label="Objectifs" checked={prefs.briefing.showGoals} onChange={(v) => setBriefing({ showGoals: v })} />
                <Switch label="Documents" checked={prefs.briefing.showDocuments} onChange={(v) => setBriefing({ showDocuments: v })} />
              </div>
            </Card>

            {(mode === 'soir') && (
              <Card padding="md" className="bg-primary-softer">
                <SectionHeader title="Résumé de la journée" icon={<Moon size={15} />} />
                <ul className="space-y-1 text-[12px] text-ink-2">
                  <li>• {todaySlots.length} cours programmé(s) aujourd’hui.</li>
                  <li>• {recentDone.length} devoir(s) terminé(s) sur les 3 derniers jours.</li>
                  <li>• {pendingHomework.filter((h) => h.dueAt < now + DAY_MS).length} devoir(s) à rendre demain.</li>
                  <li>• Temps de travail prioritaire estimé : {formatMinutes(totalMinutes)}.</li>
                </ul>
                <p className="mt-2 text-[10.5px] leading-relaxed text-ink-3">
                  Ces chiffres sont calculés depuis vos données. Aucun cours ou devoir n’est ajouté automatiquement.
                </p>
              </Card>
            )}
          </div>
        </div>
      )}

      <HomeworkModal open={homeworkOpen} onClose={() => setHomeworkOpen(false)} subjects={subjects} chapters={chapters} onSubmit={addHomework} />
    </div>
  );
}

function HomeworkModal({
  open, onClose, subjects, chapters, onSubmit,
}: {
  open: boolean;
  onClose: () => void;
  subjects: Subject[];
  chapters: Chapter[];
  onSubmit: (form: { subjectId: string; chapterId: string; title: string; details: string; dueDate: string; estimatedMinutes: number; priority: 'basse' | 'normale' | 'haute' }) => Promise<void>;
}) {
  const [form, setForm] = useState({
    subjectId: '', chapterId: '', title: '', details: '',
    dueDate: new Date(Date.now() + DAY_MS).toISOString().slice(0, 10),
    estimatedMinutes: 30, priority: 'normale' as 'basse' | 'normale' | 'haute',
  });

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Ajouter un devoir"
      description="Le devoir apparaîtra dans le briefing, la chronologie et l’index de recherche."
      footer={
        <>
          <Button variant="outline" onClick={onClose}>Annuler</Button>
          <Button variant="primary" onClick={() => { void onSubmit(form).then(() => setForm({ ...form, title: '', details: '', chapterId: '' })); }}>
            Ajouter
          </Button>
        </>
      }
    >
      <div className="space-y-3">
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Matière *">
            <Select value={form.subjectId} onChange={(e) => setForm({ ...form, subjectId: e.target.value, chapterId: '' })}>
              <option value="">Choisir…</option>
              {subjects.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
            </Select>
          </Field>
          <Field label="Chapitre">
            <Select value={form.chapterId} onChange={(e) => setForm({ ...form, chapterId: e.target.value })}>
              <option value="">—</option>
              {chapters.filter((c) => c.subjectId === form.subjectId).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </Select>
          </Field>
        </div>
        <Field label="Titre *">
          <Input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="Ex. Exercices 12 à 16 p. 84" />
        </Field>
        <Field label="Détails">
          <Textarea rows={2} value={form.details} onChange={(e) => setForm({ ...form, details: e.target.value })} />
        </Field>
        <div className="grid gap-3 sm:grid-cols-3">
          <Field label="Échéance *">
            <Input type="date" value={form.dueDate} onChange={(e) => setForm({ ...form, dueDate: e.target.value })} />
          </Field>
          <Field label="Durée estimée (min)">
            <Input type="number" min={5} step={5} value={form.estimatedMinutes} onChange={(e) => setForm({ ...form, estimatedMinutes: Number(e.target.value) })} />
          </Field>
          <Field label="Priorité">
            <Select value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value as typeof form.priority })}>
              <option value="basse">Basse</option>
              <option value="normale">Normale</option>
              <option value="haute">Haute</option>
            </Select>
          </Field>
        </div>
      </div>
    </Modal>
  );
}
