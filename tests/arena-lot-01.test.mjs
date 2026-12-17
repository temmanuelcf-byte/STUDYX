import assert from 'node:assert/strict';
import test from 'node:test';
import { LESSON_MAP, getMaps, mapsOfLesson } from '../src/legacy/data/index.js';
import { lessonBank } from '../src/legacy/gen/quiz.js';
import { answerComplete, correctAnswer, PRACTICE } from '../src/learning/practice.mjs';
import { searchItems, resourceIndex } from '../src/search/model.mjs';
import maps from '../src/legacy/data/mindmaps/arena-lot-01.json' with { type: 'json' };
import exercises from '../src/learning/arena-lot/lot-01.json' with { type: 'json' };
import labs from '../src/modules/math-labs/definitions.json' with { type: 'json' };
import { initialValues, simulate } from '../src/modules/math-labs/engine.ts';

const normalize = text => text.normalize('NFKC').toLowerCase().trim().replace(/\s+/gu, ' ');

test('Les 50 nouvelles cartes sont rattachées au catalogue et indexées', () => {
  const catalogue = getMaps();
  const prior = catalogue.filter(card => !card.id.startsWith('arena-map-01-'));
  assert.equal(prior.length, 256);
  assert.equal(maps.length, 50);
  assert.equal(new Set(catalogue.map(card => card.id)).size, catalogue.length);
  const knownTitles = new Set(prior.map(card => card.sub + ':' + normalize(card.title)));
  for (const entry of maps) {
    const lesson = LESSON_MAP[entry.lessonId];
    const map = mapsOfLesson(lesson.id).find(card => card.id === entry.id);
    assert.ok(map);
    assert.equal(map.nBranches, 3);
    const key = map.sub + ':' + normalize(map.title);
    assert.ok(!knownTitles.has(key), key);
    knownTitles.add(key);
  }
  const results = searchItems(resourceIndex({}, [], catalogue), 'consommés 3 000');
  assert.ok(results.some(result => result.key === 'map:arena-map-01-48'));
  assert.ok(searchItems(resourceIndex({}, [], catalogue), 'encadrer √20').some(result => result.key === 'map:arena-map-01-04'));
});

test('Les 50 exercices restent évaluables dans l’atelier existant', () => {
  assert.equal(exercises.length, 50);
  const prompts = new Set(Object.keys(LESSON_MAP).flatMap(id => lessonBank(id).map(q => normalize(q.prompt))));
  for (const entry of exercises) {
    const q = PRACTICE[entry.lessonId].find(item => item.id === entry.id);
    assert.ok(q);
    assert.ok(!prompts.has(normalize(q.prompt)), q.id);
    prompts.add(normalize(q.prompt));
    assert.ok(answerComplete(q, q.answer), q.id);
    assert.ok(correctAnswer(q, q.answer), q.id);
    assert.ok(!correctAnswer(q, '999/1'), q.id);
    assert.ok(!answerComplete(q, '1/0'), q.id);
  }
});

test('Les cinq expériences calculent leurs mesures avec les paramètres initiaux', () => {
  assert.equal(labs.length, 5);
  for (const lab of labs) {
    assert.equal(LESSON_MAP[lab.lessonId].sub, 'math');
    const result = simulate(lab, initialValues(lab));
    assert.ok(result.measures.length > 0, lab.id);
    assert.ok(result.measures.every(({ value }) => !String(value).includes('NaN')), lab.id);
  }
});
