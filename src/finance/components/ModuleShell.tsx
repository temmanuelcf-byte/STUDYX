import { useNavigate } from "react-router-dom";
import { useEffect, useState, type ReactNode } from "react";
import type { ModuleId, Question } from "../types";
import { getMeta, MODULES } from "../modules/meta";
import { useProgress } from "../state/progress";
import { Quiz } from "./Quiz";
import { Disclaimer } from "./ui";
import { cn } from "../utils/cn";

type Tab = "lesson" | "lab" | "quiz";
const TABS: { id: Tab; label: string; icon: string }[] = [
  { id: "lesson", label: "Leçon", icon: "📚" },
  { id: "lab", label: "Laboratoire", icon: "🔬" },
  { id: "quiz", label: "Quiz", icon: "✅" },
];

export function useFinanceNavigation() {
  const navigate = useNavigate();
  return (path: string) => navigate("/finance" + (path === "/" ? "" : path));
}

export function ModuleShell({
  id,
  lesson,
  lab,
  questions,
}: {
  id: ModuleId;
  lesson: ReactNode;
  lab: ReactNode;
  questions: Question[];
}) {
  const go = useFinanceNavigation();
  const meta = getMeta(id);
  const { progress, markVisited, saveQuiz } = useProgress();
  const [tab, setTab] = useState<Tab>("lesson");

  useEffect(() => {
    if (tab !== "quiz") markVisited(id, tab);
  }, [tab, id, markVisited]);

  const idx = MODULES.findIndex((m) => m.id === id);
  const prev = MODULES[idx - 1];
  const next = MODULES[idx + 1];
  const best = progress.quiz[id];

  return (
    <div>
      <div className={cn("bg-gradient-to-br text-white", meta.accent.grad)}>
        <div className="mx-auto max-w-5xl px-4 pb-8 pt-6 sm:px-6">
          <button
            type="button"
            onClick={() => go("/")}
            className="mb-5 text-sm font-medium text-white/80 hover:text-white"
          >
            ← Tous les modules
          </button>
          <div className="flex items-start gap-4">
            <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-white/20 text-3xl backdrop-blur" aria-hidden>
              {meta.icon}
            </span>
            <div>
              <p className="text-xs font-semibold uppercase tracking-widest text-white/70">
                Module {meta.num} · ~{meta.minutes} min
              </p>
              <h1 className="text-2xl font-extrabold tracking-tight sm:text-4xl">{meta.title}</h1>
              <p className="mt-1 text-white/90">{meta.tagline}</p>
            </div>
          </div>
          <div className="mt-5 flex flex-wrap gap-2">
            {meta.objectives.map((o) => (
              <span key={o} className="rounded-full bg-white/15 px-3 py-1 text-xs font-medium backdrop-blur sm:text-sm">
                🎯 {o}
              </span>
            ))}
          </div>
        </div>
      </div>

      <div className="sticky top-0 z-20 border-b border-slate-200 bg-white/90 backdrop-blur">
        <div className="mx-auto flex max-w-5xl gap-1 px-4 sm:px-6" role="tablist">
          {TABS.map((t) => (
            <button
              key={t.id}
              role="tab"
              aria-selected={tab === t.id}
              onClick={() => {
                setTab(t.id);
                document.querySelector(".nx-main")?.scrollTo({ top: 0 });
              }}
              className={cn(
                "relative flex items-center gap-2 px-3 py-3.5 text-sm font-semibold transition sm:px-5",
                tab === t.id ? meta.accent.text : "text-slate-500 hover:text-slate-800"
              )}
            >
              <span aria-hidden>{t.icon}</span>
              {t.label}
              {t.id === "quiz" && best && (
                <span className="rounded-full bg-emerald-100 px-1.5 py-0.5 text-[11px] font-bold text-emerald-700">
                  {best.best}/{best.total}
                </span>
              )}
              {tab === t.id && <span className={cn("absolute inset-x-2 bottom-0 h-0.5 rounded-full", meta.accent.solid)} />}
            </button>
          ))}
        </div>
      </div>

      <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
        <div className={tab === "lesson" ? "block" : "hidden"}>{lesson}</div>
        <div className={tab === "lab" ? "block" : "hidden"}>{lab}</div>
        {tab === "quiz" && (
          <Quiz questions={questions} onFinish={(s, t) => saveQuiz(id, s, t)} />
        )}

        <div className="mt-10 flex items-center justify-between gap-3 border-t border-slate-200 pt-6 text-sm">
          {tab !== "quiz" ? (
            <button
              type="button"
              onClick={() => {
                setTab(tab === "lesson" ? "lab" : "quiz");
                document.querySelector(".nx-main")?.scrollTo({ top: 0 });
              }}
              className={cn("rounded-xl px-4 py-2.5 font-semibold text-white", meta.accent.solid)}
            >
              {tab === "lesson" ? "Passer au laboratoire →" : "Passer au quiz →"}
            </button>
          ) : (
            <span />
          )}
          <div className="flex gap-4">
            {prev && (
              <button type="button" onClick={() => go("/" + prev.id)} className="font-medium text-slate-500 hover:text-slate-900">
                ← {prev.title}
              </button>
            )}
            {next && (
              <button type="button" onClick={() => go("/" + next.id)} className="font-medium text-slate-500 hover:text-slate-900">
                {next.title} →
              </button>
            )}
          </div>
        </div>
        <Disclaimer className="mt-6" />
      </div>
    </div>
  );
}
