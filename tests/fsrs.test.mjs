import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  CARD_STATE,
  DEFAULT_PARAMS,
  createMemory,
  getRetrievability,
  intervalModifier,
  initDifficulty,
  initStability,
  nextIntervalDays,
  nextMemoryState,
  previewRatings,
  retrievability,
  reviewMemory,
} from '../src/arena/core/srs/fsrs.mjs';

const vectors = JSON.parse(
  readFileSync(new URL('./fixtures/fsrs-vectors.json', import.meta.url), 'utf8'),
);

const EPS = 1e-6;
const stateOf = (snap) => String(snap.state).toLowerCase();

function memoryOf(snap) {
  return {
    due: snap.due,
    stability: snap.stability,
    difficulty: snap.difficulty,
    elapsedDays: snap.elapsedDays,
    scheduledDays: snap.scheduledDays,
    reps: snap.reps,
    lapses: snap.lapses,
    learningStep: snap.learningStep,
    state: stateOf(snap),
    lastReview: snap.lastReview,
  };
}

function assertClose(actual, expected, label) {
  if (typeof expected === 'number') {
    assert.ok(
      Math.abs(actual - expected) <= EPS,
      `${label} : attendu ${expected}, obtenu ${actual}`,
    );
  } else {
    assert.equal(actual, expected, label);
  }
}

function assertMemory(actual, expected, label) {
  assert.equal(actual.state, expected.state, `${label} · state`);
  assertClose(actual.stability, expected.stability, `${label} · stability`);
  assertClose(actual.difficulty, expected.difficulty, `${label} · difficulty`);
  assert.equal(actual.elapsedDays, expected.elapsedDays, `${label} · elapsedDays`);
  assert.equal(actual.scheduledDays, expected.scheduledDays, `${label} · scheduledDays`);
  assert.equal(actual.learningStep, expected.learningStep, `${label} · learningStep`);
  assert.equal(actual.reps, expected.reps, `${label} · reps`);
  assert.equal(actual.lapses, expected.lapses, `${label} · lapses`);
  assert.equal(actual.due, expected.due, `${label} · due`);
  assert.equal(actual.lastReview, expected.lastReview, `${label} · lastReview`);
}

test('FSRS : le moteur reproduit les 20 vecteurs de référence ts-fsrs (FSRS-6.0)', () => {
  let memory = createMemory(vectors.t0);
  vectors.steps.forEach((step, index) => {
    const label = `étape ${index + 1} (note ${step.rating})`;
    const before = memoryOf(step.before);
    assertMemory(memory, before, `${label} · avant`);
    const { memory: next, log } = reviewMemory(memory, step.at, step.rating);
    assertMemory(next, memoryOf(step.after), `${label} · après`);
    // Journal de revue : l'état et la stabilité consignés sont l'état AVANT note.
    assert.equal(log.rating, step.rating, `${label} · log.rating`);
    assert.equal(log.state, String(step.log.state).toLowerCase(), `${label} · log.state`);
    assert.equal(log.due, step.log.due, `${label} · log.due`);
    assertClose(log.stability, step.log.stability, `${label} · log.stability`);
    assertClose(log.difficulty, step.log.difficulty, `${label} · log.difficulty`);
    assert.equal(log.elapsedDays, step.log.elapsedDays, `${label} · log.elapsedDays`);
    assert.equal(log.lastElapsedDays, step.log.lastElapsedDays, `${label} · log.lastElapsedDays`);
    assert.equal(log.scheduledDays, step.log.scheduledDays, `${label} · log.scheduledDays`);
    assert.equal(log.learningStep, step.log.learningStep, `${label} · log.learningStep`);
    assert.equal(log.review, step.log.review, `${label} · log.review`);
    assertClose(
      getRetrievability(next, step.at),
      step.retrievabilityAfter,
      `${label} · rappel`,
    );
    memory = next;
  });
});

test('FSRS : aperçu des quatre notes identique à la référence (nouvelle et en révision)', () => {
  for (const grade of [1, 2, 3, 4]) {
    const fresh = previewRatings(createMemory(vectors.t0), vectors.t0)[grade];
    assertMemory(
      fresh.memory,
      memoryOf(vectors.previewNew[String(grade)].after),
      `aperçu neuf · note ${grade}`,
    );
    const midStep = vectors.steps[13];
    const mid = previewRatings(memoryOf(midStep.after), midStep.at + 4 * 86_400_000)[grade];
    assertMemory(
      mid.memory,
      memoryOf(vectors.previewMid[String(grade)].after),
      `aperçu révision · note ${grade}`,
    );
  }
});

test('FSRS : propriétés mathématiques de la courbe et des intervalles', () => {
  const r = retrievability(10, 10);
  // R(S) = 0,90 exactement (rétention demandée par défaut).
  assert.ok(Math.abs(r - 0.9) < 1e-6, `R(S) vaut ${r}`);
  assert.equal(retrievability(10, 0), 1);
  // Décroissance strictement décroissante en t.
  let previous = 1;
  for (const t of [1, 2, 5, 10, 20]) {
    const value = retrievability(10, t);
    assert.ok(value < previous, `R(${t}) doit diminuer`);
    previous = value;
  }
  // Intervalle à rétention 0,90 ≈ stabilité.
  assert.ok(Math.abs(intervalModifier() - 1) < 1e-6);
  assert.equal(nextIntervalDays(10), 10);
  assert.equal(nextIntervalDays(0.4), 1, 'intervalle minimum 1 jour');
  assert.equal(nextIntervalDays(999999), DEFAULT_PARAMS.maximumInterval, 'plafond');
  // Monotonie : plus la stabilité est grande, plus l'intervalle est grand.
  let last = 0;
  for (const s of [1, 2, 5, 15, 60, 400]) {
    const ivl = nextIntervalDays(s);
    assert.ok(ivl >= last, `intervalle monotone pour S=${s}`);
    last = ivl;
  }
});

test('FSRS : première note = initialisation documentée S₀ et D₀', () => {
  assert.equal(initStability(1), DEFAULT_PARAMS.w[0]);
  assert.equal(initStability(4), DEFAULT_PARAMS.w[3]);
  // D₀(1) = w₄ − e⁰ + 1 = w₄
  assert.ok(Math.abs(initDifficulty(1) - DEFAULT_PARAMS.w[4]) < 1e-8);
  for (const grade of [1, 2, 3, 4]) {
    const state = nextMemoryState({ difficulty: 0, stability: 0 }, 0, grade);
    assert.ok(state.stability >= 0.1, 'stabilité minimale 0,1');
    assert.ok(state.difficulty >= 1 && state.difficulty <= 10, 'difficulté bornée 1–10');
  }
});

test('FSRS : déterminisme et indépendance des paramètres par défaut', () => {
  let memory = createMemory(vectors.t0);
  const run = () => {
    let m = createMemory(vectors.t0);
    for (const step of vectors.steps) m = reviewMemory(m, step.at, step.rating).memory;
    return m;
  };
  memory = run();
  const again = run();
  assert.deepEqual(memory, again, 'deux exécutions identiques → états identiques');
  assert.deepEqual(DEFAULT_PARAMS.w, [...DEFAULT_PARAMS.w], 'poids figés');
  // Les paramètres par défaut ne sont jamais mutés par le moteur.
  const snapshot = JSON.stringify(DEFAULT_PARAMS);
  reviewMemory(createMemory(vectors.t0), vectors.t0, 4);
  assert.equal(JSON.stringify(DEFAULT_PARAMS), snapshot);
});

test('FSRS : cas limites — notes invalides, états invalides, rappel des neuves', () => {
  assert.throws(() => reviewMemory(createMemory(0), 0, 0), RangeError);
  assert.throws(() => reviewMemory(createMemory(0), 0, 5), RangeError);
  assert.throws(() => reviewMemory(createMemory(0), 0, 1.5), RangeError);
  assert.throws(
    () => nextMemoryState({ difficulty: 0.2, stability: 1 }, 0, 3),
    RangeError,
  );
  assert.throws(() => retrievability(10, 10, { ...DEFAULT_PARAMS, w: [1, 2] }), RangeError);
  assert.equal(getRetrievability(createMemory(vectors.t0), vectors.t0), 0);
  // Retour arrière mécanique : rejeu du même état + note → même résultat.
  const base = memoryOf(vectors.steps[6].after);
  const a = reviewMemory(base, vectors.steps[6].at + 86_400_000, 3);
  const b = reviewMemory(base, vectors.steps[6].at + 86_400_000, 3);
  assert.deepEqual(a, b);
});

test('FSRS : un oubli (note 1) en révision réduit la stabilité et incrémente les lapses', () => {
  const step = vectors.steps.find((s) => s.before.state === 'Review' && s.rating === 1);
  assert.ok(step, 'le scénario contient un oubli en révision');
  const { memory } = reviewMemory(memoryOf(step.before), step.at, 1);
  assert.equal(memory.state, CARD_STATE.RELEARNING);
  assert.equal(memory.lapses, step.before.lapses + 1);
  assert.ok(
    memory.scheduledDays <= step.before.scheduledDays,
    'un oubli ne peut pas allonger l’échéance',
  );
  // L’échéance tombe dans l’étape de réapprentissage (minutes), pas des jours.
  assert.equal(memory.scheduledDays, 0);
  assert.ok(memory.due - step.at === 10 * 60_000, 'réapprentissage à 10 minutes');
});
