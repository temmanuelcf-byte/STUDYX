export type Task = 'search' | 'summary' | 'compare' | 'cards' | 'quiz' | 'calculate' | 'ask';
export type Engine = 'automatic' | 'deterministic' | 'webllm';
export interface Source {
  id: string;
  name: string;
  kind: string;
  chunks: { i: number; text: string; page: number | null; heading?: string }[];
  failedPages?: { page: number; reason: string }[];
  lessonId?: string;
  subject?: string;
}

export interface Passage {
  sourceId: string;
  title: string;
  page: number | null;
  section?: string;
  location?: 'slide';
  excerpt: string;
}

export interface StudyItem {
  question: string;
  answer: string;
  source: Passage;
}

export interface Result {
  version: 1;
  id: string;
  task: Task;
  engine: Exclude<Engine, 'automatic'>;
  title: string;
  createdAt: number;
  content?: string;
  passages: Passage[];
  items?: StudyItem[];
  model?: string;
  compared?: { id: string; title: string }[];
}

export function selectEngine(task: Task, engine: Engine, ready: boolean): Result['engine'] {
  if (task !== 'ask') return 'deterministic';
  if (engine === 'deterministic') throw new Error('Choisis Recherche documentaire pour un résultat sans modèle génératif.');
  if (!ready) throw new Error('Charge un modèle local compatible pour poser une question à Ask.');
  return 'webllm';
}

export function citedPassage(source: Source, chunk: Source['chunks'][number], excerpt = chunk.text): Passage {
  if (!excerpt.trim() || !chunk.text.includes(excerpt)) throw new Error('Ce passage ne figure pas dans la source.');
  return {
    sourceId: source.id,
    title: source.name,
    page: typeof chunk.page === 'number' && Number.isInteger(chunk.page) && chunk.page > 0 ? chunk.page : null,
    section: typeof chunk.heading === 'string' ? chunk.heading : undefined,
    excerpt,
    ...(source.kind==='pptx'?{location:'slide' as const}:{}),
  };
}

export function sourcePath(passage: Passage): string {
  return passage.page && passage.location!=='slide'
    ? '/bibliotheque/source-' + encodeURIComponent(passage.sourceId) + '?page=' + passage.page
    : '/ia-suite?source=' + encodeURIComponent(passage.sourceId);
}

const resultTasks: readonly Task[] = ['search','summary','compare','cards','quiz','calculate','ask'];
const record = (value: unknown): value is Record<string,unknown> => !!value && typeof value==='object' && !Array.isArray(value);
const boundedText = (value: unknown, limit: number): value is string => typeof value==='string' && value.length<=limit;

function validPassage(value: unknown): value is Passage {
  return record(value) && boundedText(value.sourceId,200) && boundedText(value.title,300) && boundedText(value.excerpt,3200) &&
    (value.page===null || (typeof value.page==='number' && Number.isInteger(value.page) && value.page>0)) &&
    (value.section===undefined || boundedText(value.section,300)) && (value.location===undefined || value.location==='slide');
}
export function validResult(value: unknown): value is Result {
  return record(value) && value.version===1 && boundedText(value.id,100) && boundedText(value.title,300) &&
    typeof value.createdAt==='number' && Number.isFinite(value.createdAt) && resultTasks.includes(value.task as Task) &&
    (value.engine==='deterministic'||value.engine==='webllm') &&
    (value.compared===undefined||(Array.isArray(value.compared)&&value.compared.length===2&&value.compared.every(source=>
      record(source)&&boundedText(source.id,200)&&boundedText(source.title,300)))) &&
    (value.model===undefined||boundedText(value.model,180)) &&
    (value.content===undefined||boundedText(value.content,20000)) &&
    Array.isArray(value.passages) && value.passages.length<=8 && value.passages.every(validPassage) &&
    (value.items===undefined||(Array.isArray(value.items)&&value.items.length<=8&&value.items.every(item=>
      record(item)&&boundedText(item.question,900)&&boundedText(item.answer,650)&&validPassage(item.source))));
}
