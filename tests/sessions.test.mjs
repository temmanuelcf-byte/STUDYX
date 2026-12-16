import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { validateSession, validateIndex } from '../src/sessions/validate.mjs';
import {
  answersMatch,
  buildReport,
  competencySummary,
  evaluateLabTask,
  evaluateMethodOrder,
  formatDuration,
  isAnswerCorrect,
  labProgress,
  matchingRecommendations,
  modeMinutes,
  nextAdaptiveItem,
  normalizeAnswer,
  plannedCounts,
  plannedExercises,
  plannedQuiz,
  scaleFor,
  sortedSessions,
  subjectCounts,
} from '../src/sessions/engine.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DATA = path.join(ROOT, 'src/sessions/data');
const index = JSON.parse(fs.readFileSync(path.join(DATA, 'index.json'), 'utf8'));
const sessions = index.sessions.map((entry) =>
  JSON.parse(fs.readFileSync(path.join(DATA, entry.file), 'utf8')),
);
const byId = new Map(sessions.map((session) => [session.id, session]));

test('Index : 100 séances, 10 matières, 10 prioritaires', () => {
  assert.equal(index.count, 100);
  assert.equal(index.sessions.length, 100);
  assert.equal(index.subjects.length, 10);
  assert.deepEqual(validateIndex(index), []);
  const counts = subjectCounts(index);
  assert.equal(Object.keys(counts).length, 10);
  for (const count of Object.values(counts)) assert.equal(count, 10);
  assert.equal(index.sessions.filter((entry) => entry.status === 'validee').length, 10);
  for (const subject of index.subjects) {
    const validated = index.sessions.filter(
      (entry) => entry.subject === subject.id && entry.status === 'validee',
    );
    assert.equal(validated.length, 1, `une séance validée attendue pour ${subject.id}`);
    assert.match(validated[0].id, new RegExp(`^SX2-${subject.id.toUpperCase()}-01$`));
  }
});

test('Chaque séance livrée respecte le contrat 1.0.0', () => {
  assert.equal(sessions.length, 100);
  for (const session of sessions) {
    assert.deepEqual(validateSession(session), [], `${session.id} doit être valide`);
    assert.equal(session.schemaVersion, '1.0.0');
    assert.equal(session.level, 'seconde-generale');
    assert.ok(session.exercises.length >= 4);
    assert.ok(session.quiz.length >= 4);
    assert.ok(session.definitions.length >= 3);
    assert.ok(session.formulas.length >= 2);
    assert.ok(session.diagrams.length >= 1);
    assert.ok(session.labs.length >= 1);
    assert.ok(session.labs.length <= 2);
    for (const lab of session.labs) {
      assert.ok(['vectors-two-points', 'method-order'].includes(lab.kind));
      assert.ok(lab.observations.length >= 1);
      if (lab.kind === 'method-order') {
        assert.ok(lab.steps.length >= 3);
        assert.equal(lab.solution.length, lab.steps.length);
        assert.deepEqual(new Set(lab.solution), new Set(lab.steps.map((step) => step.id)));
      }
    }
    for (const exercise of session.exercises) {
      assert.ok(exercise.hints.length >= 1);
      assert.ok(exercise.correction.steps.length >= 1);
      if (exercise.kind === 'qcm') assert.ok(exercise.choices.includes(exercise.answer));
    }
  }
});

test('Identifiants, slugs et enchaînements cohérents', () => {
  assert.equal(new Set(sessions.map((session) => session.id)).size, 100);
  assert.equal(new Set(sessions.map((session) => session.slug)).size, 100);
  for (const session of sessions) {
    for (const nextId of session.revision.nextSessionIds) {
      const next = byId.get(nextId);
      assert.ok(next, `${session.id} pointe vers une séance existante`);
      assert.equal(next.subject.id, session.subject.id, 'l’enchaînement reste dans la matière');
    }
  }
});

test('Séance 1 : vecteurs, laboratoire et exigences renforcées', () => {
  const flagship = byId.get('SX2-MATH-01');
  assert.ok(flagship);
  assert.match(flagship.title.toLowerCase(), /vecteur/);
  assert.equal(flagship.status, 'validee');
  assert.equal(flagship.labs.length, 1);
  const lab = flagship.labs[0];
  assert.equal(lab.kind, 'vectors-two-points');
  assert.ok(lab.tasks.length >= 5);
  assert.ok(lab.observations.length >= 3);
  assert.ok(flagship.exercises.length >= 6);
  assert.ok(flagship.quiz.length >= 5);
  assert.ok(flagship.diagrams.length >= 2);
  assert.deepEqual(new Set(lab.tasks.map((task) => task.check)), new Set([
    'ab-equals', 'norm-equals', 'collinear', 'perpendicular', 'area-equals',
  ]));
});

test('Normalisation et égalité des réponses', () => {
  assert.equal(normalizeAnswer('  (3 ; 4) '), '3;4');
  assert.equal(normalizeAnswer('x = 2,5'), '2.5');
  assert.equal(normalizeAnswer('Oui.'), 'oui.');
  assert.ok(answersMatch('3;4', '3 ; 4'));
  assert.ok(answersMatch('5', '5,0'));
  assert.ok(answersMatch('oui', 'Oui', ['yes']));
  assert.ok(!answersMatch('4;3', '3;4'));
  assert.ok(isAnswerCorrect({ kind: 'qcm', choices: ['a', 'b'], answer: 'b' }, 'b'));
  assert.ok(isAnswerCorrect({ choices: ['a', 'b'], answerIndex: 1 }, 'b'));
  assert.ok(!isAnswerCorrect({ choices: ['a', 'b'], answerIndex: 1 }, 'a'));
});

test('Sélection des modes et estimation du temps', () => {
  const session = byId.get('SX2-MATH-01');
  assert.deepEqual(plannedCounts(session, 'approfondi'), {
    exercises: session.exercises.length,
    quiz: session.quiz.length,
  });
  assert.equal(plannedExercises(session, 'express').length, 2);
  assert.equal(plannedQuiz(session, 'standard').length, 4);
  assert.deepEqual(modeMinutes(session, 'standard'), { min: 28, max: 28 });
  assert.deepEqual(modeMinutes(session, 'adaptatif'), { min: 10, max: 55 });
  assert.equal(formatDuration(125), '2 min 05 s');
});

test('Barème et bilan par compétence', () => {
  const session = byId.get('SX2-MATH-01');
  assert.equal(scaleFor(session.assessment.scale, 20).label, 'À consolider');
  assert.equal(scaleFor(session.assessment.scale, 60).label, 'Fragile');
  assert.equal(scaleFor(session.assessment.scale, 80).label, 'Solide');
  assert.equal(scaleFor(session.assessment.scale, 95).label, 'Maîtrisé');
  const attempts = [
    { itemId: 'EXE-1', itemKind: 'exercise', competencyId: 'C1', correct: true, difficulty: 1 },
    { itemId: 'EXE-2', itemKind: 'exercise', competencyId: 'C1', correct: false, difficulty: 1 },
    { itemId: 'Q-1', itemKind: 'quiz', competencyId: 'C2', correct: true, difficulty: 1 },
  ];
  const summary = competencySummary(session, attempts);
  assert.equal(summary[0].score, 50);
  assert.equal(summary[0].correct, 1);
  assert.equal(summary[0].total, 2);
  assert.equal(summary[1].score, 100);
  assert.equal(summary[2].score, null);
  const report = buildReport(session, 'express', attempts, 1000, 61000);
  assert.equal(report.score, 67);
  assert.equal(report.correct, 2);
  assert.equal(report.total, 3);
  assert.equal(report.durationMs, 60000);
  assert.ok(report.recommendations.length >= 1);
  assert.equal(matchingRecommendations(session, 20)[0].when, 'score-below-50');
});

test('Laboratoire : chaque contrôle est réellement évalué', () => {
  const lab = byId.get('SX2-MATH-01').labs[0];
  assert.equal(evaluateLabTask({ check: 'ab-equals', value: [3, -1] }, { A: [2, 1], B: [5, 0] }), true);
  assert.equal(evaluateLabTask({ check: 'ab-equals', value: [3, -1] }, { A: [2, 1], B: [5, 2] }), false);
  assert.equal(evaluateLabTask({ check: 'norm-equals', value: 5 }, { A: [0, 0], B: [3, 4] }), true);
  assert.equal(evaluateLabTask({ check: 'norm-equals', value: 5 }, { A: [1, 1], B: [4, 4] }), false);
  assert.equal(evaluateLabTask({ check: 'collinear' }, { A: [2, 4], B: [1, 2] }), true);
  assert.equal(evaluateLabTask({ check: 'collinear' }, { A: [2, 4], B: [1, 3] }), false);
  assert.equal(evaluateLabTask({ check: 'perpendicular' }, { A: [2, 1], B: [-1, 2] }), true);
  assert.equal(evaluateLabTask({ check: 'perpendicular' }, { A: [2, 1], B: [1, 2] }), false);
  assert.equal(evaluateLabTask({ check: 'area-equals', value: 6 }, { A: [2, 0], B: [0, 3] }), true);
  assert.equal(evaluateLabTask({ check: 'area-equals', value: 6 }, { A: [2, 0], B: [0, 4] }), false);
  assert.equal(evaluateLabTask({ check: 'inconnu' }, { A: [0, 0], B: [0, 0] }), false);
  const progress = labProgress(lab, { A: [2, 1], B: [5, 0] });
  assert.equal(progress.length, lab.tasks.length);
  assert.equal(progress[0].number, 1);
  assert.equal(typeof progress[0].done, 'boolean');
});

test('Laboratoire de méthode : ordre évalué sans ambiguïté', () => {
  const session = byId.get('SX2-FR-01');
  const lab = session.labs[0];
  assert.equal(lab.kind, 'method-order');
  assert.ok(lab.steps.length >= 4);
  const correct = evaluateMethodOrder(lab, lab.solution);
  assert.deepEqual(correct, { correct: lab.steps.length, total: lab.steps.length, complete: true });
  const reversed = [...lab.solution].reverse();
  const wrong = evaluateMethodOrder(lab, reversed);
  assert.equal(wrong.total, lab.steps.length);
  assert.ok(wrong.correct < lab.steps.length);
  assert.equal(wrong.complete, false);
  assert.equal(evaluateMethodOrder(lab, []).correct, 0);
  assert.equal(evaluateMethodOrder(lab, []).complete, false);
});

test('Mode adaptatif : choix par difficulté et arrêt', () => {
  const items = [
    { id: 'a', difficulty: 1, progression: 1 },
    { id: 'b', difficulty: 2, progression: 1 },
    { id: 'c', difficulty: 3, progression: 2 },
  ];
  assert.equal(nextAdaptiveItem(items, [], []).id, 'a');
  const afterSuccess = nextAdaptiveItem(items, ['a'], [
    { id: 'a', difficulty: 1, correct: true },
    { id: 'b', difficulty: 2, correct: true },
  ]);
  assert.equal(afterSuccess.id, 'c');
  const afterFailure = nextAdaptiveItem(items, ['c'], [
    { id: 'b', difficulty: 4, correct: false },
  ]);
  assert.equal(afterFailure.id, 'b');
});

test('Tri et comptage de la bibliothèque', () => {
  const ordered = sortedSessions(index);
  assert.equal(ordered[0].order, 1);
  assert.equal(ordered[ordered.length - 1].order, 10);
  assert.equal(ordered.filter((entry) => entry.subject === 'math')[0].id, 'SX2-MATH-01');
  assert.equal(ordered.length, 100);
});
