import test from 'node:test';
import assert from 'node:assert/strict';
import {
  applyReview,
  buildQueue,
  cardRetrievability,
  difficultyReport,
  dueCounts,
  estimateSessionMinutes,
  forecastDue,
  formatDelay,
  historySummary,
  localDayKey,
  memoryOfCard,
  previewCard,
} from '../src/arena/core/srs/scheduler.mjs';

const DAY = 86_400_000;
const MIN = 60_000;
const T0 = Date.UTC(2026, 0, 5, 20, 0, 0); // lundi 5 janvier 2026, 10:00 locales (Tahiti)

function card(id, over = {}) {
  return {
    id,
    deckId: 'deck-test',
    front: `Recto ${id}`,
    back: `Verso ${id}`,
    createdAt: T0 - 3 * DAY,
    due: T0 - DAY,
    intervalDays: 0,
    ease: 2.4,
    reps: 0,
    lapses: 0,
    tags: [],
    ...over,
  };
}

test('Planificateur : première note = apprentissage, échéance à 10 minutes, journal complet', () => {
  const { card: updated, log } = applyReview(card('c1'), 3, T0);
  assert.equal(updated.due, T0 + 10 * MIN, 'étape « Bien » suivante à 10 minutes');
  assert.equal(updated.intervalDays, 0, 'aucun intervalle de jour pendant l’apprentissage');
  assert.equal(updated.reps, 1);
  assert.equal(updated.srs.state, 'learning');
  assert.equal(updated.srs.stability, 2.3065, 'S₀(Bien) = w₂');
  assert.deepEqual(
    { at: log.at, rating: log.rating, state: log.state, intervalDays: log.intervalDays, dueAfter: log.dueAfter },
    { at: T0, rating: 3, state: 'new', intervalDays: 0, dueAfter: T0 + 10 * MIN },
  );
  assert.equal(log.retrievability, null, 'pas de rappel pour une carte neuve');
});

test('Planificateur : revue planifiée → intervalle en jours, oubli → réapprentissage', () => {
  let current = card('c2', { due: T0 });
  // Deux notes « Bien » espacées pour sortir de l’apprentissage.
  current = applyReview(current, 3, T0).card;
  current = applyReview(current, 3, T0 + 10 * MIN).card;
  assert.equal(current.srs.state, 'review');
  assert.ok(current.srs.scheduledDays >= 1, 'intervalle positif après graduation');
  // Revue oubliée (note 1) à l’échéance.
  const dueAt = current.due;
  const { card: after, log } = applyReview(current, 1, dueAt);
  assert.equal(after.srs.state, 'relearning');
  assert.equal(after.lapses, 1, 'lapse incrémenté');
  assert.equal(after.due, dueAt + 10 * MIN, 'réapprentissage à 10 minutes');
  assert.equal(log.state, 'review', 'état consigné = état avant la note');
  assert.equal(log.rating, 1);
  assert.ok(log.retrievability > 0 && log.retrievability <= 1);
  // Deuxième passage : le journal est conservable et stable.
  assert.equal(applyReview(after, 3, after.due).log.state, 'relearning');
});

test('Planificateur : file du jour — ordre, quotas et suspensions', () => {
  const learning = card('l1', { due: T0 - 5 * MIN });
  const learningMem = { state: 'learning', stability: 1, difficulty: 3, elapsedDays: 0, scheduledDays: 0, reps: 1, lapses: 0, learningStep: 0, lastReview: T0 - 5 * MIN, due: T0 - 5 * MIN };
  const learningCard = { ...learning, srs: learningMem };
  const reviewSrs = (due, scheduledDays) => ({
    state: 'review', stability: scheduledDays, difficulty: 5, elapsedDays: 1,
    scheduledDays, reps: 4, lapses: 0, learningStep: 0, lastReview: due - scheduledDays * DAY, due,
  });
  const reviewOld = card('r1', { due: T0 - 2 * DAY, srs: reviewSrs(T0 - 2 * DAY, 5) });
  const reviewNew = card('r2', { due: T0 - 1 * DAY, srs: reviewSrs(T0 - 1 * DAY, 4) });
  const fresh1 = card('n1', { due: T0 - 3 * DAY, createdAt: T0 - 3 * DAY });
  const fresh2 = card('n2', { due: T0 - 3 * DAY, createdAt: T0 - 2 * DAY });
  const fresh3 = card('n3', { due: T0 - 3 * DAY, createdAt: T0 - 1 * DAY });
  const suspended = card('s1', { suspended: true });
  const ahead = card('a1', { due: T0 + 5 * DAY });

  const queue = buildQueue([learningCard, reviewOld, reviewNew, fresh1, fresh2, fresh3, suspended, ahead], {
    now: T0,
    newPerDay: 2,
  });
  assert.deepEqual(
    queue.items.map((c) => c.id),
    ['l1', 'r1', 'r2', 'n1', 'n2'],
    'ordre : apprentissage, révisions (plus anciennes), neuves (plus anciennes)',
  );
  assert.deepEqual(queue.counts, {
    learning: 1, review: 2, new: 3, newTaken: 2, newCapped: 1, reviewCapped: 0, suspended: 1, total: 5,
  });
  assert.ok(queue.estimatedMinutes >= 1);

  // Quota déjà consommé dans les journaux du jour.
  const logs = [
    { at: T0 - 2 * MIN, state: 'new', rating: 3 },
    { at: T0 - 1 * MIN, state: 'new', rating: 4 },
    { at: T0 - 3 * MIN, state: 'review', rating: 3 },
  ];
  const queue2 = buildQueue([fresh1, fresh2, fresh3], { now: T0, newPerDay: 2, logs });
  assert.equal(queue2.counts.newTaken, 0, 'quota journalier déjà atteint');
  assert.equal(queue2.items.length, 0);

  // Plafond de révisions.
  const many = Array.from({ length: 10 }, (_, i) =>
    card(`rv${i}`, { due: T0 - (i + 1) * DAY, srs: reviewSrs(T0 - (i + 1) * DAY, 3) }),
  );
  const queue3 = buildQueue(many, { now: T0, maxReviews: 4 });
  assert.equal(queue3.counts.reviewCapped, 6);
  assert.equal(queue3.items.length, 4);
});

test('Planificateur : compteurs d’échéances cohérents avec la file', () => {
  const cards = [
    card('x1', { due: T0 - DAY }),
    card('x2', { due: T0 + DAY }),
    card('x3', { suspended: true, due: T0 - DAY }),
  ];
  const counts = dueCounts(cards, T0);
  assert.equal(counts.total, 1);
  assert.equal(counts.ahead, 1);
  assert.equal(counts.suspended, 1);
  const queue = buildQueue(cards, { now: T0 });
  assert.equal(queue.counts.total, counts.total);
  assert.equal(estimateSessionMinutes({ total: 0, review: 0, learning: 0, newTaken: 0 }), 0);
});

test('Historique : rétention sur cartes apprises seulement, lapses, série de jours', () => {
  const logs = [
    { at: T0 - 4 * DAY, state: 'new', rating: 3 },
    { at: T0 - 3 * DAY, state: 'learning', rating: 3 },
    { at: T0 - 2 * DAY, state: 'review', rating: 3 },
    { at: T0 - 1 * DAY, state: 'review', rating: 1 },
    { at: T0 - 1 * DAY + 10 * MIN, state: 'relearning', rating: 3 },
    { at: T0, state: 'review', rating: 4 },
    { at: T0, state: 'review', rating: 2 },
  ];
  const summary = historySummary(logs, T0);
  assert.equal(summary.total, 7);
  assert.equal(summary.reviewLogs, 4, 'seules les revues planifiées comptent pour la rétention');
  assert.equal(summary.reviewCorrect, 2, 'notes 3 et 4 réussies');
  assert.ok(Math.abs(summary.retention - 0.5) < 1e-9);
  assert.equal(summary.lapses, 1);
  assert.equal(summary.byRating[4], 1);
  assert.equal(summary.byState.review, 4);
  assert.equal(summary.distinctDays, 5);
  assert.equal(summary.streakDays, 5, 'cinq jours consécutifs avec au moins une réponse');
  assert.ok(summary.lastAt === T0);
  // Sans échantillon : rétention null, jamais 0 (« non évalué » ≠ 0).
  assert.equal(historySummary([], T0).retention, null);
  // Rétention ne mélange pas les cartes neuves.
  assert.equal(historySummary([{ at: T0, state: 'new', rating: 4 }], T0).retention, null);
});

test('Prévision : échéances par jour local, aujourd’hui inclus', () => {
  const cards = [
    card('f1', { due: T0 }), // aujourd’hui
    card('f2', { due: T0 + DAY }),
    card('f3', { due: T0 + 3 * DAY }),
    card('f4', { due: T0 + 30 * DAY }), // hors fenêtre
    card('f5', { due: T0 - 2 * DAY, suspended: true }), // suspendue : ignorée
  ];
  const buckets = forecastDue(cards, { now: T0, days: 7 });
  assert.equal(buckets.length, 7);
  assert.equal(buckets[0].isToday, true);
  assert.equal(buckets[0].count, 1);
  assert.equal(buckets[1].count, 1);
  assert.equal(buckets[2].count, 0);
  assert.equal(buckets[3].count, 1);
  assert.equal(buckets.reduce((sum, b) => sum + b.count, 0), 3);
  assert.equal(localDayKey(T0), '2026-01-05');
});

test('Difficultés : leechs, cartes fragiles et cartes mûres', () => {
  const leech = card('bad1', { lapses: 4, srs: { state: 'review', stability: 1.2, difficulty: 8.4, elapsedDays: 2, scheduledDays: 1, reps: 9, lapses: 4, learningStep: 0, lastReview: T0 - DAY, due: T0 } });
  const fragile = card('frag', { srs: { state: 'review', stability: 1.5, difficulty: 7.5, elapsedDays: 2, scheduledDays: 1, reps: 5, lapses: 1, learningStep: 0, lastReview: T0 - DAY, due: T0 } });
  const mature = card('ok1', { lapses: 0, srs: { state: 'review', stability: 34, difficulty: 4, elapsedDays: 30, scheduledDays: 34, reps: 12, lapses: 0, learningStep: 0, lastReview: T0 - 30 * DAY, due: T0 + 4 * DAY } });
  const fresh = card('new1', { due: T0 });
  const report = difficultyReport([leech, fragile, mature, fresh], { lapseThreshold: 3 });
  assert.deepEqual(report.leeches.map((c) => c.id), ['bad1']);
  assert.equal(report.leeches[0].lapses, 4);
  assert.deepEqual(report.fragile.map((c) => c.id), ['frag']);
  assert.equal(report.mature.length, 1);
  assert.equal(report.stats.reviewed, 3, 'les cartes neuves ne sont pas notées');
  assert.ok(report.stats.avgDifficulty > 4 && report.stats.avgDifficulty < 8);
});

test('Affichage : délais en français et rappel estimé', () => {
  assert.equal(formatDelay(T0, T0 + 5 * MIN), 'dans 5 min');
  assert.equal(formatDelay(T0, T0 + 90 * MIN), 'dans 2 h');
  assert.equal(formatDelay(T0, T0 + DAY), 'demain');
  assert.equal(formatDelay(T0, T0 + 5 * DAY), 'dans 5 jours');
  assert.equal(formatDelay(T0, T0), 'à l’instant');
  assert.equal(cardRetrievability(card('nr', { due: T0 }), T0), null, 'carte neuve : rappel non défini');
});

test('Migration : une carte SM-2 sans état FSRS garde son niveau (intervalle → stabilité)', () => {
  const legacy = card('legacy', { intervalDays: 12, ease: 2.6, reps: 7, lapses: 2, due: T0 - DAY });
  const memory = memoryOfCard(legacy, T0);
  assert.equal(memory.state, 'review', 'carte déjà apprise → en révision, pas remise à zéro');
  assert.equal(memory.stability, 12, 'intervalle SM-2 converti en stabilité FSRS (IM ≈ 1)');
  assert.equal(memory.lapses, 2, 'historique d’oublis conservé');
  const { card: updated } = applyReview(legacy, 3, T0);
  assert.equal(updated.srs.state, 'review');
  assert.equal(updated.reps, 8, 'compteur de révisions incrémenté');
  assert.equal(updated.ease, 2.6, 'champ historique conservé tel quel');
  assert.ok(updated.due > T0);
  assert.ok(updated.intervalDays >= 1);
  // Une carte neuve (jamais révisée) reste neuve.
  assert.equal(memoryOfCard(card('brand-new'), T0).state, 'new');
});

test('Aperçu : les quatre boutons proposent des délais croissants', () => {
  let current = card('prev', { due: T0 });
  current = applyReview(current, 3, T0).card;
  current = applyReview(current, 3, T0 + 10 * MIN).card;
  const preview = previewCard(memoryOfCard(current), current.due);
  assert.ok(preview[1].due <= preview[2].due, 'À revoir ≤ Difficile');
  assert.ok(preview[2].due <= preview[3].due, 'Difficile ≤ Bien');
  assert.ok(preview[3].due <= preview[4].due, 'Bien ≤ Facile');
  for (const grade of [1, 2, 3, 4]) {
    assert.ok(preview[grade].due >= current.due, `note ${grade} : échéance future`);
    assert.ok(preview[grade].delayMs >= 0);
  }
});
