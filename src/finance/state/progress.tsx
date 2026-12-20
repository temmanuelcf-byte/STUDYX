import { useSyncExternalStore } from "react";
import { store } from "../../legacy/core/store.js";
import {
  createContext,
  useCallback,
  useContext,

  useMemo,

  type ReactNode,
} from "react";

type QuizResult = { best: number; total: number; attempts: number };
type Progress = {
  visited: Record<string, boolean>;
  quiz: Record<string, QuizResult>;
};

const key = "financeEducation";
const empty: Progress = { visited: {}, quiz: {} };
const subscribe = (notify: () => void) => store.on(notify);
function read(): Progress {
  const saved = store.get(key, empty);
  return saved && typeof saved.visited === "object" && saved.visited && typeof saved.quiz === "object" && saved.quiz ? saved : empty;
}

function update(fn: (progress: Progress) => Progress) {
  const prior = read();
  const next = fn(prior);
  if (next !== prior) store.set(key, next);
}

type Ctx = {
  progress: Progress;
  markVisited: (moduleId: string, tab: string) => void;
  saveQuiz: (id: string, score: number, total: number) => void;
  reset: () => void;
};

const ProgressContext = createContext<Ctx | null>(null);

export function ProgressProvider({ children }: { children: ReactNode }) {
  const progress = useSyncExternalStore(subscribe, read);

  const markVisited = useCallback((moduleId: string, tab: string) => {
    update((p) =>
      p.visited[`${moduleId}:${tab}`]
        ? p
        : { ...p, visited: { ...p.visited, [`${moduleId}:${tab}`]: true } }
    );
  }, []);

  const saveQuiz = useCallback((id: string, score: number, total: number) => {
    update((p) => {
      const prev = p.quiz[id];
      const best = prev ? Math.max(prev.best, score) : score;
      return {
        ...p,
        quiz: { ...p.quiz, [id]: { best, total, attempts: (prev?.attempts ?? 0) + 1 } },
      };
    });
  }, []);

  const reset = useCallback(() => update(() => empty), []);

  const value = useMemo(
    () => ({ progress, markVisited, saveQuiz, reset }),
    [progress, markVisited, saveQuiz, reset]
  );
  return <ProgressContext.Provider value={value}>{children}</ProgressContext.Provider>;
}

export function useProgress() {
  const ctx = useContext(ProgressContext);
  if (!ctx) throw new Error("useProgress hors ProgressProvider");
  return ctx;
}
