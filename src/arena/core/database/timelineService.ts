/** Écriture des événements de chronologie — service partagé, sans logique métier. */
import { uid } from '../ids';
import type { TimelineEvent, TimelineModule } from '../types';
import { getDB } from './db';
import { emit } from '../events/bus';

export interface TimelineInput {
  id?: string;
  module: TimelineModule;
  kind: string;
  title: string;
  detail?: string;
  subjectId?: string | null;
  conceptIds?: string[];
  durationMs?: number;
  at?: number;
  payload?: Record<string, unknown>;
}

export async function addTimelineEvent(input: TimelineInput): Promise<TimelineEvent> {
  const db = getDB();
  const existing = input.id ? await db.timeline.get(input.id) : undefined;
  if (existing) return existing;
  const event: TimelineEvent = {
    id: input.id ?? uid('tl'),
    at: input.at ?? Date.now(),
    module: input.module,
    kind: input.kind,
    title: input.title,
    detail: input.detail,
    subjectId: input.subjectId ?? null,
    conceptIds: input.conceptIds ?? [],
    durationMs: input.durationMs,
    payload: input.payload,
  };
  await db.timeline.put(event);
  emit('timeline:event-added', { eventId: event.id, title: event.title, module: event.module });
  return event;
}

export async function softDeleteEvent(id: string): Promise<void> {
  const db = getDB();
  const event = await db.timeline.get(id);
  if (!event) return;
  await db.timeline.put({ ...event, deleted: true });
}

export async function hardDeleteEvent(id: string): Promise<void> {
  await getDB().timeline.delete(id);
}
