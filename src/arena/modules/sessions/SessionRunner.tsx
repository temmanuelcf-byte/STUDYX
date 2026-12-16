import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BookOpen,
  Check,
  ChevronRight,
  Lightbulb,
  RotateCcw,
  Sparkles,
  Timer,
  Trophy,
  X,
  Zap,
} from 'lucide-react';
import { Badge } from '../../shared/components/Badge';
import { Button, Card, ProgressBar, SectionHeader, Stat } from '../../shared/components/ui';
import { Tex } from '../../shared/components/Math';
import { notify } from '../../core/store';
import { recordAttempt } from '../../core/services/attemptService';
import {
  MODE_LABELS,
  adaptiveShouldStop,
  buildReport,
  formatDuration,
  isAnswerCorrect,
  modeMinutes,
  nextAdaptiveItem,
  plannedExercises,
  plannedQuiz,
} from '../../../sessions/engine.mjs';
import type {
  SessionAttemptResult,
  SessionExercise,
  SessionMode,
  SessionReport,
  StudyxSession,
  QuizQuestion,
} from '../../../sessions/types';
import { SessionContent } from './SessionContent';
import { logSessionFinished, syncSession } from '../../../sessions/connector';

type Item =
  | { kind: 'exercise'; item: SessionExercise }
  | { kind: 'quiz'; item: QuizQuestion };

interface Feedback {
  correct: boolean;
  expected: string;
  steps: string[];
  pitfall?: string;
}

const MODES: Array<{ id: SessionMode; title: string; time: string; detail: string; icon: typeof Zap }> = [
  { id: 'express', title: 'Express', time: '5–10 min', detail: '2 exercices · 3 quiz', icon: Zap },
  { id: 'standard', title: 'Standard', time: '20–35 min', detail: '4 exercices · 4 quiz', icon: Timer },
  { id: 'approfondi', title: 'Approfondi', time: '45–60 min', detail: 'Tous les items · laboratoire', icon: BookOpen },
  { id: 'adaptatif', title: 'Adaptatif', time: '10–55 min', detail: 'Difficulté ajustée', icon: Sparkles },
];

const itemId = (entry: Item) => entry.item.id;
const itemDifficulty = (entry: Item) => (entry.kind === 'exercise' ? entry.item.difficulty : 2);

export function SessionRunner({ session }: { session: StudyxSession }) {
  const [phase, setPhase] = useState<'intro' | 'running' | 'report'>('intro');
  const [mode, setMode] = useState<SessionMode>('standard');
  const [starting, setStarting] = useState(false);
  const [startedAt, setStartedAt] = useState(0);
  const [now, setNow] = useState(Date.now());
  const [currentIndex, setCurrentIndex] = useState(0);
  const [given, setGiven] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const [hintsShown, setHintsShown] = useState(0);
  const [attempts, setAttempts] = useState<SessionAttemptResult[]>([]);
  const [completedAdaptive, setCompletedAdaptive] = useState<string[]>([]);
  const [report, setReport] = useState<SessionReport | null>(null);
  const [labDone, setLabDone] = useState({ done: 0, total: 0 });
  const itemStartedAt = useRef(Date.now());
  const finishedRef = useRef(false);

  const fixedItems = useMemo<Item[]>(() => {
    if (mode === 'adaptatif') return [];
    return [
      ...(plannedExercises(session, mode) as SessionExercise[]).map((item) => ({ kind: 'exercise' as const, item })),
      ...(plannedQuiz(session, mode) as QuizQuestion[]).map((item) => ({ kind: 'quiz' as const, item })),
    ];
  }, [session, mode]);

  const adaptivePool = useMemo(
    () => [
      ...session.exercises.map((item) => ({
        id: item.id,
        difficulty: item.difficulty,
        progression: item.progression,
        kind: 'exercise' as const,
        item,
      })),
      ...session.quiz.map((item) => ({
        id: item.id,
        difficulty: 2,
        progression: 2,
        kind: 'quiz' as const,
        item,
      })),
    ],
    [session],
  );

  const adaptiveNext = useMemo(() => {
    if (mode !== 'adaptatif' || phase !== 'running') return null;
    return nextAdaptiveItem(adaptivePool, completedAdaptive, attempts) as
      | (typeof adaptivePool)[number]
      | null;
  }, [mode, phase, adaptivePool, completedAdaptive, attempts]);

  const current: Item | null =
    mode === 'adaptatif'
      ? adaptiveNext
        ? adaptiveNext.kind === 'exercise'
          ? { kind: 'exercise' as const, item: adaptiveNext.item as SessionExercise }
          : { kind: 'quiz' as const, item: adaptiveNext.item as QuizQuestion }
        : null
      : fixedItems[currentIndex] ?? null;

  const sections = session.modes[mode]?.sections ?? session.modes.standard.sections;
  const currentId = current ? itemId(current) : null;

  useEffect(() => {
    if (phase !== 'running') return;
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, [phase]);

  useEffect(() => {
    setGiven('');
    setSubmitted(false);
    setFeedback(null);
    setHintsShown(0);
    itemStartedAt.current = Date.now();
  }, [currentId]);

  useEffect(() => {
    if (phase === 'running' && !current && attempts.length > 0 && !finishedRef.current) {
      finish();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, current, attempts.length]);

  async function start() {
    setStarting(true);
    try {
      await syncSession(session);
    } catch {
      notify('Connexion partielle', {
        description: 'La séance reste utilisable ; certaines données n’ont pas pu être reliées à Brain ou Flashcards.',
        tone: 'info',
      });
    }
    finishedRef.current = false;
    setAttempts([]);
    setCompletedAdaptive([]);
    setCurrentIndex(0);
    setReport(null);
    setLabDone({ done: 0, total: 0 });
    setStartedAt(Date.now());
    setNow(Date.now());
    itemStartedAt.current = Date.now();
    setPhase('running');
    setStarting(false);
  }

  const handleLabProgress = useCallback((done: number, total: number) => {
    setLabDone((previous) => (previous.done === done && previous.total === total ? previous : { done, total }));
  }, []);

  const finish = useCallback(() => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    const finishedAt = Date.now();
    const nextReport = buildReport(session, mode, attempts, startedAt, finishedAt) as SessionReport;
    setReport(nextReport);
    setPhase('report');
    void logSessionFinished({
      session,
      score: nextReport.score,
      correct: nextReport.correct,
      total: nextReport.total,
      durationMs: nextReport.durationMs,
      mode,
    }).catch(() => undefined);
  }, [session, mode, attempts, startedAt]);

  function submit() {
    if (!current || !given.trim() || submitted) return;
    const correct = isAnswerCorrect(current.item, given) as boolean;
    const isExercise = current.kind === 'exercise';
    const expected = isExercise
      ? current.item.answer
      : current.item.choices[current.item.answerIndex];
    const steps = isExercise ? current.item.correction.steps : [current.item.correction];
    const pitfall = isExercise ? current.item.correction.pitfall : undefined;
    const durationMs = Math.max(250, Date.now() - itemStartedAt.current);
    const attempt: SessionAttemptResult = {
      id: `${session.id}:${current.item.id}:${Date.now()}`,
      itemId: current.item.id,
      itemKind: current.kind,
      competencyId: current.item.competencyId,
      conceptId: current.item.conceptId,
      correct,
      given,
      hintsUsed: hintsShown,
      durationMs,
      difficulty: itemDifficulty(current),
    };

    setAttempts((previous) => [...previous, attempt]);
    setSubmitted(true);
    setFeedback({ correct, expected, steps, pitfall });

    const solution = isExercise
      ? [current.item.correction.summary, ...current.item.correction.steps]
      : [current.item.correction];
    void recordAttempt({
      exercise: {
        id: `${session.id}:${current.item.id}`,
        conceptId: current.item.conceptId,
        subjectId: session.subject.id,
        chapterId: session.chapter.id,
        title: isExercise ? current.item.title : `Quiz — ${session.chapter.title}`,
        prompt: current.item.prompt,
        answer: expected,
        alternatives: isExercise ? current.item.alternatives : undefined,
        solution,
        difficulty: itemDifficulty(current),
      },
      given,
      source: 'sessions',
      correctOverride: correct,
      hintsUsed: hintsShown,
      durationMs,
      sessionId: session.id,
    }).catch(() => {
      notify('Réponse non enregistrée', {
        description: 'La correction reste affichée, mais Mastery et Mistakes n’ont pas reçu cette tentative.',
        tone: 'error',
      });
    });
  }

  function next() {
    if (!current) return;
    if (mode === 'adaptatif') {
      const completed = [...completedAdaptive, current.item.id];
      setCompletedAdaptive(completed);
      const stop = adaptiveShouldStop(session, completed, attempts, Date.now() - startedAt, 4) as boolean;
      if (stop || !nextAdaptiveItem(adaptivePool, completed, attempts)) {
        finish();
      }
      return;
    }
    if (currentIndex + 1 >= fixedItems.length) {
      finish();
      return;
    }
    setCurrentIndex((index) => index + 1);
  }

  function reset() {
    finishedRef.current = false;
    setPhase('intro');
    setAttempts([]);
    setCompletedAdaptive([]);
    setCurrentIndex(0);
    setGiven('');
    setSubmitted(false);
    setFeedback(null);
    setHintsShown(0);
    setReport(null);
    setLabDone({ done: 0, total: 0 });
  }

  const minutes = modeMinutes(session, mode) as { min: number; max: number };
  const elapsedSeconds = phase === 'running' ? Math.floor((now - startedAt) / 1000) : 0;
  const progressTotal =
    mode === 'adaptatif'
      ? Math.min(8, adaptivePool.length)
      : Math.max(1, fixedItems.length);
  const progressValue = mode === 'adaptatif' ? attempts.length : currentIndex + (submitted ? 1 : 0);

  if (phase === 'report' && report) {
    return (
      <ReportView
        session={session}
        report={report}
        onReset={reset}
        modeLabel={MODE_LABELS[mode] ?? mode}
        labDone={labDone}
      />
    );
  }

  if (phase === 'intro') {
    return (
      <div className="space-y-4">
        <Card padding="lg" className="sx-intro-card">
          <SectionHeader
            title="Choisis ton format de révision"
            description="Le même contenu, quatre niveaux d’engagement. Tu pourras revenir à la fiche de cours à tout moment."
            action={<Badge tone="violet">{session.durationLabel}</Badge>}
          />
          <div className="sx-mode-grid">
            {MODES.map((entry) => {
              const Icon = entry.icon;
              return (
                <button
                  type="button"
                  key={entry.id}
                  className="sx-mode-card"
                  aria-pressed={mode === entry.id}
                  onClick={() => setMode(entry.id)}
                >
                  <span className="sx-mode-title"><Icon size={14} /> {entry.title}</span>
                  <span className="block sx-mode-time">{entry.time}</span>
                  <span className="mt-1 block text-[10.5px] leading-snug sx-muted">{entry.detail}</span>
                </button>
              );
            })}
          </div>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <Button variant="primary" icon={<ArrowRight size={15} />} onClick={start} loading={starting}>
              Commencer en mode {MODE_LABELS[mode]?.toLowerCase() ?? mode}
            </Button>
            <span className="text-[10.5px] sx-muted">
              {formatBudget(minutes)} · correction immédiate · progression enregistrée localement
            </span>
          </div>
        </Card>

        <Card padding="lg">
          <SectionHeader
            title="Fiche de révision"
            description="Tout ce qui est nécessaire pour réussir la séance, sans source externe."
            action={<Badge tone="primary">{session.competencies.length} compétences</Badge>}
          />
          <SessionContent
            session={session}
            sections={sections as string[]}
            onLabProgress={handleLabProgress}
          />
        </Card>

        <Card padding="md" className="border-dashed">
          <p className="text-[12px] leading-relaxed sx-muted">
            <strong style={{ color: 'var(--sx-violet-900, #43129A)' }}>Après la séance :</strong> les tentatives alimentent
            Mastery (score par notion) et Mistakes (carnet d’erreurs). Les flashcards de la séance sont ajoutées à ton deck
            de matière, et l’activité apparaît dans Timeline.
          </p>
        </Card>
      </div>
    );
  }

  if (!current) {
    return (
      <Card padding="lg">
        <p className="text-[13px] font-semibold">La séance est terminée.</p>
        <Button variant="primary" className="mt-2" onClick={finish}>Afficher le bilan</Button>
      </Card>
    );
  }

  const isExercise = current.kind === 'exercise';
  const choices = isExercise
    ? (current.item.choices ?? (current.item.kind === 'vrai-faux' ? ['Vrai', 'Faux'] : []))
    : current.item.choices;
  const hints = isExercise ? current.item.hints : [];
  const competency = session.competencies.find((entry) => entry.id === current.item.competencyId);
  const progressPct = Math.min(100, (progressValue / progressTotal) * 100);
  const timerLabel = formatDuration(elapsedSeconds);
  const budgetLabel = formatBudget(minutes);

  return (
    <div className="space-y-4">
      <Card padding="md">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <Badge tone="violet">{MODE_LABELS[mode]}</Badge>
            <Badge tone="primary">{isExercise ? 'Exercice' : 'Quiz'}</Badge>
            {competency && <Badge tone="default">{competency.short}</Badge>}
            {mode === 'adaptatif' && <Badge tone="warn">difficulté {itemDifficulty(current)}/5</Badge>}
          </div>
          <div className="flex items-center gap-3 text-[11px] sx-muted">
            <span className="inline-flex items-center gap-1"><Timer size={12} /> {timerLabel} / {budgetLabel}</span>
            <span className="font-semibold tabular-nums">{progressValue}/{progressTotal}</span>
          </div>
        </div>
        <div className="mt-2"><ProgressBar value={progressPct} tone={mode === 'adaptatif' ? 'violet' : 'primary'} label="Progression dans la séance" /></div>
        <div className="mt-2 flex items-center justify-between text-[10.5px] sx-muted">
          <span>{session.title}</span>
          <button type="button" className="underline decoration-dotted underline-offset-2" onClick={finish}>
            Terminer et voir le bilan
          </button>
        </div>
      </Card>

      <details className="rounded-[12px] border" style={{ borderColor: 'var(--sx-line)', background: 'var(--sx-card)' }}>
        <summary className="cursor-pointer px-3 py-2 text-[11.5px] font-semibold" style={{ color: 'var(--sx-violet-900, #43129A)' }}>
          Revoir la fiche de révision (cours, définitions, schémas)
        </summary>
        <div className="border-t px-3 py-3" style={{ borderColor: 'var(--sx-line)' }}>
          <SessionContent session={session} sections={sections as string[]} onLabProgress={handleLabProgress} />
        </div>
      </details>

      <section className="sx-item-shell" aria-live="polite">
        <div className="mb-1 flex items-center justify-between gap-2">
          <span className="sx-item-kicker">
            {mode === 'adaptatif' ? 'Parcours adaptatif' : `${isExercise ? 'Exercice' : 'Quiz'} ${currentIndex + 1} sur ${fixedItems.length}`}
          </span>
          {isExercise && <span className="text-[10px] sx-muted">≈ {Math.round(current.item.timeSec / 60) || 1} min</span>}
        </div>

        <h2 className="text-[15px] font-semibold leading-snug" style={{ color: 'var(--sx-ink, #15121D)' }}>
          {isExercise ? current.item.title : `Question ${current.item.id}`}
        </h2>
        <p className="mt-1.5 text-[13px] leading-relaxed" style={{ color: 'var(--sx-ink, #15121D)' }}>
          {current.item.prompt}
        </p>
        {current.item.latex && <div className="mt-1 text-[14px]"><Tex>{current.item.latex}</Tex></div>}

        <div className="mt-3 space-y-1.5">
          {choices.length > 0 ? (
            choices.map((choice, index) => {
              const selected = given === choice;
              return (
                <button
                  type="button"
                  key={`${current.item.id}-choice-${index}`}
                  className="sx-choice"
                  aria-pressed={selected}
                  onClick={() => !submitted && setGiven(choice)}
                  disabled={submitted}
                >
                  <span
                    className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full border text-[10px] font-bold"
                    style={{
                      borderColor: selected ? 'var(--sx-violet-500, #792EF0)' : 'var(--sx-line)',
                      background: selected ? 'var(--sx-violet-500, #792EF0)' : 'transparent',
                      color: selected ? '#fff' : 'var(--sx-muted, #5c5868)',
                    }}
                  >
                    {String.fromCharCode(65 + index)}
                  </span>
                  <span>{choice}</span>
                </button>
              );
            })
          ) : (
            <input
              className="sx-answer"
              value={given}
              onChange={(event) => setGiven(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === 'Enter') submit();
              }}
              placeholder="Écris ta réponse…"
              disabled={submitted}
              aria-label="Ta réponse"
            />
          )}
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-2">
          {!submitted && hints.length > 0 && (
            <Button
              size="sm"
              variant="ghost"
              icon={<Lightbulb size={13} />}
              onClick={() => setHintsShown((count) => Math.min(hints.length, count + 1))}
            >
              {hintsShown === 0 ? 'Afficher un indice' : `Indice suivant (${hintsShown}/${hints.length})`}
            </Button>
          )}
          {!submitted ? (
            <Button variant="primary" onClick={submit} disabled={!given.trim()} icon={<Check size={14} />}>
              Valider ma réponse
            </Button>
          ) : (
            <Button variant="primary" onClick={next} icon={<ChevronRight size={14} />}>
              {moduleNextLabel(mode, currentIndex, fixedItems.length)}
            </Button>
          )}
          {!submitted && isExercise && <span className="text-[10px] sx-muted">Un indice compte dans le bilan.</span>}
        </div>

        {hintsShown > 0 && !submitted && (
          <ul className="mt-2 space-y-1">
            {hints.slice(0, hintsShown).map((hint) => (
              <li key={hint.id} className="rounded-[9px] px-2 py-1.5 text-[11.5px] leading-snug" style={{ background: 'rgba(8,176,209,.08)' }}>
                <Lightbulb size={11} className="mr-1 inline" /> {hint.text}
              </li>
            ))}
          </ul>
        )}

        {submitted && feedback && (
          <div className="sx-feedback mt-3" data-correct={feedback.correct}>
            <p className="flex items-center gap-1.5 font-bold" style={{ color: feedback.correct ? '#2F8F6B' : '#B23A48' }}>
              {feedback.correct ? <Check size={15} /> : <X size={15} />}
              {feedback.correct ? 'Bonne réponse' : 'Réponse à corriger'}
            </p>
            <p className="mt-1">
              Réponse attendue : <strong style={{ color: 'var(--sx-ink, #15121D)' }}>{feedback.expected}</strong>
            </p>
            <ol className="sx-step-list mt-2">
              {feedback.steps.map((step, index) => <li key={`${current.item.id}-correction-${index}`}>{step}</li>)}
            </ol>
            {feedback.pitfall && <p className="mt-1.5 text-[11px] sx-muted">Piège à éviter : {feedback.pitfall}</p>}
            {!feedback.correct && (
              <p className="mt-1.5 text-[11px] sx-muted">
                Cette erreur rejoint Mistakes et pourra devenir une flashcard de révision.
              </p>
            )}
          </div>
        )}
      </section>
    </div>
  );
}

function formatBudget(minutes: { min: number; max: number }) {
  if (!minutes.max) return 'durée libre';
  if (minutes.max === minutes.min) return `${minutes.min} min`;
  return `${minutes.min}–${minutes.max} min`;
}

function moduleNextLabel(mode: SessionMode, index: number, total: number) {
  if (mode === 'adaptatif') return 'Question suivante';
  return index + 1 >= total ? 'Voir mon bilan' : 'Question suivante';
}

function ReportView({
  session,
  report,
  onReset,
  modeLabel,
  labDone,
}: {
  session: StudyxSession;
  report: SessionReport;
  onReset: () => void;
  modeLabel: string;
  labDone: { done: number; total: number };
}) {
  return (
    <div className="space-y-4">
      <Card padding="lg">
        <div className="grid gap-4 sm:grid-cols-[1.1fr_1fr] sm:items-center">
          <div>
            <p className="section-title mb-1">Bilan de séance · mode {modeLabel}</p>
            <div className="sx-report-score">
              <strong>{report.score}</strong>
              <span className="text-[18px] font-semibold">%</span>
              <span className="ml-1 text-[12px]" style={{ color: 'var(--sx-muted, #5c5868)' }}>{report.scale.label}</span>
            </div>
            <p className="mt-1.5 text-[12.5px] leading-relaxed sx-muted">{report.scale.advice}</p>
            <div className="mt-3 flex flex-wrap gap-1.5">
              <Badge tone="primary">{report.correct}/{report.total} réussis</Badge>
              <Badge tone="violet">{formatDuration(report.durationMs / 1000)}</Badge>
              <Badge tone="default">{report.hintsUsed} indice(s)</Badge>
              {labDone.total > 0 && <Badge tone={labDone.done === labDone.total ? 'ok' : 'warn'}>Labo {labDone.done}/{labDone.total}</Badge>}
            </div>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <Stat label="Compétences" value={`${report.competencies.filter((entry) => entry.score !== null).length}/${report.competencies.length}`} tone="primary" />
            <Stat label="Items" value={report.total} tone="violet" />
            <Stat label="Série" value={`${session.subject.short}`} />
            <Stat label="Chapitre" value={`S${String(session.order).padStart(2, '0')}`} />
          </div>
        </div>
      </Card>

      <Card padding="lg">
        <SectionHeader title="Bilan par compétence" description="Chaque compétence est calculée à partir des items réellement travaillés." />
        <div className="space-y-3">
          {report.competencies.map((entry) => (
            <div key={entry.competencyId}>
              <div className="mb-1 flex items-center justify-between gap-2 text-[11.5px]">
                <span className="font-semibold">{entry.label}</span>
                <span className="tabular-nums sx-muted">
                  {entry.score === null ? 'non évaluée' : `${entry.score} % · ${entry.correct}/${entry.total}`}
                </span>
              </div>
              <ProgressBar value={entry.score ?? 0} tone={entry.score === null ? 'warn' : entry.score >= 70 ? 'ok' : entry.score >= 50 ? 'warn' : 'danger'} />
              <p className="mt-1 text-[10.5px] leading-snug sx-muted">{entry.advice}</p>
            </div>
          ))}
        </div>
      </Card>

      <div className="grid gap-3 lg:grid-cols-2">
        <Card padding="lg">
          <SectionHeader title="Recommandations" description="Une suite de travail adaptée à ton score." />
          <div className="space-y-2">
            {report.recommendations.length === 0 && <p className="text-[12px] sx-muted">Aucune recommandation spécifique : refais la séance en mode approfondi.</p>}
            {report.recommendations.map((recommendation) => (
              <div key={recommendation.id} className="rounded-[11px] border p-2.5" style={{ borderColor: 'var(--sx-line)', background: 'var(--sx-soft)' }}>
                <p className="text-[12px] font-semibold">{recommendation.title} <span className="font-normal sx-muted">· {recommendation.minutes} min</span></p>
                <ul className="mt-1 list-disc space-y-0.5 pl-4 text-[11px] leading-snug sx-muted">
                  {recommendation.actions.map((action) => <li key={action}>{action}</li>)}
                </ul>
              </div>
            ))}
          </div>
        </Card>

        <Card padding="lg">
          <SectionHeader title="Continuer" description="Les notions à revoir et la suite du parcours." />
          <div className="space-y-2">
            {report.nextSessionIds.map((id) => (
              <Link key={id} to={`/sessions/${id}`} className="flex items-center justify-between rounded-[10px] border px-2.5 py-2 text-[12px] font-semibold transition-colors hover:border-violet" style={{ borderColor: 'var(--sx-line)' }}>
                <span>{id}</span>
                <ArrowRight size={14} />
              </Link>
            ))}
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            <Button variant="primary" icon={<RotateCcw size={14} />} onClick={onReset}>Recommencer</Button>
            <Link to="/sessions"><Button variant="outline">Bibliothèque des séances</Button></Link>
          </div>
          <p className="mt-2 text-[10.5px] leading-relaxed sx-muted">
            Mastery, Mistakes et Flashcards ont reçu les tentatives de cette séance. Retrouve les erreurs dans Mistakes et
            les cartes dans Languages.
          </p>
        </Card>
      </div>

      <Card padding="md" className="border-dashed">
        <p className="flex items-start gap-2 text-[11.5px] leading-relaxed sx-muted">
          <Trophy size={15} className="mt-0.5 shrink-0" style={{ color: 'var(--sx-cyan-600, #08B0D1)' }} />
          <span>
            Garde une trace : relis les étapes de correction des items échoués, puis programme une révision à J+2 et J+7.
            Une séance n’est pas une fin : c’est une preuve d’apprentissage de plus dans STUDYX Mastery.
          </span>
        </p>
      </Card>
    </div>
  );
}
