import { store } from '../../legacy/core/store.js';
import { dayCourses } from '../../school/day.mjs';
import { subjectId, tahitiDate, validDate } from '../../pronote/model.mjs';
import { getDB, mutate, tablesState } from '../../arena/core/database/db';
import type { Attempt, Chapter, Concept, Flashcard, MasteryRecord, Mistake } from '../../arena/core/types';
import { ensureSessionGraph } from '../../sessions/connector';
import { recordAttempt } from '../../arena/core/services/attemptService';
import { reviewMistake } from '../../arena/core/services/mistakeService';
import { cardRetrievability } from '../../arena/core/srs/scheduler.mjs';
import { reviewCardFsrs } from '../../arena/core/services/srsService';
import { loadSession, sessionIndex } from '../../sessions/catalog';
import { dailyPlan, dateOffset, eligibleSessions, recommendedMinutes, type Priority, type SessionProgress } from './plan';

type DailyPreferences = { minutes?: number; subjects: string[]; rest?: string };
type DailyWorkspace = { version: 1; id: 'daily'; preferences: DailyPreferences; progress?: SessionProgress; history: SessionProgress[] };
const key = 'studentOS.tables.dailyLearning';

export function dailyState(): DailyWorkspace {
  const saved = store.get(key, [])?.[0] as DailyWorkspace | undefined;
  if (saved?.version === 1 && Array.isArray(saved.preferences?.subjects) && Array.isArray(saved.history)) return saved;
  return { version: 1, id: 'daily', preferences: { subjects: [] }, history: [] };
}

export async function saveDaily(change: (data: DailyWorkspace) => DailyWorkspace, workspace = store.state) {
  checkWorkspace(workspace);
  return mutate(() => {
    checkWorkspace(workspace);
    const next = change(dailyState());
    tablesState().dailyLearning = [next];
    return next;
  });
}

function checkWorkspace(workspace: typeof store.state) {
  if (store.state !== workspace) throw new Error('L’espace actif a changé.');
}

function rows<T>(table: string): T[] {
  return store.get('studentOS.tables.' + table, []);
}

export function overview(date: string, now: number) {
  const state = store.state;
  const events = (state.events ?? []).filter(event => !event.done && event.source !== 'demo' && validDate(event.date));
  const upcoming = events.filter(event => event.date >= date && event.date <= dateOffset(date, 7) &&
    ['devoir', 'controle'].includes(event.type)).sort((a, b) => a.date.localeCompare(b.date));
  const { courses, source } = dayCourses(state, date);
  const holiday = state.learnV1?.holiday === date || events.some(event => event.type === 'vacances' && event.date <= date &&
    (validDate(event.endDate) ? event.endDate : event.date) >= date);
  const personalMinutes = events.filter(event => event.date === date && ['perso', 'activite', 'sport', 'devoir'].includes(event.type))
    .reduce((total, event) => total + Math.max(0, Number(event.minutes ?? event.estimatedMinutes) || 0), 0);
  const eligibleCards = rows<Flashcard>('flashcards').filter(card => !card.suspended);
  const cards = eligibleCards.filter(card => card.due <= now).sort((a,b) => a.due - b.due);
  const recall = eligibleCards.flatMap(card => {
    const value = cardRetrievability(card, now);
    return value == null ? [] : [value];
  });
  const retention = recall.length ? Math.round(recall.reduce((sum, value) => sum + value, 0) * 100 / recall.length) : null;
  const verifiedErrors = rows<Mistake>('mistakes').filter(row => row.status === 'maitrise' &&
    row.reviews.some(review => review.id?.startsWith('daily:'))).length;
  const evaluated = rows<MasteryRecord>('mastery').filter(row => row.attempts > 0 && row.score != null);
  const mastery = evaluated.length ? Math.round(evaluated.reduce((sum, item) => sum + item.score!, 0) / evaluated.length) : null;
  const concepts = rows<Concept>('concepts');
  const weak = evaluated.filter(row => row.score! < 65).sort((a,b) => a.score! - b.score!);
  const { history, progress } = dailyState();
  const week = Array.from({ length:7 }, (_, index) => {
    const day = dateOffset(date, index - 6);
    const entries = history.filter(session => session.finishedAt && tahitiDate(new Date(session.finishedAt)) === day);
    if (progress?.plan.date === day && progress.responses.length) entries.push(progress);
    return { day, count: entries.reduce((sum, session) => sum + session.responses.length, 0),
      seconds: Math.round(entries.reduce((sum, session) => sum + session.responses.reduce((time, result) => time + result.elapsed, 0), 0) / 1000) };
  });
  return { upcoming, courses, source, holiday, cards, mastery, weak, evaluated, concepts, week, retention, verifiedErrors,
    recommendation: recommendedMinutes(courses.reduce((total, course) => total + course.endMinute - course.startMinute, 0), personalMinutes, holiday) };
}

export async function prepareDaily(date: string, now: number, minutes: number, selected: string[]) {
  const summary = overview(date, now);
  const priorities = new Map<string, Priority>();
  const priority = (key: string, weight: number, reason: string) => {
    if (key && weight > (priorities.get(key)?.weight ?? 0)) priorities.set(key, { weight, reason });
  };
  if (!summary.holiday) for (const course of summary.courses) {
    priority(subjectId(course.subject), 12, 'Cette matière figure à ton emploi du temps aujourd’hui.');
  }
  const chapters = new Map(rows<Chapter>('chapters').map(chapter => [chapter.id, chapter.name]));
  const attempts = rows<Attempt>('attempts');
  const recent = new Map<string, number>();
  const recentConcepts = new Map<string, string>();
  for (const attempt of attempts) {
    const id = attempt.exerciseId.split(':')[0];
    if (!id.startsWith('SX2-')) continue;
    if (attempt.at > (recent.get(id) ?? 0)) recent.set(id, attempt.at);
    if (attempt.conceptId) recentConcepts.set(attempt.conceptId, id);
  }
  for (const day of summary.upcoming) {
    const key = subjectId(day.subject);
    const weight = day.type === 'controle' ? 45 : 32;
    const label = (day.type === 'controle' ? 'Contrôle' : 'Devoir') + ' à venir · ' + day.title;
    priority(key, weight, label);
    const linked = sessionIndex.sessions.find(s => s.subject === key && (s.id === day.lessonId || s.chapter === chapters.get(day.lessonId)));
    if (linked) priority(linked.id, weight + 15, label);
  }
  const openMistakes = (await getDB().mistakes.toArray()).filter(mistake => mistake.conceptId &&
    mistake.status !== 'maitrise' && mistake.nextReviewAt <= now)
    .sort((a,b) => a.nextReviewAt - b.nextReviewAt);
  const repeat = new Map<string, Pick<Mistake, 'id' | 'exerciseId'>>();
  for (const mistake of openMistakes) {
    if (!repeat.has(mistake.conceptId!)) repeat.set(mistake.conceptId!, mistake);
    priority(mistake.exerciseId?.split(':')[0] ?? recentConcepts.get(mistake.conceptId!) ?? mistake.subjectId,
      82, 'Une erreur est arrivée à sa date de vérification.');
  }
  for (const mastery of summary.weak) {
    const reason = 'Tes dernières réponses indiquent une notion à consolider.';
    priority(recentConcepts.get(mastery.conceptId) ?? mastery.subjectId, 68, reason);
    const concept = summary.concepts.find(item => item.id === mastery.conceptId);
    for (const prereq of concept?.prerequisiteIds ?? []) {
      if (summary.evaluated.some(row => row.conceptId === prereq && row.score! >= 65)) continue;
      const module = summary.concepts.find(item => item.id === prereq)?.resources.find(resource => resource.refId?.startsWith('SX2-'));
      if (module) priority(module.refId, 70, 'Revoir un prérequis relié dans Brain à une notion fragile.');
    }
  }
  const bySubject = new Set<string>(summary.courses.map(course => subjectId(course.subject)));
  const studied = new Set([...bySubject, ...attempts.map(row => row.subjectId)]);
  for (const id of studied) if (id) priority(id, 4, 'Une matière de ton parcours.');
  const selection = eligibleSessions(sessionIndex.sessions, priorities, recent, selected, now, minutes);
  const results = await Promise.allSettled(selection.map(entry => loadSession(entry.id)));
  const sessions = results.flatMap(result => result.status === 'fulfilled' ? [result.value] : []);
  if (!sessions.length) {
    const fallback = sessionIndex.sessions.filter(entry => entry.order === 1 && (!selected.length || selected.includes(entry.subject))).slice(0, 3);
    const cached = await Promise.allSettled(fallback.filter(row => !selection.some(entry => entry.id === row.id)).map(entry => loadSession(entry.id)));
    sessions.push(...cached.flatMap(result => result.status === 'fulfilled' ? [result.value] : []));
  }
  const cards = summary.cards.filter(card => !selected.length || selected.includes(card.subjectId ?? ''));
  const previous = new Set(attempts.filter(row => row.at >= now - 7 * 86_400_000 && row.correct).map(row => row.exerciseId));
  const plan = dailyPlan({ date, minutes, sessions, cards, priorities, repeat, previous, weak: new Set(summary.weak.map(row => row.conceptId)) });
  return { plan, partial: sessions.length < selection.length };
}

/** A response is durable before other modules receive it. Stable IDs allow a retry. */
export async function publishEvidence(session: SessionProgress, response: SessionProgress['responses'][number], workspace = store.state) {
  checkWorkspace(workspace);
  const db = getDB();
  const activity = session.plan.activities.find(item => item.id === response.activityId);
  if (!activity) throw new Error('Activité introuvable.');
  const id = session.id + ':' + activity.id;
  if (activity.kind === 'carte') {
    if (!await db.flashcards.get(activity.card.id)) return;
    if (!response.rating) return;
    checkWorkspace(workspace);
    await reviewCardFsrs(activity.card.id, response.rating, { id: 'daily:' + id, source: 'daily', latencyMs: response.elapsed });
    return;
  }
  if (!await db.concepts.get(activity.conceptId)) {
    const source = await loadSession(activity.sessionId);
    checkWorkspace(workspace);
    await ensureSessionGraph(source);
  }
  checkWorkspace(workspace);
  const retryWithoutHelp = activity.mistakeId && !response.hints;
  await recordAttempt({
    id: 'daily:' + id, source:'sessions', sessionId: session.id, given:response.given,
    hintsUsed: response.hints, durationMs: response.elapsed, correctOverride: response.correct,
    skipMistake: !!retryWithoutHelp,
    exercise: { id: activity.id, conceptId: activity.conceptId, subjectId: activity.subject,
      chapterId: activity.chapterId, title: activity.title, prompt: activity.prompt,
      answer: activity.answer, solution: activity.correction, difficulty: activity.difficulty },
  });
  if (retryWithoutHelp) {
    checkWorkspace(workspace);
    await reviewMistake(activity.mistakeId!, response.correct ? 'reussi' : 'echoue', 'Exercice différent · Révisions du jour', 'daily:' + id);
  }
}
