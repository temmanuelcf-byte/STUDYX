/**
 * Moteur d'entraînement partagé (Math, Mastery, Brain, Languages, Code).
 * - Enregistre chaque tentative via attemptService (→ maîtrise, erreurs, chronologie).
 * - Affiche indices, correction détaillée et explique la réponse.
 * - Aucune réponse n'est validée sans passer par la comparaison déterministe.
 */
import { Check, Lightbulb, RotateCcw, X, ArrowRight, Timer } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import clsx from 'clsx';
import type { Exercise } from '../../core/types';
import { recordAttempt } from '../../core/services/attemptService';
import { Button, Card, ProgressBar, Textarea } from './ui';
import { Tex } from './Math';
import { Badge } from './Badge';
import { useConfirm } from './ui';
import { notify } from '../../core/store';

export interface ExerciseRunnerProps {
  exercises: Exercise[];
  source: 'math' | 'languages' | 'code' | 'brain' | 'mistakes' | 'atlas';
  title?: string;
  sessionKind?: 'entrainement' | 'controle';
  onFinished?: (summary: { items: number; correct: number; durationMs: number }) => void;
  compact?: boolean;
}

export function ExerciseRunner({
  exercises,
  source,
  title,
  sessionKind = 'entrainement',
  onFinished,
  compact,
}: ExerciseRunnerProps) {
  const [index, setIndex] = useState(0);
  const [answer, setAnswer] = useState('');
  const [hintsUsed, setHintsUsed] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const [result, setResult] = useState<{ correct: boolean; mistakeId: string | null } | null>(null);
  const [correctCount, setCorrectCount] = useState(0);
  const [busy, setBusy] = useState(false);
  const startedAt = useRef(Date.now());
  const questionStart = useRef(Date.now());
  const sessionStart = useRef(Date.now());
  const { confirm } = useConfirm();

  const exercise = exercises[index];
  const isLast = index === exercises.length - 1;

  useEffect(() => {
    setAnswer('');
    setHintsUsed(0);
    setRevealed(false);
    setResult(null);
    questionStart.current = Date.now();
  }, [index, exercise?.id]);

  const choices = useMemo(() => exercise?.choices ?? [], [exercise]);

  if (!exercises.length) {
    return (
      <Card padding="md">
        <p className="text-[13px] text-ink-3">Aucun exercice disponible pour cette sélection.</p>
      </Card>
    );
  }

  async function submit(value?: string) {
    if (!exercise || busy) return;
    const given = value ?? answer;
    if (!given.trim()) {
      notify('Réponse vide', { description: 'Saisissez une réponse ou utilisez « Voir la correction ».', tone: 'error' });
      return;
    }
    setBusy(true);
    try {
      const res = await recordAttempt({
        exercise: {
          id: exercise.id,
          conceptId: exercise.conceptId,
          subjectId: exercise.subjectId,
          chapterId: exercise.chapterId,
          title: exercise.title,
          prompt: exercise.prompt,
          answer: exercise.answer,
          alternatives: exercise.alternatives,
          solution: exercise.solution,
          difficulty: exercise.difficulty,
        },
        given,
        source,
        hintsUsed,
        durationMs: Date.now() - questionStart.current,
      });
      setResult({ correct: res.correct, mistakeId: res.mistakeId });
      setRevealed(true);
      if (res.correct) setCorrectCount((c) => c + 1);
    } catch (err) {
      notify('Enregistrement impossible', { description: (err as Error).message, tone: 'error' });
    } finally {
      setBusy(false);
    }
  }

  function next() {
    if (isLast) {
      const summary = {
        items: exercises.length,
        correct: correctCount,
        durationMs: Date.now() - sessionStart.current,
      };
      onFinished?.(summary);
      if (!onFinished) notify('Série terminée', { description: `${correctCount}/${exercises.length} réussis.`, tone: 'success' });
      return;
    }
    setIndex((i) => i + 1);
  }

  async function restart() {
    const ok = await confirm({
      title: 'Recommencer la série ?',
      description: 'Les tentatives déjà enregistrées restent dans votre historique de maîtrise.',
      confirmLabel: 'Recommencer',
    });
    if (!ok) return;
    setIndex(0);
    setCorrectCount(0);
    sessionStart.current = Date.now();
  }

  const elapsed = Math.round((Date.now() - startedAt.current) / 1000);

  return (
    <Card padding={compact ? 'sm' : 'md'} className="flex flex-col">
      <div className="mb-2.5 flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="text-[10.5px] font-medium uppercase tracking-wide text-ink-3">
            {title ?? 'Entraînement'} · {sessionKind === 'controle' ? 'mode contrôle' : 'mode entraînement'}
          </p>
          <h3 className="mt-0.5 text-[14px] font-semibold leading-snug">{exercise.title}</h3>
        </div>
        <div className="flex shrink-0 items-center gap-1.5">
          <Badge>{index + 1}/{exercises.length}</Badge>
          <Badge tone="primary">difficulté {exercise.difficulty}/5</Badge>
        </div>
      </div>

      <ProgressBar value={index + (revealed ? 1 : 0)} max={exercises.length} height={4} label="Progression de la série" />

      <div className="mt-3 rounded-[11px] bg-surface-2 px-3 py-2.5">
        <p className="text-[13px] leading-relaxed text-ink">{exercise.prompt}</p>
        {exercise.latex && (
          <div className="mt-1.5 overflow-x-auto text-[13px]">
            <Tex display>{exercise.latex}</Tex>
          </div>
        )}
      </div>

      {!revealed && (
        <div className="mt-3">
          {exercise.kind === 'qcm' && choices.length ? (
            <div className="grid gap-1.5 sm:grid-cols-2">
              {choices.map((choice) => (
                <button
                  key={choice}
                  onClick={() => { setAnswer(choice); void submit(choice); }}
                  disabled={busy}
                  className="rounded-[10px] border border-line bg-surface px-3 py-2 text-left text-[12.5px] transition-colors hover:border-primary hover:bg-primary-softer disabled:opacity-60"
                >
                  {choice}
                </button>
              ))}
            </div>
          ) : (
            <div className="flex flex-col gap-2 sm:flex-row">
              <Textarea
                rows={2}
                value={answer}
                onChange={(e) => setAnswer(e.target.value)}
                placeholder="Votre réponse…"
                aria-label="Votre réponse"
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    void submit();
                  }
                }}
              />
              <Button variant="primary" onClick={() => submit()} loading={busy} disabled={!answer.trim()} className="sm:self-end">
                Valider
              </Button>
            </div>
          )}
        </div>
      )}

      {revealed && result && (
        <div className="mt-3 animate-slide-up">
          <div
            className={clsx(
              'flex items-center gap-2 rounded-[10px] px-3 py-2',
              result.correct ? 'bg-ok-soft text-ok' : 'bg-danger-soft text-danger',
            )}
          >
            {result.correct ? <Check size={15} /> : <X size={15} />}
            <p className="text-[12.5px] font-medium">
              {result.correct ? 'Réponse juste' : `Réponse attendue : ${exercise.answer}`}
            </p>
            {!result.correct && result.mistakeId && (
              <span className="ml-auto text-[11px] opacity-80">ajoutée au carnet d’erreurs</span>
            )}
          </div>
          <div className="mt-2 rounded-[10px] border border-line px-3 py-2">
            <p className="section-title mb-1">Correction détaillée</p>
            <ol className="space-y-1">
              {exercise.solution.map((step, i) => (
                <li key={i} className="flex gap-2 text-[12.5px] leading-relaxed text-ink-2">
                  <span className="mt-px grid h-4 w-4 shrink-0 place-items-center rounded-full bg-surface-3 text-[9.5px] font-semibold text-ink-3">
                    {i + 1}
                  </span>
                  {step}
                </li>
              ))}
            </ol>
            {hintsUsed > 0 && (
              <p className="mt-1.5 text-[11px] text-ink-3">
                {hintsUsed} indice(s) consulté(s) — la maîtrise en tient compte comme un indicateur léger, jamais comme une sanction.
              </p>
            )}
          </div>
        </div>
      )}

      <div className="mt-3 flex flex-wrap items-center gap-1.5">
        {!revealed && exercise.hints.length > 0 && (
          <Button
            variant="ghost"
            size="sm"
            icon={<Lightbulb size={13} />}
            onClick={() => setHintsUsed((h) => Math.min(h + 1, exercise.hints.length))}
            disabled={hintsUsed >= exercise.hints.length}
          >
            Indice {hintsUsed > 0 ? `(${hintsUsed}/${exercise.hints.length})` : ''}
          </Button>
        )}
        {!revealed && (
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              setRevealed(true);
              setResult({ correct: false, mistakeId: null });
            }}
          >
            Voir la correction
          </Button>
        )}
        {revealed && (
          <>
            <Button variant="primary" size="sm" icon={<ArrowRight size={13} />} onClick={next}>
              {isLast ? 'Terminer la série' : 'Exercice suivant'}
            </Button>
            <Button variant="ghost" size="sm" icon={<RotateCcw size={13} />} onClick={restart}>
              Recommencer
            </Button>
          </>
        )}
        <span className="ml-auto flex items-center gap-1 text-[11px] tabular-nums text-ink-3">
          <Timer size={11} /> {Math.floor(elapsed / 60)} min {elapsed % 60} s · {correctCount}/{index + (revealed ? 1 : 0)} réussis
        </span>
      </div>

      {hintsUsed > 0 && !revealed && (
        <div className="mt-2 space-y-1.5">
          {exercise.hints.slice(0, hintsUsed).map((hint, i) => (
            <div key={i} className="rounded-[9px] border border-warn/25 bg-warn-soft px-2.5 py-1.5 text-[12px] text-warn">
              {hint.text}
            </div>
          ))}
        </div>
      )}
    </Card>
  );
}
