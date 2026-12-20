import { test } from 'node:test';
import assert from 'node:assert/strict';
import { searchGraph } from '../src/arena/modules/brain/universe/engine.ts';
import { penPressure, penWidth } from '../src/professor/ink-pressure.ts';
import { growth } from '../src/finance/utils/math.ts';

test('La pression Pencil est lissée et survit à un échantillon de relâchement', () => {
  assert.equal(penPressure(0), 0.3);
  assert.equal(penPressure(NaN, 0.8), 0.8);
  assert.equal(penPressure(2), 1);
  assert.equal(penPressure(1, 0.5), 0.775);
  assert.ok(penWidth(0.9) > penWidth(0.2));
  assert.equal(penWidth(0.5), 3.4);
});

test('Brain retrouve une faute simple et privilégie les résultats existants', () => {
  const nodes = [
    {id:'exact',title:'Équations linéaires',description:''},
    {id:'other',title:'Calcul',description:'Résoudre des équations'},
  ];
  assert.deepEqual(searchGraph(nodes,'equatons').map(node=>node.id), ['exact']);
  assert.deepEqual(searchGraph(nodes,'équations').map(node=>node.id), ['exact','other']);
  assert.deepEqual(searchGraph(nodes,'eqzitos'), []);
});

test('Les intérêts sont capitalisés annuellement avec versement en fin de mois', () => {
  for (const [simple, target] of [[true,1200],[false,1210]]) {
    const values=growth({initial:1000,monthly:0,rate:0.1,years:2,simple});
    assert.ok(Math.abs(values[2]-target)<0.00001);
  }
  assert.deepEqual(growth({initial:100,monthly:10,rate:0,years:1}),[100,220]);
});
