/**
 * Bus d'événements typé — seul point de couplage entre modules.
 * Aucun module n'importe les services d'un autre module : il émet et écoute.
 */
import type { ID } from '../types';

export interface StudyxEventMap {
  'attempt:recorded': {
    exerciseId: ID;
    conceptId: ID | null;
    subjectId: ID | null;
    correct: boolean;
    givenAnswer: string;
    expectedAnswer: string;
    exerciseTitle: string;
    prompt: string;
    solution: string[];
    hintsUsed: number;
    durationMs: number;
    difficulty: number;
    source: 'math' | 'languages' | 'code' | 'brain' | 'mistakes' | 'atlas' | 'sessions';
    chapterId?: ID | null;
  };
  'mistake:created': { mistakeId: ID; conceptId: ID | null; subjectId: ID };
  'mistake:resolved': { mistakeId: ID };
  'mistake:classified': { mistakeId?: ID };
  'mastery:updated': { conceptId: ID; score: number | null };
  'concept:created': { conceptId: ID; subjectId: ID };
  'concept:updated': { conceptId: ID };
  'project:created': { projectId: ID; title: string };
  'project:updated': { projectId: ID };
  'homework:created': { homeworkId: ID; title: string; subjectId: ID };
  'homework:completed': { homeworkId: ID; title: string; subjectId: ID };
  'assessment:created': { assessmentId: ID; title: string; subjectId: ID };
  'flashcard:reviewed': { cardId: ID; grade: 1 | 2 | 3 | 4; deckId: ID; lang?: string; intervalDays?: number; state?: string };
  'flashcard:created': { cardId: ID; front: string };
  'oral:session-saved': { sessionId: ID; title: string; mode: string };
  'code:exercise-completed': {
    exerciseId: ID;
    title: string;
    passed: boolean;
    subjectId: ID | null;
  };
  'math:exercise-completed': { conceptId: ID; correct: boolean; subjectId: ID; title: string };
  'languages:session-completed': { lang: string; skill: string; items: number; correct: number };
  'atlas:quiz-completed': { quizId: string; items: number; correct: number; label: string };
  'review:session-completed': { sessionId: ID; kind: string; items: number; correct: number };
  'data:imported': { counts: Record<string, number> };
  'data:reset': Record<string, never>;
  'timeline:event-added': { eventId: ID; title: string; module: string };
}

export type EventName = keyof StudyxEventMap;

type Handler<K extends EventName> = (payload: StudyxEventMap[K]) => void | Promise<void>;

interface HandlerEntry {
  handler: Handler<EventName>;
  once: boolean;
}

class EventBus {
  private handlers = new Map<EventName, Set<HandlerEntry>>();

  on<K extends EventName>(event: K, handler: Handler<K>): () => void {
    const set = this.handlers.get(event) ?? new Set();
    const entry: HandlerEntry = { handler: handler as Handler<EventName>, once: false };
    set.add(entry);
    this.handlers.set(event, set);
    return () => {
      set.delete(entry);
    };
  }

  once<K extends EventName>(event: K, handler: Handler<K>): () => void {
    const set = this.handlers.get(event) ?? new Set();
    const entry: HandlerEntry = { handler: handler as Handler<EventName>, once: true };
    set.add(entry);
    this.handlers.set(event, set);
    return () => {
      set.delete(entry);
    };
  }

  emit<K extends EventName>(event: K, payload: StudyxEventMap[K]): void {
    const set = this.handlers.get(event);
    if (!set) return;
    for (const entry of Array.from(set)) {
      try {
        const result = entry.handler(payload);
        if (result instanceof Promise) {
          result.catch((err) => console.error(`[events] handler async ${event}`, err));
        }
      } catch (err) {
        console.error(`[events] handler ${event}`, err);
      }
      if (entry.once) set.delete(entry);
    }
  }

  /** Utile pour les tests : nombre d'abonnés enregistrés sur un événement. */
  listenerCount(event: EventName): number {
    return this.handlers.get(event)?.size ?? 0;
  }

  clear(): void {
    this.handlers.clear();
  }
}

export const bus = new EventBus();
export const on = bus.on.bind(bus);
export const once = bus.once.bind(bus);
export const emit = bus.emit.bind(bus);
