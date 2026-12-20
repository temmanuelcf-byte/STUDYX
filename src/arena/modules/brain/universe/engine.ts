import type { ConceptResource } from '../../../core/types';

export type NodeKind = 'subject' | 'chapter' | 'concept';
export type EdgeKind = 'belongs' | 'applies' | 'related' | 'prerequisite';
export type Node = {
  id: string;
  kind: NodeKind;
  title: string;
  subjectId: string;
  chapterIds: readonly string[];
  description: string;
  source: 'course' | 'personal' | 'workspace';
  resources?: readonly ConceptResource[];
};
export type Edge = {
  id: string;
  from: string;
  to: string;
  kind: EdgeKind;
  source: 'course' | 'curated' | 'workspace';
  verified: boolean;
  reason: string;
};
export type Graph = { nodes: Node[]; edges: Edge[] };
export type Course = { id: string; sub: string; title: string; intro?: string; notions: readonly {t: string; d: string}[] };
type Subject = { id: string; name: string };
export type Point = [number, number, number];

export function normalize(value: string) {
  return value.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLocaleLowerCase('fr').replace(/\s+/gu, ' ').trim();
}

function hash(value: string) {
  let n = 2166136261;
  for (const char of value) n = Math.imul(n ^ (char.codePointAt(0) ?? 0), 16777619);
  return (n >>> 0).toString(36);
}

export function edge(from: string, to: string, kind: EdgeKind, source: Edge['source'], reason: string, verified = true): Edge {
  const linked = kind === 'related' && from > to;
  return { id: JSON.stringify([kind, linked ? to : from, linked ? from : to]), from, to, kind, source, reason, verified };
}

export function catalogGraph(subjects: readonly Subject[], lessons: readonly Course[]): Graph {
  const nodes: Node[] = subjects.map(subject => ({id: 'subject:' + subject.id, title: subject.name, kind: 'subject', subjectId: subject.id, chapterIds: [], description: '', source: 'course'}));
  const edges: Edge[] = [];
  const definitions = new Map<string, { node: Node; chapters: Set<string> }>();
  const ids = new Set(nodes.map(node => node.id));
  for (const lesson of lessons) {
    const lessonId = 'lesson:' + lesson.id;
    nodes.push({id: lessonId, kind: 'chapter', title: lesson.title, subjectId: lesson.sub, chapterIds: [lesson.id], description: lesson.intro ?? '', source: 'course'});
    ids.add(lessonId);
    if (ids.has('subject:' + lesson.sub)) edges.push(edge(lessonId, 'subject:' + lesson.sub, 'belongs', 'course', 'Matière du cours.'));
    for (const notion of lesson.notions) {
      if (!notion.t.trim() || !notion.d.trim()) continue;
      const key = JSON.stringify([lesson.sub, normalize(notion.t), normalize(notion.d)]);
      const known = definitions.get(key);
      if (known) { known.chapters.add(lesson.id); continue; }
      const base = `knowledge:${lesson.sub}:${hash(key)}`;
      let id = base;
      let suffix = 2;
      while (ids.has(id)) id = `${base}:${suffix++}`;
      ids.add(id);
      definitions.set(key, {node: {id, kind: 'concept', title: notion.t, subjectId: lesson.sub, chapterIds: [], description: notion.d, source: 'course'}, chapters: new Set([lesson.id])});
    }
  }
  for (const {node, chapters} of definitions.values()) {
    nodes.push({...node, chapterIds: [...chapters]});
    for (const chapter of chapters) edges.push(edge(node.id, 'lesson:' + chapter, 'belongs', 'course', 'Définition présente dans le cours.'));
  }
  return {nodes, edges};
}

export function indexGraph(graph: Graph) {
  const nodes = new Map(graph.nodes.map(node => [node.id, node]));
  const neighbors = new Map<string, Edge[]>();
  for (const link of graph.edges) {
    for (const id of [link.from, link.to]) {
      const existing = neighbors.get(id);
      if (existing) existing.push(link); else neighbors.set(id, [link]);
    }
  }
  return {nodes, neighbors};
}

export function focusIds(index: ReturnType<typeof indexGraph>, start: string, depth: number) {
  const visited = new Set([start]);
  let frontier = [start];
  for (let distance = 0; distance < depth && frontier.length; distance++) {
    const next: string[] = [];
    for (const id of frontier) for (const link of index.neighbors.get(id) ?? []) {
      const other = link.from === id ? link.to : link.from;
      if (visited.has(other)) continue;
      visited.add(other);
      next.push(other);
    }
    frontier = next;
  }
  return visited;
}

export function validateRelation(graph: Graph, from: string, to: string, kind: 'prerequisite' | 'related') {
  if (from === to) throw new Error('Choisis deux connaissances différentes.');
  const index = indexGraph(graph);
  for (const id of [from, to]) if (index.nodes.get(id)?.kind === 'subject' || !index.nodes.has(id)) {
    throw new Error('Choisis deux chapitres ou notions du graphe.');
  }
  const candidate = edge(from, to, kind, 'workspace', '');
  if (graph.edges.some(link => link.id === candidate.id)) throw new Error('Cette relation existe déjà.');
  if (kind === 'prerequisite') {
    const seen = new Set([to]);
    const queue = [to];
    for (let i = 0; i < queue.length; i++) {
      for (const link of index.neighbors.get(queue[i]) ?? []) {
        if (link.kind !== 'prerequisite' || link.from !== queue[i]) continue;
        if (link.to === from) throw new Error('Ce prérequis formerait un cycle.');
        if (!seen.has(link.to)) { seen.add(link.to); queue.push(link.to); }
      }
    }
  }
  return candidate;
}

// A single insertion, deletion or substitution on a title word. Keeping the
// fallback separate preserves the existing ranking of exact and partial matches.
function oneEditAway(a: string, b: string): boolean {
  if (Math.abs(a.length - b.length) > 1) return false;
  const [shorter, longer] = a.length <= b.length ? [a, b] : [b, a];
  let i = 0, j = 0, edited = false;
  while (i < shorter.length && j < longer.length) {
    if (shorter[i] === longer[j]) { i++; j++; continue; }
    if (edited) return false;
    edited = true;
    if (shorter.length === longer.length) i++;
    j++;
  }
  return !edited || j === longer.length;
}

export function searchGraph(nodes: readonly Node[], query: string, limit = 25): Node[] {
  const terms = normalize(query).split(' ').filter(Boolean);
  if (!terms.length) return nodes.slice(0, limit);
  const titles = nodes.map(node => ({ node, title: normalize(node.title) }));
  const exact = titles.flatMap(({ node, title }) => {
    if (terms.every(term => title.includes(term))) return [{ node, rank: title === terms.join(' ') ? 0 : title.startsWith(terms[0]) ? 1 : 2 }];
    const content = normalize(node.description);
    return terms.every(term => title.includes(term) || content.includes(term)) ? [{node, rank: 3}] : [];
  }).sort((a, b) => a.rank - b.rank || a.node.title.localeCompare(b.node.title, 'fr'));
  if (exact.length) return exact.slice(0, limit).map(result => result.node);
  return titles.filter(({title}) => {
    const words = title.split(' ');
    return terms.every(term => title.includes(term) ||
      (term.length >= 4 && words.some(word => oneEditAway(term, word))));
  }).sort((a,b) => a.node.title.localeCompare(b.node.title, 'fr')).slice(0, limit).map(({node}) => node);
}

export function layoutGraph(nodes: readonly Node[]): Map<string, Point> {
  const groups = new Map<string, Node[]>();
  for (const node of nodes) {
    const group = groups.get(node.subjectId);
    if (group) group.push(node); else groups.set(node.subjectId, [node]);
  }
  const points = new Map<string, Point>();
  const columns = Math.ceil(Math.sqrt(groups.size || 1));
  const rows = Math.ceil(groups.size / columns);
  Array.from(groups.values()).forEach((group, i) => {
    const x = (i % columns - (columns - 1) / 2) * 39;
    const y = ((rows - 1) / 2 - Math.floor(i / columns)) * 34;
    const z = (i % 3 - 1) * 4;
    const chapters = group.filter(node => node.kind === 'chapter');
    const chapterPoints = new Map<string, Point>();
    for (const node of group) if (node.kind === 'subject') points.set(node.id, [x, y, z]);
    chapters.forEach((node, slot) => {
      const angle = slot * 2.399963;
      const radius = 4 + Math.sqrt(slot) * 2.3;
      const p: Point = [x + Math.cos(angle) * radius, y + Math.sin(angle) * radius, z + Math.sin(angle * 2) * 4];
      points.set(node.id, p);
      if (node.chapterIds[0]) chapterPoints.set(node.chapterIds[0], p);
    });
    const chapterCounts = new Map<string, number>();
    for (const node of group) if (node.kind === 'concept') {
      const key = node.chapterIds[0] ?? '';
      const ordinal = chapterCounts.get(key) ?? 0;
      chapterCounts.set(key, ordinal + 1);
      const center = chapterPoints.get(key) ?? [x, y, z];
      const angle = ordinal * 2.399963;
      const radius = 1.15 + Math.sqrt(ordinal) * .85;
      points.set(node.id, [center[0] + Math.cos(angle) * radius, center[1] + Math.sin(angle) * radius, center[2] + Math.sin(angle * 3) * radius]);
    }
  });
  return points;
}
