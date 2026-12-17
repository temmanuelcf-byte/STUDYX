import assert from 'node:assert/strict';
import test from 'node:test';
import { baseGraph } from '../src/arena/modules/brain/universe/catalog.ts';
import { catalogGraph, edge, focusIds, indexGraph, layoutGraph, searchGraph, validateRelation } from '../src/arena/modules/brain/universe/engine.ts';

test('Brain Universe : le catalogue dépasse 300 notions, liens intègres et sources repérables', () => {
  const index = indexGraph(baseGraph);
  assert.ok(baseGraph.nodes.filter(node => node.kind === 'concept').length >= 300);
  assert.equal(baseGraph.nodes.length, index.nodes.size);
  assert.equal(new Set(baseGraph.edges.map(link => link.id)).size, baseGraph.edges.length);
  for (const link of baseGraph.edges) assert.ok(index.nodes.has(link.from) && index.nodes.has(link.to));
  assert.ok(baseGraph.edges.some(link => link.from === 'lesson:math-09' && link.to === 'lesson:pc-08' && link.kind === 'applies'));
  assert.ok(searchGraph(baseGraph.nodes, 'equation').length > 0);
  assert.ok(focusIds(index, 'lesson:math-09', 1).has('lesson:pc-08'));
});

test('Les doublons exacts du catalogue sont réunis avec leurs deux chapitres', () => {
  const lesson = id => ({id, sub: 'math', title: id, notions: [{t: 'Symétrie', d: 'Transformation du plan.'}]});
  const graph = catalogGraph([{id:'math',name:'Mathématiques'}],[lesson('a'),lesson('b')]);
  const nodes = graph.nodes.filter(node => node.kind === 'concept');
  assert.equal(nodes.length, 1);
  assert.deepEqual(nodes[0].chapterIds, ['a','b']);
  assert.equal(graph.edges.filter(link => link.from === nodes[0].id).length, 2);
});

test('Validation : relations réciproques dupliquées et cycles de prérequis sont refusés', () => {
  const graph = {nodes: baseGraph.nodes, edges: [
    edge('lesson:math-08','lesson:math-09','prerequisite','workspace','Prérequis de test'),
    edge('lesson:math-09','lesson:math-10','prerequisite','workspace','Prérequis de test'),
    edge('lesson:math-09','lesson:pc-08','related','workspace','Lien de test'),
  ]};
  assert.throws(() => validateRelation(graph, 'lesson:math-10','lesson:math-08','prerequisite'),/cycle/);
  assert.throws(() => validateRelation(graph, 'lesson:pc-08','lesson:math-09','related'),/existe/);
  assert.throws(() => validateRelation(graph, 'lesson:pc-08','subject:math','related'),/chapitres ou notions/);
  assert.throws(() => validateRelation(graph, 'lesson:pc-08','lesson:pc-08','related'),/différentes/);
  assert.doesNotThrow(() => validateRelation(graph, 'lesson:math-08','lesson:math-10','prerequisite'));
});

test('Disposition 3D déterministe et sans valeurs non finies', () => {
  const points = layoutGraph(baseGraph.nodes);
  assert.equal(points.size, baseGraph.nodes.length);
  assert.deepEqual(points, layoutGraph(baseGraph.nodes));
  assert.ok([...points.values()].every(point => point.length === 3 && point.every(Number.isFinite)));
  assert.ok(new Set([...points.values()].map(point => point[2])).size > 50);
});
