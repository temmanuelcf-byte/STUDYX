/** Types partagés du domaine STUDYX. Tous les modules s'appuient sur ce contrat. */
import type { SrsMemoryRecord, StudyCardType } from './srs/types';

export type ID = string;

/* ------------------------------- Référentiel ------------------------------ */

export interface Subject {
  id: ID;
  name: string;
  short: string;
  /** Clé d'icône Lucide (résolue dans l'UI, jamais un emoji). */
  icon: string;
  color: string; // token sémantique : primary | ok | warn | danger | violet
  order: number;
}

export interface Chapter {
  id: ID;
  subjectId: ID;
  name: string;
  description?: string;
  order: number;
}

export type ConceptMasteryLevel = 'non-evalue' | 'fragile' | 'en-cours' | 'solide' | 'maitrise';

export interface ConceptResource {
  type: 'exercise' | 'flashcard' | 'document' | 'project' | 'ce';
  label: string;
  refId?: ID;
  page?: number;
}

export interface Concept {
  id: ID;
  subjectId: ID;
  chapterId: ID;
  title: string;
  description: string;
  /** Prérequis explicites (ids de notions). */
  prerequisiteIds: ID[];
  resources: ConceptResource[];
  /** Position mémorisée dans la carte Brain. */
  position?: { x: number; y: number };
  createdAt: number;
  updatedAt: number;
}

export type ConceptLinkKind = 'prerequis' | 'lie' | 'auto';

export interface ConceptLink {
  id: ID;
  sourceId: ID;
  targetId: ID;
  kind: ConceptLinkKind;
  reason?: string;
  /** Une relation générée automatiquement doit être vérifiée par l'élève. */
  verified: boolean;
  createdAt: number;
}

/* -------------------------------- Exercices ------------------------------- */

export type ExerciseKind = 'qcm' | 'saisie' | 'vrai-faux' | 'calcul';

export interface ExerciseHint {
  text: string;
}

export interface Exercise {
  id: ID;
  subjectId: ID;
  chapterId: ID;
  conceptId: ID;
  title: string;
  prompt: string;
  /** Expression LaTeX facultative pour KaTeX. */
  latex?: string;
  kind: ExerciseKind;
  choices?: string[];
  /** Réponse canonique (comparée via une normalisation déterministe). */
  answer: string;
  /** Réponses alternatives acceptées. */
  alternatives?: string[];
  solution: string[];
  hints: ExerciseHint[];
  difficulty: 1 | 2 | 3 | 4 | 5;
  /** Identifiant de modèle générateur (voir intelligence/exerciseGenerators). */
  generator?: string;
  tags?: string[];
}

export type AttemptSource = 'math' | 'languages' | 'code' | 'brain' | 'mistakes' | 'atlas' | 'sessions';

export interface Attempt {
  id: ID;
  exerciseId: ID;
  conceptId: ID | null;
  subjectId: ID | null;
  at: number;
  correct: boolean;
  givenAnswer: string;
  hintsUsed: number;
  durationMs: number;
  difficulty: number;
  source: AttemptSource;
  sessionId?: ID;
}

/* --------------------------------- Erreurs -------------------------------- */

export type MistakeCategory =
  | 'calcul'
  | 'comprehension'
  | 'methode'
  | 'memorisation'
  | 'inattention';

export type MistakeStatus = 'a-revoir' | 'en-progression' | 'maitrise';

export interface MistakeReview {
  id?: ID;
  at: number;
  outcome: 'reussi' | 'echoue';
  note?: string;
}

export interface Mistake {
  id: ID;
  subjectId: ID;
  chapterId: ID | null;
  conceptId: ID | null;
  exerciseId: ID | null;
  title: string;
  prompt: string;
  givenAnswer: string;
  correctAnswer: string;
  explanation: string;
  method: string;
  category: MistakeCategory;
  createdAt: number;
  updatedAt: number;
  status: MistakeStatus;
  reviews: MistakeReview[];
  nextReviewAt: number;
  /** Succès consécutifs requis pour considérer l'erreur maîtrisée. */
  consecutiveSuccess: number;
  origin: 'auto' | 'manuel';
}

/* -------------------------------- Maîtrise -------------------------------- */

export interface MasterySnapshot {
  at: number;
  score: number;
}

export interface MasteryRecord {
  /** Clé primaire = conceptId (une seule ligne par notion). */
  conceptId: ID;
  subjectId: ID;
  chapterId: ID;
  /** null = notion non évaluée (jamais confondue avec 0). */
  score: number | null;
  attempts: number;
  correct: number;
  hintsUsed: number;
  weightedAccuracy: number;
  lastPracticedAt: number | null;
  nextReviewAt: number | null;
  intervalDays: number;
  ease: number;
  history: MasterySnapshot[];
  /** Objectif optionnel de progression (0–100). */
  targetScore?: number;
  updatedAt: number;
}

export interface ReviewSession {
  id: ID;
  at: number;
  kind: 'exercices' | 'flashcards' | 'erreurs';
  subjectId: ID | null;
  conceptIds: ID[];
  items: number;
  correct: number;
  durationMs: number;
}

/* -------------------------------- Flashcards ------------------------------ */

export interface Flashcard {
  id: ID;
  deckId: ID;
  front: string;
  back: string;
  /** Détails complémentaires (pinyin, exemple, note…). */
  extra?: string;
  tags: string[];
  subjectId?: ID;
  conceptId?: ID;
  mistakeId?: ID;
  createdAt: number;
  due: number;
  /** Intervalle planifié en jours (0 pendant une étape d’apprentissage). */
  intervalDays: number;
  ease: number;
  reps: number;
  lapses: number;
  suspended?: boolean;
  /** État FSRS (absent = carte SM-2 : migrée à la première revue FSRS). */
  srs?: SrsMemoryRecord;
  /** Type de contenu du format v1 (text, cloze, math, visual, vocab, hanzi). */
  cardType?: StudyCardType;
  /** Empreinte de déduplication du format v1 (voir srs/format.mjs). */
  fingerprint?: string;
  /** Paquet d’origine (pack de contenu STUDYX). */
  packId?: string;
  /** Provenance de la carte. */
  origin?: 'pack' | 'utilisateur' | 'erreur' | 'note';
}

export interface Deck {
  id: ID;
  name: string;
  lang?: LangCode;
  subjectId?: ID;
  description?: string;
  createdAt: number;
}

export type LangCode = 'fr' | 'en' | 'zh' | 'es';

/* --------------------------------- Projets -------------------------------- */

export type ProjectTemplateId =
  | 'expose-oral'
  | 'dissertation'
  | 'commentaire-texte'
  | 'presentation'
  | 'projet-scientifique'
  | 'travail-groupe'
  | 'carnet-lecture'
  | 'libre';

export type Priority = 'basse' | 'normale' | 'haute';

export interface ProjectTask {
  id: ID;
  title: string;
  done: boolean;
  due: number | null;
  priority: Priority;
  assignee?: string | null;
  notes?: string;
  order: number;
}

export interface ProjectDoc {
  id: ID;
  name: string;
  kind: 'lien' | 'note' | 'fichier';
  ref?: string;
}

export interface Project {
  id: ID;
  title: string;
  template: ProjectTemplateId;
  description: string;
  subjectId: ID | null;
  conceptIds: ID[];
  tasks: ProjectTask[];
  notes: string;
  documents: ProjectDoc[];
  participants: string[];
  startAt: number;
  dueAt: number | null;
  priority: Priority;
  archived: boolean;
  createdAt: number;
  updatedAt: number;
}

/* -------------------------------- Chronologie ----------------------------- */

export type TimelineModule =
  | 'brain'
  | 'mastery'
  | 'mistakes'
  | 'oral'
  | 'briefing'
  | 'projects'
  | 'command'
  | 'timeline'
  | 'math'
  | 'languages'
  | 'atlas'
  | 'code'
  | 'sessions'
  | 'system';

export interface TimelineEvent {
  id: ID;
  at: number;
  module: TimelineModule;
  kind: string;
  title: string;
  detail?: string;
  subjectId?: ID | null;
  conceptIds?: ID[];
  durationMs?: number;
  /** Données additionnelles validées à l'import. */
  payload?: Record<string, unknown>;
  /** Suppression logique pour les événements personnels. */
  deleted?: boolean;
}

/* ----------------------------------- Oral --------------------------------- */

export type OralMode = 'francais' | 'expose' | 'anglais' | 'chinois' | 'libre';

export interface OralPlanSection {
  id: ID;
  title: string;
  content: string;
  durationSec: number;
}

export interface OralRecording {
  id: ID;
  createdAt: number;
  durationMs: number;
  mimeType: string;
  sizeBytes: number;
  /** Blob audio conservé en IndexedDB, supprimable définitivement. */
  blob: Blob;
  transcript?: string;
  wordsPerMinute?: number;
  wordCount?: number;
  repetitions?: number;
  hesitations?: number;
}

export interface OralSession {
  id: ID;
  title: string;
  mode: OralMode;
  subjectId: ID | null;
  plan: OralPlanSection[];
  targetSec: number;
  juryQuestions: string[];
  recordings: OralRecording[];
  createdAt: number;
  updatedAt: number;
}

/* --------------------------------- Langues -------------------------------- */

export interface VocabItem {
  id: ID;
  term: string;
  translation: string;
  pinyin?: string;
  example?: string;
  level?: string;
  tags?: string[];
}

export interface VocabularyList {
  id: ID;
  name: string;
  lang: LangCode;
  items: VocabItem[];
  createdAt: number;
  updatedAt: number;
}

export interface LangProgress {
  id: ID; // `${lang}:${skill}`
  lang: LangCode;
  skill: 'vocabulaire' | 'traduction' | 'dictee' | 'conjugaison' | 'prononciation' | 'hanzi';
  attempted: number;
  correct: number;
  updatedAt: number;
}

/* ---------------------------------- Atlas --------------------------------- */

export interface MapMarker {
  id: ID;
  name: string;
  lat: number;
  lng: number;
  note?: string;
  kind: 'personnel' | 'quiz';
}

export interface AnnotatedMap {
  id: ID;
  name: string;
  description: string;
  markers: MapMarker[];
  baseLayer: 'vectoriel' | 'relief' | 'vierge';
  createdAt: number;
  updatedAt: number;
}

export interface HistoryEvent {
  id: ID;
  year: number; // négatif = avant J.-C.
  title: string;
  description: string;
  periodId: ID;
  regions: string[];
  people?: string[];
  tags?: string[];
}

export interface HistoryPeriod {
  id: ID;
  name: string;
  startYear: number;
  endYear: number;
  color: string;
}

export interface CustomTimeline {
  id: ID;
  title: string;
  eventIds: ID[];
  createdAt: number;
}

/* ---------------------------------- Code ---------------------------------- */

export type CodeLang = 'python' | 'html' | 'javascript' | 'css';

export interface CodeFile {
  id: ID;
  name: string;
  lang: CodeLang;
  content: string;
}

export interface CodeProject {
  id: ID;
  name: string;
  files: CodeFile[];
  activeFileId: ID | null;
  createdAt: number;
  updatedAt: number;
}

export interface CodeExerciseResult {
  exerciseId: ID;
  passed: boolean;
  at: number;
  output: string;
}

/* ------------------------------ Organisation ------------------------------ */

export interface TimetableSlot {
  id: ID;
  date?:string;
  /** Alternance définie par l’établissement et choisie dans les réglages ; 'ALL' = toutes. */
  week: 'Q1' | 'Q2' | 'ALL';
  day: 1 | 2 | 3 | 4 | 5 | 6; // lundi → samedi
  start: string; // 'HH:MM'
  end: string;
  subjectId: ID;
  room?: string;
  teacher?: string;
}

export interface Homework {
  id: ID;
  subjectId: ID;
  chapterId?: ID | null;
  title: string;
  details?: string;
  dueAt: number;
  done: boolean;
  doneAt?: number | null;
  estimatedMinutes: number;
  priority: Priority;
  createdAt: number;
}

export interface Assessment {
  id: ID;
  subjectId: ID;
  chapterIds: ID[];
  title: string;
  kind: 'controle' | 'ds' | 'oral' | 'projet';
  at: number;
  coefficient?: number;
  prepared: boolean;
  createdAt: number;
}

export interface DailyGoal {
  id: ID;
  day: string; // 'YYYY-MM-DD'
  text: string;
  done: boolean;
  createdAt: number;
}

/* ------------------------------- Préférences ------------------------------ */

export interface Preferences {
  id: string; // toujours 'app'
  theme: 'light' | 'dark' | 'system';
  reduceMotion: boolean;
  sidebarCollapsed: boolean;
  profileName: string;
  academicYear: string;
  enabledModules: Record<string, boolean>;
  briefing: {
    showTimetable: boolean;
    showHomework: boolean;
    showAssessments: boolean;
    showRevisions: boolean;
    showProjects: boolean;
    showGoals: boolean;
    showDocuments: boolean;
  };
  commandHistory: string[];
  commandFavorites: string[];
  lastBackupAt: number | null;
  aiConsent: boolean;
  installedAt: number;
}

/* --------------------------------- Divers --------------------------------- */

export interface SearchDoc {
  id: ID;
  module: TimelineModule;
  type: string;
  title: string;
  subtitle?: string;
  body?: string;
  route: string;
  subjectId?: ID | null;
  updatedAt: number;
}

export interface ExportBundle {
  format: 'studyx-extension';
  version: number;
  exportedAt: number;
  data: Record<string, unknown[]>;
}
