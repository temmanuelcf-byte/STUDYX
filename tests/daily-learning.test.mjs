import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { adaptRemaining, dailyPlan, dateOffset, eligibleSessions, recommendedMinutes } from '../src/nexus/revision/plan.ts';

const read = file => JSON.parse(fs.readFileSync(new URL('../src/sessions/data/' + file, import.meta.url), 'utf8'));
const index = read('index.json');
const math = read('SX2-MATH-01.json');
const french = read('SX2-FR-01.json');
const date = '2026-12-20';
const now = Date.parse(date + 'T20:00Z');

test('la sélection respecte les matières, les urgences et les séances récentes', () => {
  const options = new Map([['fr', {weight:45, reason:'Contrôle à venir'}]]);
  assert.equal(eligibleSessions(index.sessions, options, new Map(), [], now, 15)[0].subject,'fr');
  const recent = new Map([['SX2-MATH-01', now - 60_000]]);
  const selection = eligibleSessions(index.sessions, options, recent, ['math'], now, 30);
  assert.ok(selection.every(item => item.subject === 'math'));
  assert.ok(selection.every(item => item.id !== 'SX2-MATH-01'));
  assert.equal(recommendedMinutes(360, 0, false),15);
  assert.equal(recommendedMinutes(280, 100, false),15);
  assert.equal(recommendedMinutes(0, 0, true),15);
  assert.equal(dateOffset('2026-01-02', -6),'2025-12-27');
});

test('le budget modifie les activités, conserve une mini-évaluation et exclut les cartes suspendues', () => {
  const input = {
    date, sessions:[math,french], cards:[{id:'one', subjectId:'math'},{id:'paused', suspended:true}],
    priorities:new Map(), weak:new Set(['c_vecteurs']), repeat:new Map(), previous:new Set(),
  };
  const brief = dailyPlan({...input, minutes:15});
  const full = dailyPlan({...input, minutes:60});
  assert.equal(brief.activities[0].kind,'rappel');
  assert.equal(brief.activities.at(-1).kind,'evaluation');
  assert.ok(brief.activities.find(item => item.id === 'card:one'));
  assert.ok(!full.activities.find(item => item.id === 'card:paused'));
  assert.ok(full.activities.length > brief.activities.length);
  assert.equal(new Set(full.activities.map(item => item.id)).size,full.activities.length);
  for (const plan of [brief,full]) assert.ok(plan.activities.reduce((sum,item) => sum + item.seconds,60) <= plan.minutes * 60);
});

test('une nouvelle vérification utilise un exercice distinct et préserve les réponses passées', () => {
  const mistake = {id:'m1', exerciseId:'SX2-MATH-01:EXE-1'};
  const plan = dailyPlan({
    date, minutes:45, sessions:[math,french], cards:[], priorities:new Map(),
    weak:new Set(), repeat:new Map([['c_vecteurs',mistake]]), previous:new Set(),
  });
  assert.equal(plan.activities.find(item => item.id === mistake.exerciseId).mistakeId,undefined);
  assert.ok(plan.activities.some(item => item.mistakeId === 'm1'));
  const answered = plan.activities.findIndex(item => item.kind === 'exercice');
  const updated = adaptRemaining(plan, answered, [{ activityId:plan.activities[answered].id, correct:false, hints:0 }]);
  assert.deepEqual(updated.activities.slice(0,answered+1),plan.activities.slice(0,answered+1));
  assert.deepEqual(updated.activities.map(item => item.id).sort(), plan.activities.map(item => item.id).sort());
});
