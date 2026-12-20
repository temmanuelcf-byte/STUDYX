import { useMemo } from "react";
import { useLocation } from "react-router-dom";
import "./finance.generated.css";
import "./finance.css";
import { ProgressProvider, useProgress } from "./state/progress";
import { MODULES, type ModuleMeta } from "./modules/meta";
import { useFinanceNavigation } from "./components/ModuleShell";
import { Quiz } from "./components/Quiz";
import { Disclaimer } from "./components/ui";
import { shuffle } from "./utils/format";
import { cn } from "./utils/cn";
import type { ModuleId, Question } from "./types";
import Vocab, { vocabQuestions } from "./modules/Vocab";
import Compta, { comptaQuestions } from "./modules/Compta";
import Inflation, { inflationQuestions } from "./modules/Inflation";
import Interets, { interetsQuestions } from "./modules/Interets";
import Histoire, { histoireQuestions } from "./modules/Histoire";
import Risques, { risquesQuestions } from "./modules/Risques";

const VIEWS: Record<ModuleId, () => React.JSX.Element> = {
  vocab: Vocab,
  compta: Compta,
  inflation: Inflation,
  interets: Interets,
  histoire: Histoire,
  risques: Risques,
};

const ALL_QUESTIONS: Question[][] = [
  vocabQuestions,
  comptaQuestions,
  inflationQuestions,
  interetsQuestions,
  histoireQuestions,
  risquesQuestions,
];

function ModuleCard({ m }: { m: ModuleMeta }) {
  const go = useFinanceNavigation();
  const { progress } = useProgress();
  const lesson = progress.visited[`${m.id}:lesson`];
  const lab = progress.visited[`${m.id}:lab`];
  const quiz = progress.quiz[m.id];
  const steps = [
    { label: "Leçon", done: !!lesson },
    { label: "Labo", done: !!lab },
    { label: "Quiz", done: !!quiz },
  ];
  return (
    <button
      type="button"
      onClick={() => go("/" + m.id)}
      className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white text-left shadow-sm transition hover:-translate-y-1 hover:shadow-xl"
    >
      <div className={cn("flex items-center justify-between bg-gradient-to-br p-5 text-white", m.accent.grad)}>
        <span className="text-4xl" aria-hidden>
          {m.icon}
        </span>
        <span className="rounded-full bg-white/20 px-2.5 py-1 text-xs font-semibold backdrop-blur">Module {m.num}</span>
      </div>
      <div className="flex flex-1 flex-col p-5">
        <h3 className="text-lg font-bold text-slate-900">{m.title}</h3>
        <p className="mt-1 flex-1 text-sm text-slate-600">{m.tagline}</p>
        <ul className="mt-3 space-y-1 text-xs text-slate-500">
          {m.objectives.map((o) => (
            <li key={o} className="flex gap-1.5">
              <span className={m.accent.text}>•</span>
              {o}
            </li>
          ))}
        </ul>
        <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3">
          <div className="flex gap-1.5">
            {steps.map((s) => (
              <span
                key={s.label}
                className={cn(
                  "rounded-full px-2 py-0.5 text-[11px] font-semibold",
                  s.done ? cn(m.accent.soft, m.accent.text) : "bg-slate-100 text-slate-400"
                )}
              >
                {s.done ? "✓ " : ""}
                {s.label}
              </span>
            ))}
          </div>
          <span className="text-xs font-medium text-slate-400">
            {quiz ? `Meilleur : ${quiz.best}/${quiz.total}` : `~${m.minutes} min`}
          </span>
        </div>
      </div>
    </button>
  );
}

function Home() {
  const go = useFinanceNavigation();
  const { progress, reset } = useProgress();
  const done = MODULES.reduce(
    (s, m) =>
      s +
      (progress.visited[`${m.id}:lesson`] ? 1 : 0) +
      (progress.visited[`${m.id}:lab`] ? 1 : 0) +
      (progress.quiz[m.id] ? 1 : 0),
    0
  );
  const total = MODULES.length * 3;
  const final = progress.quiz["final"];
  const ratio = done / total;

  return (
    <div>
      <header className="relative overflow-hidden bg-slate-950 text-white">
        <div className="pointer-events-none absolute -left-24 -top-24 h-96 w-96 rounded-full bg-indigo-600/30 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-32 right-0 h-96 w-96 rounded-full bg-emerald-500/20 blur-3xl" />
        <div className="relative mx-auto max-w-5xl px-4 py-14 sm:px-6 sm:py-20">
          <p className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3 py-1 text-xs font-semibold tracking-wide text-emerald-300">
            Éducation financière · niveau lycée
          </p>
          <h1 className="mt-5 max-w-3xl text-4xl font-extrabold leading-tight tracking-tight sm:text-6xl">
            FINANCEX
          </h1>
          <p className="mt-5 max-w-2xl text-lg leading-relaxed text-slate-300">
            Six modules pour comprendre l'économie du quotidien : vocabulaire, comptabilité, inflation, intérêts composés, histoire des
            marchés et risques. Des leçons courtes, des simulateurs à manipuler, des quiz corrigés.
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-4">
            <button
              type="button"
              onClick={() => go("/vocab")}
              className="nx-primary rounded-xl px-6 py-3 text-sm font-bold"
            >
              {done === 0 ? "Commencer le parcours →" : "Reprendre le parcours →"}
            </button>
            <div className="min-w-56 flex-1 sm:max-w-xs">
              <div className="mb-1 flex justify-between text-xs text-slate-400">
                <span>Ta progression</span>
                <span className="tabular-nums">
                  {done}/{total} étapes
                </span>
              </div>
              <div className="h-2.5 overflow-hidden rounded-full bg-white/10">
                <div className="h-full rounded-full bg-gradient-to-r from-emerald-400 to-sky-400 transition-all" style={{ width: `${ratio * 100}%` }} />
              </div>
            </div>
          </div>
        </div>
      </header>

      <section className="mx-auto max-w-5xl px-4 py-12 sm:px-6">
        <div className="mb-10 rounded-2xl border border-amber-200 bg-amber-50 p-5 text-sm leading-relaxed text-amber-900">
          <p className="font-bold">Simulations pédagogiques</p>
          <p className="mt-1">
            Ici, pas d'argent réel, pas de compte, pas d'achat : uniquement des exemples et des simulations fictives. Les contenus
            expliquent des mécanismes et ne constituent <strong>aucun conseil en investissement</strong> personnalisé.
          </p>
        </div>

        <div className="mb-6 flex items-end justify-between">
          <h2 className="text-2xl font-bold tracking-tight text-slate-900">Les modules</h2>
          <p className="text-sm text-slate-500">Chaque module = Leçon + Laboratoire + Quiz</p>
        </div>
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {MODULES.map((m) => (
            <ModuleCard key={m.id} m={m} />
          ))}
        </div>

        <button
          type="button"
          onClick={() => go("/defi")}
          className="mt-8 flex w-full flex-col items-start gap-3 rounded-2xl bg-gradient-to-r from-slate-900 to-indigo-900 p-6 text-left text-white shadow-lg transition hover:shadow-xl sm:flex-row sm:items-center sm:justify-between"
        >
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-indigo-300">Bilan</p>
            <h3 className="mt-0.5 text-xl font-bold">🏆 Défi final : 12 questions mélangées</h3>
            <p className="mt-1 text-sm text-slate-300">2 questions tirées au hasard dans chaque module, avec corrections détaillées.</p>
          </div>
          <span className="shrink-0 rounded-xl bg-white/10 px-4 py-2 text-sm font-semibold">
            {final ? `Meilleur score : ${final.best}/${final.total}` : "Relever le défi →"}
          </span>
        </button>

        <div className="mt-12 flex flex-col gap-4 border-t border-slate-200 pt-6 sm:flex-row sm:items-center sm:justify-between">
          <Disclaimer className="max-w-2xl" />
          <button
            type="button"
            onClick={() => {
              if (window.confirm("Effacer ta progression sur cet appareil ?")) reset();
            }}
            className="shrink-0 text-xs font-medium text-slate-400 underline hover:text-slate-700"
          >
            Réinitialiser ma progression
          </button>
        </div>
      </section>
    </div>
  );
}

function Final() {
  const go = useFinanceNavigation();
  const { saveQuiz } = useProgress();
  const questions = useMemo(
    () => shuffle(ALL_QUESTIONS.flatMap((qs) => shuffle(qs).slice(0, 2))),
    []
  );
  return (
    <div>
      <div className="bg-gradient-to-br from-slate-900 to-indigo-900 text-white">
        <div className="mx-auto max-w-5xl px-4 pb-8 pt-6 sm:px-6">
          <button type="button" onClick={() => go("/")} className="mb-5 text-sm font-medium text-white/70 hover:text-white">
            ← Tous les modules
          </button>
          <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">🏆 Défi final</h1>
          <p className="mt-1 text-slate-300">12 questions piochées dans les six modules.</p>
        </div>
      </div>
      <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6">
        <Quiz
          questions={questions}
          onFinish={(s, t) => saveQuiz("final", s, t)}
          intro="Ce défi mélange tous les thèmes. Prends ton temps : chaque réponse est suivie d'une correction détaillée. Un nouveau tirage de questions est généré à chaque visite."
        />
        <Disclaimer className="mt-8" />
      </div>
    </div>
  );
}

function Router() {
  const route = useLocation().pathname.slice("/finance/".length);
  if (route === "defi") return <Final />;
  const View = Object.hasOwn(VIEWS, route) ? VIEWS[route as ModuleId] : undefined;
  if (View) return <View key={route} />;
  return <Home />;
}

export default function App() {
  return (
    <ProgressProvider>
      <div className="finance-scope bg-slate-50 text-slate-900 antialiased">
        <Router />
      </div>
    </ProgressProvider>
  );
}
