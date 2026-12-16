/**
 * Tests d’intégration du service Mémoire (FSRS) contre le vrai stockage
 * local : import des paquets, file du jour, revue + journal + événements,
 * ponts Mastery / Brain / Mistakes, historique, prévision, difficulté.
 *
 * Environnement Node : IndexedDB simulé (fake-indexeddb), raccourcis
 * `window` / `document` minimaux, résolution TypeScript assurée par
 * `tests/helpers/register-ts.mjs` (voir le script `npm test`).
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import 'fake-indexeddb/auto';

/* ---------- raccourcis navigateur (avant tout import applicatif) ---------- */
globalThis.window = globalThis;
globalThis.document = {
  addEventListener() {},
  removeEventListener() {},
  createElement() {
    return { style: {}, setAttribute() {}, appendChild() {}, addEventListener() {} };
  },
};
globalThis.localStorage = { getItem() { return null; }, setItem() {}, removeItem() {} };
globalThis.sessionStorage = { getItem() { return null; }, setItem() {}, removeItem() {} };

/* ---------- imports applicatifs (TypeScript via le helper) ---------- */
const srs = await import('../src/arena/core/services/srsService.ts');
const flashcards = await import('../src/arena/core/services/flashcardService.ts');
const { store } = await import('../src/legacy/core/store.js');
const { TABLE_NAMES, getDB } = await import('../src/arena/core/database/db.ts');
const { on } = await import('../src/arena/core/events/bus.ts');

/* Espace de travail minimal, comme après bootstrap (tables vides). */
store.state.studentOS = {
  version: 2,
  installedAt: Date.now(),
  tables: Object.fromEntries(TABLE_NAMES.map((name) => [name, []])),
};

const db = () => getDB();

test('Service : import idempotent des 100 cartes embarquées (12 paquets)', async () => {
  const first = await srs.importBuiltinPacks();
  assert.equal(first.imported, 100);
  assert.equal(first.decks, 12);
  assert.deepEqual(first.invalid, []);

  const second = await srs.importBuiltinPacks();
  assert.equal(second.imported, 0, 'deuxième import : rien à ajouter');
  assert.equal(second.skipped, 100);
  assert.equal((await db().flashcards.toArray()).length, 100);
  assert.equal((await db().decks.toArray()).length, 12);
});

test('Service : file du jour — quota de neuves, estimation, échéances', async () => {
  const queue = await srs.getReviewQueue({});
  assert.equal(queue.counts.new, 100, 'toutes les cartes sont neuves');
  assert.equal(queue.counts.newTaken, 20, 'quota journalier de20 neuves');
  assert.equal(queue.items.length, 20);
  assert.ok(queue.estimatedMinutes >= 1);
  assert.equal(queue.due.total, 100, 'échéances : les100 cartes sont dues');
});

test('Service : une note FSRS met à jour la carte, journalise et émet l’événement', async () => {
  const queue = await srs.getReviewQueue({});
  const card = queue.items[0];
  const seen = [];
  const off = on('flashcard:reviewed', (payload) => seen.push(payload));

  const result = await srs.reviewCardFsrs(card.id, 3, { source: 'test' });
  off();

  // Journal : capture d’état AVANT la note.
  assert.equal(result.log.rating, 3);
  assert.equal(result.log.state, 'new');
  assert.equal(result.card.srs.state, 'learning');
  assert.equal(result.card.reps, 1);
  assert.ok(result.card.due > Date.now(), 'échéance future');
  assert.equal(result.label.label, 'Bien');

  const logs = await db().cardReviews.toArray();
  assert.equal(logs.length, 1);
  assert.equal(logs[0].cardId, card.id);
  assert.equal(logs[0].source, 'test');
  assert.equal(typeof logs[0].stability, 'number');

  assert.equal(seen.length, 1);
  assert.equal(seen[0].cardId, card.id);
  assert.equal(seen[0].grade, 3);
  assert.equal(seen[0].state, 'new');
  assert.equal(seen[0].intervalDays, 0);
});

test('Service : notes invalides et carte inconnue refusées ; ancien API conservé', async () => {
  await assert.rejects(() => srs.reviewCardFsrs('fc-inexistant', 3), /introuvable/i);
  await assert.rejects(() => srs.reviewCardFsrs('fc-inexistant', 5), RangeError);
  await assert.rejects(() => srs.reviewCardFsrs('fc-inexistant', 0), RangeError);

  // Ancienne signature : introuvable → null, note invalide → RangeError propagé.
  assert.equal(await flashcards.reviewCard('fc-inexistant', 3), null);
  await assert.rejects(() => flashcards.reviewCard('fc-inexistant', 9), RangeError);
});

test('Service : historique, prévision14 jours, difficultés et aperçu', async () => {
  const summary = await srs.reviewHistory({});
  assert.equal(summary.total, 1);
  assert.equal(summary.byRating[3], 1);
  assert.equal(summary.retention, null, 'rétention ignorée sur carte neuve');
  assert.equal(summary.distinctDays, 1);

  const forecast = await srs.reviewForecast(14);
  assert.equal(forecast.length, 14);
  assert.equal(forecast[0].isToday, true);
  assert.ok(forecast[0].count >= 90, 'les cartes neuves arrivent à échéance aujourd’hui');

  const difficulty = await srs.reviewDifficulty({});
  assert.ok(difficulty.stats.reviewed >= 1);
  assert.equal(typeof difficulty.stats.avgDifficulty, 'number');

  const overview = await srs.deckOverview();
  assert.equal(overview.length, 12);
  assert.ok(overview.every((row) => row.deck.name && row.total > 0));

  // Aperçu des quatre notes : délais strictement croissants.
  const [card] = await db().flashcards.toArray();
  const preview = srs.previewForCard(card);
  const delays = [1, 2, 3, 4].map((grade) => preview[grade].delayMs);
  assert.ok(delays.every((value) => value >= 0));
  assert.ok(delays[0] < delays[1] && delays[1] < delays[2] && delays[2] < delays[3], String(delays));
});

test('Service : ponts Brain et Mastery (attachement idempotent + tentative)', async () => {
  const concept = {
    id: 'c-srs-test',
    subjectId: 'math',
    chapterId: null,
    title: 'Notion test SRS',
    description: '',
    prerequisiteIds: [],
    resources: [],
    position: { x: 0, y: 0 },
    createdAt: Date.now(),
    updatedAt: Date.now(),
  };
  await db().concepts.put(concept);

  const [card] = await db().flashcards.toArray();
  assert.equal(await srs.attachCardToConcept(card.id, concept.id), true);
  assert.equal(await srs.attachCardToConcept(card.id, concept.id), true, 'idempotent');
  const linked = await srs.cardsForConcept(concept.id);
  assert.equal(linked.length, 1);
  const stored = await db().concepts.get(concept.id);
  assert.ok(stored.resources.some((r) => r.type === 'flashcard' && r.refId === card.id));

  // La revue alimente Mastery : tentative nominative fc:<id>.
  await srs.reviewCardFsrs(card.id, 4, { source: 'test' });
  const attempts = await db().attempts.toArray();
  assert.equal(attempts.length, 1);
  assert.equal(attempts[0].exerciseId, `fc:${card.id}`);
  assert.equal(attempts[0].correct, true);
  const mastery = await db().mastery.get(concept.id);
  assert.ok(mastery && mastery.attempts >= 1, 'score de maîtrise recalculé');

  assert.equal(await srs.detachCardFromConcept(card.id), true);
  const detached = await db().concepts.get(concept.id);
  assert.ok(!detached.resources.some((r) => r.refId === card.id));
});

test('Service : carte créée depuis une erreur → revue transmise à Mistakes', async () => {
  const mistake = {
    id: 'm-srs-test',
    subjectId: 'math',
    chapterId: null,
    title: 'Erreur de signe',
    prompt: 'Calculer -3 × -4.',
    correctAnswer: '12',
    explanation: 'Produit de deux nombres négatifs positif.',
    category: 'procedure',
    givenAnswer: '-12',
    correctAnswerSeen: true,
    status: 'a-revoir',
    consecutiveSuccess: 0,
    reviews: [],
    nextReviewAt: 0,
    createdAt: Date.now(),
    updatedAt: Date.now(),
  };
  await db().mistakes.put(mistake);

  const card = await flashcards.createCardFromMistake(mistake);
  assert.equal(card.mistakeId, mistake.id);
  assert.equal(card.origin, 'erreur');
  assert.ok(card.fingerprint);

  await srs.reviewCardFsrs(card.id, 1, { source: 'test' });
  const updated = await db().mistakes.get(mistake.id);
  assert.equal(updated.reviews.length, 1);
  assert.equal(updated.reviews[0].outcome, 'echoue');
  assert.match(updated.reviews[0].note, /Flashcard 1\/4/);
  assert.equal(updated.status, 'a-revoir');

  await srs.reviewCardFsrs(card.id, 3, { source: 'test' });
  const after = await db().mistakes.get(mistake.id);
  assert.equal(after.reviews.length, 2);
  assert.equal(after.consecutiveSuccess, 1);
  assert.equal(after.status, 'en-progression');
});

test('Service : suspension hors file et remise à zéro vers l’état neuve', async () => {
  const [card] = await db().flashcards.toArray();
  const suspended = await srs.setCardSuspended(card.id, true);
  assert.equal(suspended.suspended, true);
  const queue = await srs.getReviewQueue({});
  assert.equal(queue.counts.suspended, 1);
  assert.ok(!queue.items.some((item) => item.id === card.id));

  await srs.setCardSuspended(card.id, false);
  const reset = await srs.resetCard(card.id);
  assert.equal(reset.srs, undefined, 'mémoire FSRS effacée');
  assert.equal(reset.reps, 0);
  assert.equal(reset.lapses, 0);
  assert.ok(reset.due <= Date.now(), 'échéance immédiate après remise à zéro');
  assert.ok(!reset.suspended, 'carte réactivée');
});
