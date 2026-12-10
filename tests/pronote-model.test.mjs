import test from 'node:test';
import assert from 'node:assert/strict';
import { mergeSnapshot, clearImported, namespaceFor, sanitizeSnapshot, lessonsForDate, datedLessons, subjectId, tahitiDate } from '../src/pronote/model.mjs';

function snapshot(overrides = {}) {
  return { schema: 1, source: 'pronote', mode: 'school', accountKey: 'student-pseudonym', instance: 'https://9840394f.index-education.net/pronote/', timezone: 'Pacific/Tahiti', syncedAt: '2026-12-06T20:00:00Z',
    window: { start: '2026-12-01', end: '2026-12-31' }, periods: [],
    lessons: [{ id: 'session-a-1', subject: 'Mathématiques', start: '2026-12-07T07:15:00-10:00', end: '2026-12-07T09:05:00-10:00', room: 'D24 V', groups: [], canceled: false }],
    homework: [{ id: 'session-a-2', subject: 'Français', date: '2026-12-08', description: 'Lire l’œuvre\nPuis répondre aux questions.', done: false }],
    grades: [{ id: 'session-a-3', subject: 'SVT', date: '2026-12-04', title: 'La cellule', value: 15, valueLabel: '15', outOf: 20, coefficient: 2, periodId: 'T1' }], evaluations: [], warnings: [], ...overrides };
}
const initial = () => ({ settings: { timetablePeriod: 'Q2' }, timetable: [{ id: 'manual-q1', period: 'Q1', day: 1, start: 435, end: 490 }, { id: 'manual-q2', period: 'Q2', day: 1, start: 435, end: 490 }], events: [{ id: 'manual-event', title: 'Personnel', done: false }], notes: [{ id: 'manual-note', value: 12, bareme: 20, coef: 1 }] });

test('PRONOTE merge is pure, adds normalized data and preserves manual Q1/Q2 timetable', () => {
  const state = initial(), before = structuredClone(state), result = mergeSnapshot(state, snapshot());
  assert.deepEqual(state, before); assert.equal(result.state.timetable, state.timetable); assert.equal(result.state.settings, state.settings);
  assert.equal(result.addedHomework, 1); assert.equal(result.addedGrades, 1); assert.equal(result.firstSync, true);
  assert.equal(result.state.notes[1].subject, 'svt'); assert.equal(result.state.notes[1].coef, 2); assert.equal(result.state.notes[0].id, 'manual-note');
  assert.equal(result.state.events[1].subject, 'fr'); assert.equal(result.state.pronote.lessons.length, 1);
});

test('Session ID rotation, repeated snapshot and input order do not duplicate records', () => {
  const first = mergeSnapshot(initial(), snapshot());
  const changed = snapshot(); for (const kind of ['lessons', 'homework', 'grades']) changed[kind] = changed[kind].map(r => ({ ...r, id: 'new-session-id' }));
  const next = mergeSnapshot(first.state, changed);
  assert.equal(next.addedHomework, 0); assert.equal(next.addedGrades, 0); assert.equal(next.firstSync, false);
  assert.equal(next.state.events.length, 2); assert.equal(next.state.notes.length, 2);
  assert.equal(next.state.pronote.lessons[0].id, first.state.pronote.lessons[0].id);
});

test('Identity preserves mathematical operators instead of collapsing different assignments', () => {
  const data = snapshot({ homework: [
    { subject: 'Mathématiques', date: '2026-12-08', description: 'Calculer x+1' },
    { subject: 'Mathématiques', date: '2026-12-08', description: 'Calculer x−1' },
  ] });
  const result = mergeSnapshot(initial(), data); assert.equal(result.addedHomework, 2); assert.equal(result.state.events.length, 3);
});

test('Local completion and lesson linkage survive source refresh; untouched completion follows source', () => {
  const result = mergeSnapshot(initial(), snapshot()), id = result.state.events[1].id;
  result.state.events[1].done = true; result.state.events[1].lessonId = 'fr-poetry'; result.state.events[1].notes = 'Ma note personnelle';
  result.state.notes[1].lessonId = 'svt-cell';
  const next = mergeSnapshot(result.state, snapshot());
  assert.equal(next.state.events.find(e => e.id === id).done, true); assert.equal(next.state.events[1].lessonId, 'fr-poetry');
  assert.equal(next.state.events[1].notes, 'Ma note personnelle'); assert.equal(next.state.notes[1].lessonId, 'svt-cell');
  const clean = mergeSnapshot(initial(), snapshot()).state, done = snapshot(); done.homework[0].done = true;
  assert.equal(mergeSnapshot(clean, done).state.events[1].done, true);
});

test('Grade correction updates existing note; missing/non-numeric/optional values never become zero', () => {
  const first = mergeSnapshot(initial(), snapshot()), corrected = snapshot(); corrected.grades[0].value = 17;
  const next = mergeSnapshot(first.state, corrected); assert.equal(next.addedGrades, 0); assert.equal(next.state.notes[1].value, 17);
  corrected.grades[0].value = null; corrected.grades[0].valueLabel = 'Absent';
  const absent = mergeSnapshot(next.state, corrected); assert.equal(absent.state.notes.length, 1); assert.equal(absent.state.pronote.grades[0].valueLabel, 'Absent');
  const optional = snapshot(); optional.grades[0].isOptional = true;
  assert.equal(mergeSnapshot(initial(), optional).state.notes.length, 1);
});

test('Distinct same-day grades survive while exact duplicate rows collapse', () => {
  const data = snapshot(); data.grades.push({ ...data.grades[0], id: 'other-grade', value: 18 }, { ...data.grades[0], id: 'duplicate' });
  const first = mergeSnapshot(initial(), data); assert.equal(first.addedGrades, 2); assert.equal(first.state.notes.length, 3);
  const again = mergeSnapshot(first.state, { ...data, grades: [...data.grades].reverse() }); assert.equal(again.addedGrades, 0); assert.equal(again.state.notes.length, 3);
});

test('Complete source periods reconcile removed grades without touching manual notes or other periods', () => {
  const data = snapshot({ periods: [{ id: 'T1', name: 'Trimestre 1' }] });
  const state = mergeSnapshot(initial(), data).state;
  state.pronote.grades.push({ ...state.pronote.grades[0], id: 'older-period', periodId: 'T0' });
  state.notes.push({ ...state.notes[1], id: 'older-period', periodId: 'T0' });
  const result = mergeSnapshot(state, { ...data, grades: [] }).state;
  assert.deepEqual(result.notes.map(r => r.id), ['manual-note', 'older-period']); assert.deepEqual(result.pronote.grades.map(r => r.id), ['older-period']);
});

test('Incomplete period reads retain cached grades and evaluations independently', () => {
  const data = snapshot({ periods: [{ id: 'T1', name: 'Trimestre 1' }], evaluations: [
    { id: 'volatile-skill', subject: 'SVT', date: '2026-12-04', title: 'Argumenter', periodId: 'T1', acquisitions: [{ name: 'Raisonner', level: 'Maîtrise satisfaisante', value: 3 }] },
  ] });
  const state = mergeSnapshot(initial(), data).state;
  const empty = { ...data, grades: [], evaluations: [] };
  const neither = mergeSnapshot(state, { ...empty, periods: [{ id: 'T1', gradesComplete: false, evaluationsComplete: false }] }).state;
  assert.equal(neither.notes.length, 2); assert.equal(neither.pronote.grades.length, 1); assert.equal(neither.pronote.evaluations.length, 1);
  assert.equal(neither.pronote.snapshot.periods[0].gradesComplete, false); assert.equal(neither.pronote.snapshot.periods[0].evaluationsComplete, false);
  const gradesOnly = mergeSnapshot(state, { ...empty, periods: [{ id: 'T1', gradesComplete: true, evaluationsComplete: false }] }).state;
  assert.equal(gradesOnly.notes.length, 1); assert.equal(gradesOnly.pronote.grades.length, 0); assert.equal(gradesOnly.pronote.evaluations.length, 1);
  const evaluationsOnly = mergeSnapshot(state, { ...empty, periods: [{ id: 'T1', gradesComplete: false, evaluationsComplete: true }] }).state;
  assert.equal(evaluationsOnly.notes.length, 2); assert.equal(evaluationsOnly.pronote.grades.length, 1); assert.equal(evaluationsOnly.pronote.evaluations.length, 0);
});

test('Evaluation allowlist preserves description/coefficient while discarding credentials', () => {
  const data = snapshot({ evaluations: [{ subject: 'SVT', date: '2026-12-04', title: 'Argumenter', periodId: 'T1', description: 'Expliquer les résultats de l’expérience.', coefficient: 2.5, token: 'SECRET', acquisitions: [] }] });
  const sanitized = sanitizeSnapshot(data); assert.equal(sanitized.evaluations[0].description, 'Expliquer les résultats de l’expérience.');
  assert.equal(sanitized.evaluations[0].coefficient, 2.5); assert.equal(JSON.stringify(sanitized).includes('SECRET'), false);
  assert.equal(sanitizeSnapshot(snapshot({ periods: [{ id: 'T1' }] })).periods[0].gradesComplete, true);
});

test('Namespaces isolate institution, account and demonstration; demo never pollutes student averages', () => {
  const school = snapshot(), other = snapshot({ accountKey: 'another-student' }), demo = snapshot({ mode: 'demo' });
  assert.notEqual(namespaceFor(school), namespaceFor(other)); assert.notEqual(namespaceFor(school), namespaceFor(demo));
  const result = mergeSnapshot(initial(), demo);
  assert.equal(result.state.events.length, 1); assert.equal(result.state.notes.length, 1); assert.equal(result.state.pronote.grades.length, 1);
  const combined = mergeSnapshot(result.state, school).state; assert.equal(combined.pronote.grades.length, 2); assert.equal(combined.notes.length, 2);
});

test('Cache allowlist discards authentication secrets, session IDs and credentials in the instance URL', () => {
  const data = snapshot({ instance: 'https://name:password@example.test/pronote/?token=SECRET#login', qrCode: { jeton: 'SECRET' }, token: 'SECRET', password: 'SECRET', student: { name: 'PRIVATE' } });
  data.lessons[0].token = 'SECRET'; data.homework[0].qrCode = 'SECRET'; data.grades[0].login = 'SECRET';
  const result = sanitizeSnapshot(data), json = JSON.stringify(result);
  for (const forbidden of ['SECRET', 'PRIVATE', 'password', 'session-a', 'jeton', 'qrCode', 'token=']) assert.equal(json.includes(forbidden), false, forbidden);
  assert.equal(result.instance, 'https://example.test/pronote/');
  assert.equal(sanitizeSnapshot({ lessons: [null], grades: [null], homework: [null] }).lessons.length, 0);
});

test('Only dated source courses inside the imported window are reconciled', () => {
  let state = mergeSnapshot(initial(), snapshot()).state;
  state.pronote.lessons.push({ ...state.pronote.lessons[0], id: 'old-outside', start: '2026-11-28T17:15:00.000Z', end: '2026-11-28T18:00:00.000Z' });
  state = mergeSnapshot(state, snapshot({ lessons: [] })).state;
  assert.equal(state.pronote.lessons.length, 1); assert.equal(state.pronote.lessons[0].id, 'old-outside'); assert.equal(state.timetable.length, 2);
});

test('Purge only removes the selected source namespace, including cache and snapshot', () => {
  const first = mergeSnapshot(initial(), snapshot()), second = mergeSnapshot(first.state, snapshot({ accountKey: 'another-student' }));
  const purged = clearImported(second.state, first.namespace);
  assert.equal(purged.notes.length, 2); assert.equal(purged.events.length, 2); assert.equal(purged.pronote.lessons.length, 1); assert.equal(purged.timetable, second.state.timetable);
  assert.ok(purged.pronote.snapshot); // snapshot belongs to the account retained
  const all = clearImported(purged); assert.equal(all.notes.length, 1); assert.equal(all.events.length, 1); assert.equal(all.pronote.snapshot, null); assert.equal(all.timetable.length, 2);
});

test('Dated helpers use Tahiti and source cancellation, independent of manual Q1/Q2', () => {
  const data = snapshot(); data.lessons.push({ ...data.lessons[0], start: '2026-12-08T00:15:00Z', end: '2026-12-08T01:15:00Z', canceled: true });
  const state = mergeSnapshot(initial(), data).state;
  assert.equal(tahitiDate('2026-12-08T00:15:00Z'), '2026-12-07'); assert.equal(lessonsForDate(state, '2026-12-07').length, 1);
  assert.equal(lessonsForDate(state, '2026-12-07', { includeCanceled: true }).length, 2); assert.equal(datedLessons(state, { start: '2026-12-08' }).length, 0);
  assert.equal(lessonsForDate(state, 'invalid').length, 0); assert.equal(subjectId('SC.NUMERIQ.TECHNOL.'), 'snt'); assert.equal(subjectId('DNL HISTOIRE-GEOGRAPHIE'), 'dnl');
});
