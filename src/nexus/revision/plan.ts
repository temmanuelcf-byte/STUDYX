import type { Flashcard } from '../../arena/core/types';
import type { SessionIndexEntry, StudyxSession } from '../../sessions/types';

export type Priority = { weight: number; reason: string };
type BaseActivity = { id: string; subject: string; title: string; reason: string; seconds: number };
export type Question = BaseActivity & {
  kind: 'rappel' | 'exercice' | 'evaluation';
  sessionId: string;
  chapterId: string;
  conceptId: string;
  prompt: string;
  latex?: string;
  choices?: string[];
  answer: string;
  alternatives?: string[];
  correction: string[];
  hints: string[];
  difficulty: 1 | 2 | 3 | 4 | 5;
  mistakeId?: string;
};
export type CardActivity = BaseActivity & { kind: 'carte'; card: Flashcard };
export type LearningActivity = Question | CardActivity;
export type DailyPlan = { date: string; minutes: number; activities: LearningActivity[] };
export type Response = { activityId: string; given: string; correct: boolean; elapsed: number; hints: number; rating?: 1|2|3|4; linked: boolean };
export type SessionProgress = {
  id: string; plan: DailyPlan; status: 'active' | 'paused' | 'finished'; responses: Response[];
  index: number; finishedAt?: number; linked?: boolean;
};

const DAY = 86_400_000;
export const dateOffset = (date: string, offset: number) =>
  new Date(Date.parse(date + 'T12:00:00Z') + offset * DAY).toISOString().slice(0, 10);

export function recommendedMinutes(courseMinutes: number, personalMinutes: number, holiday: boolean) {
  if (holiday || courseMinutes + personalMinutes >= 360) return 15;
  return 30;
}

export function eligibleSessions(entries: SessionIndexEntry[], priorities: Map<string, Priority>,
  recent: Map<string, number>, subjects: string[], now: number, minutes: number) {
  const available = entries.filter(row => !subjects.length || subjects.includes(row.subject));
  const score = (row: SessionIndexEntry) => {
    const age = now - (recent.get(row.id) ?? 0);
    return (priorities.get(row.id)?.weight ?? priorities.get(row.subject)?.weight ?? 0)
      - (age < DAY ? 100 : age < DAY * 7 ? 35 : 0) + (row.status === 'validee' ? 3 : 0);
  };
  const ranked = available.sort((a, b) => score(b) - score(a) || a.order - b.order);
  const limit = Math.min(7, Math.ceil(minutes / 10) + 1);
  const selected: SessionIndexEntry[] = [];
  const seen = new Set<string>();
  for (const row of ranked) {
    if (selected.length >= limit) break;
    if (seen.has(row.subject) && !priorities.has(row.id)) continue;
    selected.push(row);
    seen.add(row.subject);
  }
  for (const row of ranked) {
    if (selected.length >= limit) break;
    if (!selected.includes(row)) selected.push(row);
  }
  return selected;
}

export function dailyPlan(input: {
  date: string; minutes: number; sessions: StudyxSession[]; cards: Flashcard[];
  priorities: Map<string, Priority>; weak: Set<string>; repeat: Map<string, { id: string; exerciseId: string | null }>;
  previous: Set<string>;
}): DailyPlan {
  const { date, minutes, sessions, cards, priorities, weak, repeat, previous } = input;
  function questions(session: StudyxSession) {
    const base = { sessionId: session.id, chapterId: session.chapter.id, subject: session.subject.id,
      reason: (priorities.get(session.id) ?? priorities.get(session.subject.id))?.reason ?? 'Réviser un chapitre de seconde.' };
    const quiz = session.quiz.map((item, index): Question => ({
      ...base, id: session.id + ':' + item.id, kind: index === 0 ? 'rappel' : 'evaluation',
      conceptId: item.conceptId, prompt: item.prompt, latex: item.latex, title: session.chapter.title,
      choices: item.choices, answer: item.choices[item.answerIndex], correction: [item.correction],
      hints: [], seconds: 75, difficulty: 1,
    }));
    const exercises = session.exercises.filter(item => item.kind !== 'redaction').map((item): Question => {
      const id = session.id + ':' + item.id;
      const mistake = repeat.get(item.conceptId);
      return {
        ...base, id, kind: 'exercice', conceptId: item.conceptId, prompt: item.prompt, latex: item.latex,
        title: item.title, choices: item.choices, answer: item.answer, alternatives: item.alternatives,
        correction: [item.correction.summary, ...item.correction.steps, ...(item.correction.pitfall ? [item.correction.pitfall] : [])],
        hints: item.hints.map(hint => hint.text), seconds: Math.max(75, item.timeSec + 40), difficulty: item.difficulty,
        mistakeId: mistake && mistake.exerciseId !== id ? mistake.id : undefined,
        reason: mistake ? 'Une erreur est à vérifier sur cette notion.' : weak.has(item.conceptId) ? 'Tes dernières réponses indiquent une notion à consolider.' : base.reason,
      };
    });
    const rank = (q: Question) =>
      (q.mistakeId ? -12 : weak.has(q.conceptId) ? -6 : 0) + (previous.has(q.id) ? 20 : 0) + q.difficulty;
    return { quiz, exercises: exercises.sort((a, b) => rank(a) - rank(b)) };
  }

  const pools = sessions.map(questions);
  const activities: LearningActivity[] = [];
  let remaining = minutes * 60 - 60;
  function add(activity: LearningActivity | undefined) {
    if (!activity || activity.seconds > remaining || activities.some(row => row.id === activity.id)) return;
    activities.push(activity);
    remaining -= activity.seconds;
  }
  add(pools[0]?.quiz[0]);
  const cardsBudget = Math.max(1, Math.floor(minutes / 4));
  for (const card of cards.filter(card => !card.suspended).slice(0, cardsBudget)) {
    add({ card, kind: 'carte', id: 'card:' + card.id, title: 'Carte à revoir', subject: card.subjectId ?? '',
      reason: 'Son échéance de répétition espacée est arrivée.', seconds: 45 });
  }
  const mini = pools.slice(0, Math.min(4, Math.ceil(minutes / 15))).flatMap(pool => {
    const candidates = pool.quiz.slice(1);
    return [candidates.find(item => !previous.has(item.id)) ?? candidates[0]].filter(Boolean);
  });
  const assessmentSeconds = mini.reduce((sum, item) => sum + item.seconds, 0);
  remaining -= assessmentSeconds;
  const depth = Math.max(0, ...pools.map(pool => pool.exercises.length));
  for (let index = 0; index < depth; index++) {
    for (const pool of pools) add(pool.exercises[index]);
  }
  remaining += assessmentSeconds;
  mini.forEach(add);
  return { date, minutes, activities };
}

export function adaptRemaining(plan: DailyPlan, index: number, answers: Response[]) {
  const activity = plan.activities[index];
  if (!activity || activity.kind !== 'exercice') return plan;
  const result = answers.at(-1);
  if (!result || result.activityId !== activity.id) return plan;
  const target = Math.max(1, Math.min(5, activity.difficulty + (result.correct && !result.hints ? 1 : -1)));
  const items = [...plan.activities];
  const next = index + 1;
  if (items[next]?.kind !== 'exercice') return plan;
  const alternative = items.findIndex((item, i) => i > next && item.kind === 'exercice' &&
    item.subject === activity.subject && item.difficulty === target);
  if (alternative < 0 || (items[next].subject !== activity.subject && result.correct)) return plan;
  [items[next], items[alternative]] = [items[alternative], items[next]];
  return { ...plan, activities: items };
}
