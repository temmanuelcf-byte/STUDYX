import assert from 'node:assert/strict';
import test from 'node:test';
import { ELEMENTS } from '../src/legacy/data/references.js';
import { LESSON_MAP } from '../src/legacy/data/index.js';
import { convertLength } from '../src/modules/advanced/units.ts';
import { closestScale, isProgram, measures, population, runProgram, scaleObjects, sphereRatio, spring, triangle } from '../src/modules/advanced/engine.ts';

test('Infinity : huit tailles positives et reliées à des cours réels', () => {
  assert.equal(scaleObjects.length, 8);
  assert.equal(new Set(scaleObjects.map(item=>item.id)).size, 8);
  for (const object of scaleObjects) {
    assert.ok(object.metres > 0);
    assert.ok(LESSON_MAP[object.lesson]);
    assert.equal(closestScale(Math.log10(object.metres)).id, object.id);
    assert.equal(new URL(object.source).protocol, 'https:');
  }
  assert.equal(sphereRatio(10, .1), 100);
  assert.equal(convertLength(1, "UA", "km"), 149597870.7);
  assert.ok(Math.abs(convertLength(1, "µm", "nm") - 1000) < 1e-10);
  assert.throws(()=>sphereRatio(10, 0),/positives/);
});
test('Quantum : les éléments 1 à 118 sont distincts et dans la bonne période', () => {
  assert.deepEqual(ELEMENTS.map(row=>row[0]),Array.from({length:118},(_,i)=>i+1));
  assert.equal(new Set(ELEMENTS.map(row=>row[1])).size,118);
  assert.equal(ELEMENTS[25][1],'Fe');
  assert.equal(ELEMENTS[25][5],4);
});
test('Dimension : triangle rectangle, plan vertical et cas dégénéré', () => {
  assert.deepEqual(triangle([0,0,0],[3,0,0],[0,4,0]),{area:6,sides:[3,4,5]});
  assert.equal(triangle([0,0,0],[0,0,3],[0,4,0]).area,6);
  assert.equal(triangle([0,0,0],[1,1,1],[2,2,2]).area,0);
});
test('Genesis : stabilité, convergence de part et d’autre et extinction', () => {
  assert.equal(population(0,90,.2).evaluate(40).population,0);
  assert.equal(population(90,90,.2).evaluate(40).population,90);
  assert.ok(population(100,90,.2).evaluate(40).population < 91);
  assert.ok(population(10,90,.2).evaluate(40).population > 89);
  const model=population(10,90,.2);
  assert.deepEqual(measures(model,50,1),measures(model,50,1));
  assert.throws(()=>population(3,0,.2),/invalides/);
});
test('Sandbox : conservation de l’énergie et mesure bornée', () => {
  const model=spring(1.3,20,.4);
  const samples=measures(model,12,.1);
  assert.equal(samples.length,121);
  for(const sample of samples)assert.ok(Math.abs(sample.kinetic+sample.potential-1.6)<1e-12);
  assert.throws(()=>measures(model,12,0),/invalide/);
  assert.throws(()=>measures(model,12,.000001),/invalide/);
});
test('Flow : trace déterministe, validation et bornes de calcul', () => {
  assert.deepEqual(runProgram([{op:'set',value:3},{op:'multiply',value:2},{op:'print',value:0}]),
   [{step:1,register:3,output:null},{step:2,register:6,output:null},{step:3,register:6,output:6}]);
  assert.equal(isProgram([{op:'eval',value:1}]),false);
  assert.equal(isProgram([{op:'add',value:Infinity}]),false);
  assert.equal(isProgram(Array.from({length:33},()=>({op:'add',value:1}))),false);
  assert.throws(()=>runProgram([{op:'set',value:1e6},{op:'multiply',value:1e6},{op:'multiply',value:2}]),/plage/);
});
