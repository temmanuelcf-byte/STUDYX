import type { ComponentType } from 'react';
import type { Exercise } from '../arena/core/types';

export const ARENA_FORMAT = 1;
export const CONTRIBUTIONS = ['lab', 'mind-map', 'exercise', 'notes', 'math', 'session'] as const;
export type Contribution = typeof CONTRIBUTIONS[number];

export interface CurriculumRef {
  subjectId: string;
  lessonId: string;
  /** Identifiants existants du graphe Arena, après rapprochement avec le cours. */
  conceptIds?: string[];
}

interface Entry {
  id: string;
  title: string;
}

export interface LabEntry extends Entry, CurriculumRef {
  kind: 'lab';
  componentId: string;
  objectives: string[];
  assumptions: string[];
  sources: string[];
}

export interface MindMapEntry extends Entry, CurriculumRef {
  kind: 'mind-map';
  center: string;
  branches: { id: string; label: string; definition: string; children?: { id: string; label: string; definition: string }[] }[];
}

export interface ExerciseEntry extends Entry, CurriculumRef, Pick<Exercise, 'prompt' | 'latex' | 'choices' | 'answer' | 'alternatives' | 'solution' | 'hints' | 'difficulty'> {
  kind: 'exercise';
  format: Exercise['kind'];
}

export type SessionStep =
  | { id: string; kind: 'lesson'; title: string; text: string; latex?: string }
  | { id: string; kind: 'exercise'; exerciseId: string }
  | { id: string; kind: 'lab'; labId: string };

export interface SessionEntry extends Entry, CurriculumRef {
  kind: 'session';
  minutes: number;
  mode: 'express' | 'standard' | 'approfondi' | 'adaptatif';
  objectives: string[];
  steps: SessionStep[];
}

export interface NotesEntry extends Entry {
  kind: 'notes';
  componentId: string;
  storageVersion: number;
  input: readonly ('pencil' | 'touch' | 'mouse' | 'keyboard')[];
}

export interface MathEntry extends Entry {
  kind: 'math';
  componentId: string;
  tools: readonly ('calculator' | 'graph' | 'geometry' | 'vectors' | 'statistics')[];
}

export interface EntryByKind {
  lab: LabEntry;
  'mind-map': MindMapEntry;
  exercise: ExerciseEntry;
  notes: NotesEntry;
  math: MathEntry;
  session: SessionEntry;
}

export type ArenaEntry = EntryByKind[Contribution];
export type ArenaManifest = {
  [K in Contribution]: {
    formatVersion: typeof ARENA_FORMAT;
    lotId: string;
    contribution: K;
    dependencies: { name: string; version: string; license: string; reason: string }[];
    /** Chemins relatifs au dossier du lot. Aucune entrée n’est chargée automatiquement. */
    components: { id: string; file: string }[];
    entries: EntryByKind[K][];
  }
}[Contribution];

/** Adaptateur React approuvé par le projet hôte. Le manifeste ne charge jamais ces composants. */
export type ArenaComponentRegistry = Readonly<Record<string, ComponentType<{ resourceId: string }>>>;

/** Point normalisé d’un tracé. Coordonnées dans le repère du document, pression entre 0 et 1. */
export interface InkPoint {
  x: number;
  y: number;
  pressure: number;
  elapsedMs: number;
}
export interface InkStroke {
  id: string;
  input: 'pen' | 'touch' | 'mouse';
  points: InkPoint[];
}
export interface InkPage {
  version: 1;
  id: string;
  width: number;
  height: number;
  strokes: InkStroke[];
}
export interface NotesStorage {
  read(noteId: string): Promise<InkPage | null>;
  write(page: InkPage): Promise<void>;
}
export interface SessionCheckpoint {
  version: 1;
  sessionId: string;
  stepId: string;
  /** Références aux tentatives de STUDYX. Les réponses et preuves restent dans le service existant. */
  attemptIds: string[];
  updatedAt: number;
}
