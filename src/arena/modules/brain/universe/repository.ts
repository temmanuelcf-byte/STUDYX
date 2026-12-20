import { getDB, mutate, tablesState } from '../../../core/database/db';
import { CONCEPTS } from '../../../core/database/seedData';
import { emit } from '../../../core/events';
import { uid } from '../../../core/ids';
import type { Concept, ConceptLink, MasteryRecord, Mistake, SearchDoc, TimelineEvent } from '../../../core/types';
import { baseGraph } from './catalog';
import { edge, normalize, validateRelation, type Graph, type Node } from './engine';

const fixture = new Set(CONCEPTS.map(node => node.id));

export function assembleGraph(rows: readonly Concept[], links: readonly ConceptLink[]): Graph {
  const nodes = new Map(baseGraph.nodes.map(node => [node.id, node]));
  const edges = new Map(baseGraph.edges.map(link => [link.id, link]));
  for (const row of rows) {
    if (fixture.has(row.id)) continue;
    const known = nodes.get(row.id);
    // Materialized catalogue definitions are projections and keep their original source.
    if (known?.kind === 'concept') continue;
    const node: Node = known
      ? {...known, title: row.title || known.title, description: row.description || known.description}
      : { id: row.id, kind: 'concept', title: row.title, description: row.description, subjectId: row.subjectId,
          chapterIds: [row.chapterId], resources: row.resources, source: row.id.startsWith('brain_') ? 'personal' : 'workspace' };
    nodes.set(node.id, node);
    if (!known) {
      const parent = nodes.has('lesson:' + row.chapterId) ? 'lesson:' + row.chapterId : 'subject:' + row.subjectId;
      if (nodes.has(parent)) {
        const membership = edge(row.id, parent, 'belongs', 'workspace', 'Rattachement enregistré dans STUDYX.');
        edges.set(membership.id, membership);
      }
    }
  }
  for (const row of rows) if (nodes.has(row.id)) for (const prerequisite of row.prerequisiteIds) {
    if (!nodes.has(prerequisite) || prerequisite === row.id) continue;
    const link = edge(prerequisite, row.id, 'prerequisite', 'workspace', 'Prérequis enregistré dans la fiche Brain.');
    edges.set(link.id, link);
  }
  for (const link of links) {
    if (link.sourceId === link.targetId || !nodes.has(link.sourceId) || !nodes.has(link.targetId)) continue;
    const entry = edge(link.sourceId, link.targetId, link.kind === 'prerequis' ? 'prerequisite' : 'related',
      'workspace', link.reason ?? 'Relation enregistrée dans Brain.', link.verified);
    edges.set(entry.id, entry);
  }
  return {nodes: [...nodes.values()], edges: [...edges.values()]};
}

export type Snapshot = { graph: Graph; mastery: ReadonlyMap<string, MasteryRecord>; mistakes: ReadonlyMap<string, number> };
export async function readUniverse(): Promise<Snapshot> {
  const db = getDB();
  const [concepts, links, mastery, errors] = await Promise.all([
    db.concepts.toArray(), db.conceptLinks.toArray(), db.mastery.toArray(), db.mistakes.toArray(),
  ]);
  const mistakes = new Map<string, number>();
  for (const mistake of errors as Mistake[]) {
    const id = mistake.conceptId;
    if (id && mistake.status !== 'maitrise') mistakes.set(id, (mistakes.get(id) ?? 0) + 1);
  }
  return {graph: assembleGraph(concepts, links), mastery: new Map(mastery.map(record => [record.conceptId, record])), mistakes};
}

function conceptRow(node: Node, now: number): Concept {
  return { id: node.id, subjectId: node.subjectId, chapterId: node.chapterIds[0], title: node.title, description: node.description,
    prerequisiteIds: [], resources: [], createdAt: now, updatedAt: now };
}

function timeline(text: string, ids: string[], subjectId: string, at: number): TimelineEvent {
  return {id: uid('timeline'), at, module: 'brain', kind: 'notion', title: text, subjectId, conceptIds: ids};
}

export async function createKnowledge(input: {title: string; description: string; chapterId: string; resource?: Concept['resources'][number]}): Promise<string> {
  const title = input.title.trim();
  const description = input.description.trim();
  if (title.length < 2 || title.length > 120 || description.length < 2 || description.length > 1500) {
    throw new Error('Renseigne un titre de 2 à 120 caractères et une définition de 2 à 1 500 caractères.');
  }
  const chapter = baseGraph.nodes.find(node => node.kind === 'chapter' && node.chapterIds[0] === input.chapterId);
  if (!chapter) throw new Error('Sélectionne un chapitre du catalogue.');
  const id = uid('brain');
  await mutate(() => {
    const tables = tablesState();
    const graph = assembleGraph(tables.concepts as Concept[], tables.conceptLinks as ConceptLink[]);
    if (graph.nodes.some(node => node.chapterIds.includes(input.chapterId) && normalize(node.title) === normalize(title))) {
      throw new Error('Une connaissance porte déjà ce titre dans ce chapitre.');
    }
    const now = Date.now();
    const node: Node = {id, title, description, kind: 'concept', subjectId: chapter.subjectId, chapterIds: [input.chapterId], source: 'personal'};
    const row = conceptRow(node, now);
    if (input.resource) row.resources = [input.resource];
    tables.concepts.push(row);
    const search: SearchDoc = {id: 'concept:' + id, module: 'brain', type: 'concept', title, subtitle: 'Brain Universe',
      body: description, route: '/brain/universe?concept=' + encodeURIComponent(id), updatedAt: now};
    tables.searchIndex.push(search);
    tables.timeline.push(timeline('Notion créée : ' + title, [id], chapter.subjectId, now));
  });
  emit('concept:created', {conceptId: id, subjectId: chapter.subjectId});
  return id;
}

export async function createKnowledgeRelation(input: {from: string; to: string; kind: 'prerequisite' | 'related'; reason: string}) {
  const reason = input.reason.trim();
  if (reason.length < 2 || reason.length > 450) throw new Error('Ajoute une justification de 2 à 450 caractères.');
  await mutate(() => {
    const tables = tablesState();
    const concepts = tables.concepts as Concept[];
    const links = tables.conceptLinks as ConceptLink[];
    const graph = assembleGraph(concepts, links);
    validateRelation(graph, input.from, input.to, input.kind);
    const from = graph.nodes.find(node => node.id === input.from);
    const to = graph.nodes.find(node => node.id === input.to);
    if (!from || !to || !from.chapterIds[0] || !to.chapterIds[0]) throw new Error('Un chapitre de rattachement manque.');
    const now = Date.now();
    for (const node of [from, to]) if (!concepts.some(item => item.id === node.id)) concepts.push(conceptRow(node, now));
    links.push({id: uid('link'), sourceId: from.id, targetId: to.id, kind: input.kind === 'prerequisite' ? 'prerequis' : 'lie',
      reason, verified: true, createdAt: now});
    if (input.kind === 'prerequisite') {
      const target = concepts.find(item => item.id === to.id);
      if (target && !target.prerequisiteIds.includes(from.id)) target.prerequisiteIds.push(from.id);
    }
    const title = input.kind === 'prerequisite' ? 'Prérequis enregistré' : 'Relation enregistrée';
    tables.timeline.push(timeline(title, [from.id, to.id], to.subjectId, now));
  });
}
