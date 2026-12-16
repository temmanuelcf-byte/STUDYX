/**
 * Contrat de données STUDYX Sessions (niveau seconde générale).
 *
 * Une séance est un document JSON 100 % déclaratif : le moteur React
 * (`SessionRunner`) n'a aucune connaissance d'un chapitre particulier. Il lit
 * les blocs, les exercices et les schémas décrits ici et les affiche.
 *
 * Les identifiants de notions (`conceptId`) sont ceux utilisés par STUDYX
 * Brain / Mastery / Mistakes. Le connecteur `connector.ts` crée les notions
 * manquantes dans le graphe avant d'enregistrer les preuves d'apprentissage.
 */

export const SESSION_SCHEMA_VERSION = '1.0.0';
export const SESSION_LEVEL = 'seconde-generale';

export type SessionSubjectId =
  | 'math'
  | 'fr'
  | 'pc'
  | 'svt'
  | 'hg'
  | 'emc'
  | 'en'
  | 'zh'
  | 'snt'
  | 'ses';

export type SessionMode = 'express' | 'standard' | 'approfondi' | 'adaptatif';
export type SessionStatus = 'validee' | 'complete';
export type ObjectiveLevel =
  | 'decouvrir'
  | 'comprendre'
  | 'appliquer'
  | 'analyser'
  | 'maitriser';
export type ExerciseKind = 'qcm' | 'saisie' | 'vrai-faux' | 'calcul' | 'redaction';
export type DiagramKind =
  | 'concept-map'
  | 'timeline'
  | 'cycle'
  | 'layers'
  | 'axes'
  | 'vector-plane'
  | 'table';

export interface SessionSubject {
  id: SessionSubjectId;
  label: string;
  short: string;
  /** Couleur de la discipline, lisible sur fond clair et sombre. */
  color: string;
}

export interface SessionChapter {
  id: string;
  title: string;
  domain?: string;
  order: number;
}

export interface LearningObjective {
  id: string;
  text: string;
  level: ObjectiveLevel;
}

export interface Prerequisite {
  id: string;
  label: string;
  conceptId: string;
  refresher: string;
}

export interface Competency {
  id: string;
  label: string;
  short: string;
  domain: string;
}

export interface CourseBlock {
  id: string;
  kind: 'paragraph' | 'bullets' | 'callout' | 'steps';
  title: string;
  text?: string;
  items?: string[];
  tone?: 'info' | 'success' | 'warning';
}

export interface SessionDefinition {
  id: string;
  term: string;
  text: string;
  latex?: string;
}

export interface SessionFormula {
  id: string;
  label: string;
  /** Expression lisible sans LaTeX (tous les champs sont affichables). */
  expression: string;
  latex?: string;
  conditions?: string;
}

export interface WorkedExample {
  id: string;
  title: string;
  statement: string;
  steps: Array<{ text: string; latex?: string }>;
  answer: string;
  pitfall?: string;
}

export interface DiagramNode {
  id: string;
  label: string;
  detail?: string;
}

export interface DiagramEdge {
  from: string;
  to: string;
  label?: string;
}

export interface ConceptMapDiagram {
  id: string;
  kind: 'concept-map';
  title: string;
  caption: string;
  alt: string;
  nodes: DiagramNode[];
  edges: DiagramEdge[];
}

export interface TimelineDiagram {
  id: string;
  kind: 'timeline';
  title: string;
  caption: string;
  alt: string;
  events: Array<{ id: string; label: string; detail?: string; date?: string }>;
}

export interface CycleDiagram {
  id: string;
  kind: 'cycle';
  title: string;
  caption: string;
  alt: string;
  steps: Array<{ id: string; label: string; detail?: string }>;
}

export interface LayersDiagram {
  id: string;
  kind: 'layers';
  title: string;
  caption: string;
  alt: string;
  layers: Array<{ id: string; label: string; detail?: string }>;
}

export interface AxesDiagram {
  id: string;
  kind: 'axes';
  title: string;
  caption: string;
  alt: string;
  xLabel: string;
  yLabel: string;
  xRange: [number, number];
  yRange: [number, number];
  points: Array<{ id: string; x: number; y: number; label: string }>;
  segments: Array<{ id: string; from: string; to: string; label?: string; dashed?: boolean }>;
}

export interface VectorPlaneDiagram {
  id: string;
  kind: 'vector-plane';
  title: string;
  caption: string;
  alt: string;
  points: Array<{ id: string; x: number; y: number; label: string }>;
  vectors: Array<{
    id: string;
    from: string;
    to: string;
    label: string;
    color?: 'violet' | 'cyan' | 'beige' | 'dark';
  }>;
  parallelogram?: { points: string[]; label: string };
}

export interface TableDiagram {
  id: string;
  kind: 'table';
  title: string;
  caption: string;
  alt: string;
  headers: string[];
  rows: string[][];
  highlightColumn?: number;
}

export type SessionDiagram =
  | ConceptMapDiagram
  | TimelineDiagram
  | CycleDiagram
  | LayersDiagram
  | AxesDiagram
  | VectorPlaneDiagram
  | TableDiagram;

export type LabTaskCheck =
  | 'ab-equals'
  | 'norm-equals'
  | 'collinear'
  | 'perpendicular'
  | 'area-equals';

export interface LabTask {
  id: string;
  label: string;
  check: LabTaskCheck;
  /** Coordonnées cibles, longueur, aire, ou tolérance selon le contrôle. */
  value?: [number, number] | number;
  tolerance?: number;
}

export interface VectorsLab {
  id: string;
  kind: 'vectors-two-points';
  title: string;
  instructions: string;
  initial: { A: [number, number]; B: [number, number] };
  bounds: { min: number; max: number };
  tasks: LabTask[];
  observations: string[];
}

export interface MethodOrderLab {
  id: string;
  kind: 'method-order';
  title: string;
  instructions: string;
  /** Étapes dans l’ordre correct ; l’interface les mélange de façon déterministe. */
  steps: Array<{ id: string; label: string }>;
  solution: string[];
  observations: string[];
}

export type SessionLab = VectorsLab | MethodOrderLab;

export interface ExerciseHint {
  id: string;
  text: string;
  /** Coût pédagogique de l'indice (0 = rappel, 1 = aide, 2 = guidage fort). */
  cost: 0 | 1 | 2;
}

export interface ExerciseCorrection {
  summary: string;
  steps: string[];
  pitfall?: string;
}

export interface SessionExercise {
  id: string;
  title: string;
  prompt: string;
  latex?: string;
  kind: ExerciseKind;
  choices?: string[];
  answer: string;
  alternatives: string[];
  hints: ExerciseHint[];
  correction: ExerciseCorrection;
  difficulty: 1 | 2 | 3 | 4 | 5;
  /** Niveau de la progression : 1 découverte → 4 transfert. */
  progression: 1 | 2 | 3 | 4;
  competencyId: string;
  conceptId: string;
  timeSec: number;
}

export interface QuizQuestion {
  id: string;
  prompt: string;
  latex?: string;
  choices: string[];
  answerIndex: number;
  correction: string;
  competencyId: string;
  conceptId: string;
}

export interface AssessmentScaleStep {
  min: number;
  max: number;
  label: string;
  advice: string;
  tone: 'danger' | 'warning' | 'info' | 'success';
}

export interface CompetencyReportTemplate {
  scale: AssessmentScaleStep[];
  byCompetency: Array<{
    competencyId: string;
    label: string;
    successCriteria: string[];
    ifFragile: string;
  }>;
}

export interface RevisionRecommendation {
  id: string;
  when: 'score-below-50' | 'score-50-79' | 'score-80-plus' | 'always';
  title: string;
  minutes: number;
  actions: string[];
}

export interface RevisionPlan {
  recommendations: RevisionRecommendation[];
  nextSessionIds: string[];
}

export interface SessionModes {
  express: {
    minutes: number;
    exercises: number;
    quiz: number;
    sections: SessionSection[];
    hints: 'always' | 'on-request' | 'none';
    corrections: 'immediate';
  };
  standard: {
    minutes: number;
    exercises: number;
    quiz: number;
    sections: SessionSection[];
    hints: 'always' | 'on-request' | 'none';
    corrections: 'immediate';
  };
  approfondi: {
    minutes: number;
    exercises: 'all';
    quiz: 'all';
    sections: SessionSection[];
    hints: 'always' | 'on-request' | 'none';
    corrections: 'immediate';
  };
  adaptatif: {
    minutes: { min: number; max: number };
    exercises: 'adaptive';
    quiz: 'adaptive';
    sections: SessionSection[];
    hints: 'always' | 'on-request' | 'none';
    corrections: 'immediate';
  };
}

export type SessionSection =
  | 'objectifs'
  | 'prerequis'
  | 'cours'
  | 'definitions'
  | 'formules'
  | 'exemples'
  | 'schemas'
  | 'laboratoire'
  | 'exercices'
  | 'quiz'
  | 'bilan'
  | 'revisions';

export interface SessionIntegration {
  mastery: {
    module: 'STUDYX Mastery';
    conceptIds: string[];
    evidence: 'attempts';
    minEvidence: number;
    description: string;
  };
  mistakes: {
    module: 'STUDYX Mistakes';
    autoCreateOnFailure: boolean;
    categories: Array<'calcul' | 'comprehension' | 'methode' | 'memorisation' | 'inattention'>;
    description: string;
  };
  brain: {
    module: 'STUDYX Brain';
    concepts: Array<{ id: string; label: string; prerequisiteIds: string[] }>;
    description: string;
  };
  flashcards: {
    module: 'Flashcards';
    deck: string;
    cards: Array<{ id: string; front: string; back: string; extra?: string }>;
    description: string;
  };
  examMode: {
    module: 'Mode contrôle';
    durationMin: number;
    itemIds: string[];
    hintsAllowed: boolean;
    feedback: 'fin-de-session';
    description: string;
  };
}

export interface SessionValidation {
  status: SessionStatus;
  automatedChecks: string[];
  reviewedBy: string;
  reviewedAt: string;
  notes: string;
}

export interface StudyxSession {
  schemaVersion: string;
  id: string;
  slug: string;
  title: string;
  level: typeof SESSION_LEVEL;
  subject: SessionSubject;
  chapter: SessionChapter;
  order: number;
  version: string;
  updatedAt: string;
  status: SessionStatus;
  durationLabel: string;
  objectives: LearningObjective[];
  prerequisites: Prerequisite[];
  competencies: Competency[];
  course: CourseBlock[];
  definitions: SessionDefinition[];
  formulas: SessionFormula[];
  examples: WorkedExample[];
  diagrams: SessionDiagram[];
  labs: SessionLab[];
  exercises: SessionExercise[];
  quiz: QuizQuestion[];
  assessment: CompetencyReportTemplate;
  revision: RevisionPlan;
  modes: SessionModes;
  integrations: SessionIntegration;
  sources: {
    policy: string;
    references: Array<{ label: string; url?: string; verified: boolean }>;
  };
  validation: SessionValidation;
}

export interface SessionIndexEntry {
  id: string;
  slug: string;
  title: string;
  subject: SessionSubjectId;
  subjectLabel: string;
  chapter: string;
  status: SessionStatus;
  order: number;
  file: string;
  minutes: { express: number; standard: number; approfondi: number };
}

export interface SessionIndex {
  schemaVersion: string;
  level: typeof SESSION_LEVEL;
  generatedAt: string;
  count: number;
  subjects: SessionSubject[];
  sessions: SessionIndexEntry[];
}

/* --------------------------- Résultats d'une séance --------------------------- */

export interface SessionAttemptResult {
  id: string;
  itemId: string;
  itemKind: 'exercise' | 'quiz';
  competencyId: string;
  conceptId: string;
  correct: boolean;
  given: string;
  hintsUsed: number;
  durationMs: number;
  difficulty: number;
}

export interface CompetencyResult {
  competencyId: string;
  label: string;
  score: number | null;
  correct: number;
  total: number;
  status: AssessmentScaleStep;
  advice: string;
}

export interface SessionReport {
  sessionId: string;
  mode: SessionMode;
  startedAt: number;
  finishedAt: number;
  durationMs: number;
  score: number;
  correct: number;
  total: number;
  hintsUsed: number;
  competencies: CompetencyResult[];
  scale: AssessmentScaleStep;
  recommendations: RevisionRecommendation[];
  nextSessionIds: string[];
  attempts: SessionAttemptResult[];
}
