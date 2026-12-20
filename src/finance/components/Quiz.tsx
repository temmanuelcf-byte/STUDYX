import { useMemo, useState } from "react";
import type { Question } from "../types";
import { shuffle } from "../utils/format";
import { cn } from "../utils/cn";
import { Button } from "./ui";

type Prepared = Question & { opts: string[]; correct: number };

function prepare(questions: Question[]): Prepared[] {
  return questions.map((q) => {
    const order = shuffle(q.options.map((_, i) => i));
    return { ...q, opts: order.map((i) => q.options[i]), correct: order.indexOf(q.answer) };
  });
}

const letters = ["A", "B", "C", "D", "E"];

export function Quiz({
  questions,
  onFinish,
  intro,
}: {
  questions: Question[];
  onFinish: (score: number, total: number) => void;
  intro?: string;
}) {
  const [attempt, setAttempt] = useState(0);
  const prepared = useMemo(() => prepare(questions), [questions, attempt]); // eslint-disable-line react-hooks/exhaustive-deps
  const [started, setStarted] = useState(false);
  const [cur, setCur] = useState(0);
  const [sel, setSel] = useState<number | null>(null);
  const [checked, setChecked] = useState(false);
  const [answers, setAnswers] = useState<(number | null)[]>([]);
  const [done, setDone] = useState(false);

  const restart = () => {
    setAttempt((a) => a + 1);
    setCur(0);
    setSel(null);
    setChecked(false);
    setAnswers([]);
    setDone(false);
    setStarted(true);
  };

  if (!started) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
        <p className="text-4xl" aria-hidden>
          📝
        </p>
        <h3 className="mt-3 text-xl font-bold text-slate-900">Quiz — {questions.length} questions</h3>
        <p className="mx-auto mt-2 max-w-md text-sm text-slate-600">
          {intro ??
            "Réponds, valide, puis lis la correction détaillée après chaque question. Tu peux recommencer autant de fois que tu veux : seul ton meilleur score est conservé."}
        </p>
        <Button className="mt-5" onClick={() => setStarted(true)}>
          Commencer le quiz
        </Button>
      </div>
    );
  }

  if (done) {
    const score = prepared.reduce((s, q, i) => s + (answers[i] === q.correct ? 1 : 0), 0);
    const ratio = score / prepared.length;
    const msg =
      ratio === 1
        ? "Sans faute ! Tu maîtrises ce module."
        : ratio >= 0.7
          ? "Très bien ! Relis les corrections des erreurs pour tout verrouiller."
          : ratio >= 0.4
            ? "Pas mal, mais certaines notions sont à revoir : relis la leçon puis réessaie."
            : "Pas de panique : retourne à la leçon et au laboratoire, puis retente le quiz.";
    return (
      <div className="space-y-6">
        <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
          <p className="text-sm font-semibold uppercase tracking-widest text-slate-400">Ton score</p>
          <p className="mt-1 text-6xl font-extrabold tabular-nums text-slate-900">
            {score}
            <span className="text-3xl text-slate-400"> / {prepared.length}</span>
          </p>
          <div className="mx-auto mt-4 h-2.5 max-w-xs overflow-hidden rounded-full bg-slate-100">
            <div
              className={cn("h-full rounded-full", ratio >= 0.7 ? "bg-emerald-500" : ratio >= 0.4 ? "bg-amber-500" : "bg-rose-500")}
              style={{ width: `${ratio * 100}%` }}
            />
          </div>
          <p className="mx-auto mt-4 max-w-md text-sm text-slate-600">{msg}</p>
          <Button className="mt-5" onClick={restart}>
            Recommencer
          </Button>
        </div>

        <h3 className="text-lg font-bold text-slate-900">Correction détaillée</h3>
        <ol className="space-y-4">
          {prepared.map((q, i) => {
            const ok = answers[i] === q.correct;
            return (
              <li
                key={q.id}
                className={cn(
                  "rounded-2xl border p-5",
                  ok ? "border-emerald-200 bg-emerald-50/60" : "border-rose-200 bg-rose-50/60"
                )}
              >
                <p className="text-sm font-semibold text-slate-900">
                  <span className={cn("mr-2 inline-flex h-6 w-6 items-center justify-center rounded-full text-xs text-white", ok ? "bg-emerald-600" : "bg-rose-600")}>
                    {ok ? "✓" : "✗"}
                  </span>
                  {i + 1}. {q.q}
                </p>
                <div className="mt-3 space-y-1 text-sm">
                  {!ok && (
                    <p className="text-rose-700">
                      Ta réponse : <span className="font-medium">{answers[i] === null || answers[i] === undefined ? "—" : q.opts[answers[i]!]}</span>
                    </p>
                  )}
                  <p className="text-emerald-800">
                    Bonne réponse : <span className="font-semibold">{q.opts[q.correct]}</span>
                  </p>
                </div>
                <p className="mt-3 rounded-lg bg-white/80 p-3 text-sm leading-relaxed text-slate-700">{q.explain}</p>
              </li>
            );
          })}
        </ol>
      </div>
    );
  }

  const q = prepared[cur];
  const isLast = cur === prepared.length - 1;

  const validate = () => {
    if (sel === null) return;
    setChecked(true);
    setAnswers((a) => {
      const c = [...a];
      c[cur] = sel;
      return c;
    });
  };

  const next = () => {
    if (isLast) {
      const finalAnswers = [...answers];
      const score = prepared.reduce((s, p, i) => s + (finalAnswers[i] === p.correct ? 1 : 0), 0);
      onFinish(score, prepared.length);
      setDone(true);
    } else {
      setCur(cur + 1);
      setSel(null);
      setChecked(false);
    }
  };

  const good = checked && sel === q.correct;

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
      <div className="mb-5 flex items-center justify-between text-sm">
        <span className="font-semibold text-slate-500">
          Question {cur + 1} / {prepared.length}
        </span>
        <div className="flex gap-1.5" aria-hidden>
          {prepared.map((p, i) => (
            <span
              key={p.id}
              className={cn(
                "h-2 w-6 rounded-full",
                i < cur || (i === cur && checked)
                  ? answers[i] === p.correct
                    ? "bg-emerald-500"
                    : "bg-rose-500"
                  : i === cur
                    ? "bg-slate-800"
                    : "bg-slate-200"
              )}
            />
          ))}
        </div>
      </div>

      <h3 className="text-lg font-bold leading-snug text-slate-900 sm:text-xl">{q.q}</h3>

      <div role="radiogroup" className="mt-5 space-y-2.5">
        {q.opts.map((o, i) => {
          const isSel = sel === i;
          const isCorrect = checked && i === q.correct;
          const isWrong = checked && isSel && i !== q.correct;
          return (
            <button
              key={o}
              type="button"
              role="radio"
              aria-checked={isSel}
              disabled={checked}
              onClick={() => setSel(i)}
              className={cn(
                "flex w-full items-start gap-3 rounded-xl border-2 p-3.5 text-left text-sm transition sm:text-base",
                !checked && (isSel ? "border-slate-900 bg-slate-50" : "border-slate-200 hover:border-slate-400 hover:bg-slate-50"),
                isCorrect && "border-emerald-500 bg-emerald-50",
                isWrong && "border-rose-500 bg-rose-50",
                checked && !isCorrect && !isWrong && "border-slate-200 opacity-60"
              )}
            >
              <span
                className={cn(
                  "mt-0.5 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-bold",
                  isCorrect ? "bg-emerald-500 text-white" : isWrong ? "bg-rose-500 text-white" : isSel ? "bg-slate-900 text-white" : "bg-slate-100 text-slate-600"
                )}
              >
                {isCorrect ? "✓" : isWrong ? "✗" : letters[i]}
              </span>
              <span className="text-slate-800">{o}</span>
            </button>
          );
        })}
      </div>

      {checked && (
        <div
          className={cn("mt-5 rounded-xl border p-4 text-sm leading-relaxed", good ? "border-emerald-200 bg-emerald-50 text-emerald-900" : "border-rose-200 bg-rose-50 text-rose-900")}
          role="status"
        >
          <p className="font-bold">{good ? "Bonne réponse !" : "Pas tout à fait."}</p>
          {!good && (
            <p className="mt-0.5">
              La bonne réponse était : <strong>{q.opts[q.correct]}</strong>
            </p>
          )}
          <p className="mt-2 text-slate-700">{q.explain}</p>
        </div>
      )}

      <div className="mt-6 flex justify-end">
        {!checked ? (
          <Button onClick={validate} disabled={sel === null}>
            Valider
          </Button>
        ) : (
          <Button onClick={next}>{isLast ? "Voir mon résultat" : "Question suivante →"}</Button>
        )}
      </div>
    </div>
  );
}
