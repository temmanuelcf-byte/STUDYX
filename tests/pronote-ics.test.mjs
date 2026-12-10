import test from 'node:test';
import assert from 'node:assert/strict';
import { parseICS } from '../src/pronote/ics.mjs';
import { mergeSnapshot } from '../src/pronote/model.mjs';
const opts = { start: '2026-12-01', end: '2026-12-31', now: '2026-12-06T20:00:00Z', calendarId: 'my-school' };
const calendar = events => `BEGIN:VCALENDAR\r\nVERSION:2.0\r\n${events}\r\nEND:VCALENDAR`;
const event = body => `BEGIN:VEVENT\r\n${body}\r\nEND:VEVENT`;

test('ICS imports UTC, Tahiti TZID and floating dates identically with correct Tahiti calendar day', () => {
  const text = calendar([
    event('UID:utc\r\nDTSTART:20261207T171500Z\r\nDTEND:20261207T180000Z\r\nSUMMARY:Mathématiques'),
    event('UID:tzid\r\nDTSTART;TZID=Pacific/Tahiti:20261207T071500\r\nDTEND;TZID=Pacific/Tahiti:20261207T080000\r\nSUMMARY:SVT'),
    event('UID:floating\r\nDTSTART:20261207T071500\r\nDURATION:PT45M\r\nSUMMARY:Français'),
  ].join('\r\n'));
  const result = parseICS(text, opts); assert.equal(result.lessons.length, 3); assert.equal(result.warnings.length, 0);
  assert.deepEqual(new Set(result.lessons.map(r => r.start)), new Set(['2026-12-07T17:15:00.000Z']));
});

test('ICS unfolding and escaped text preserve apostrophes, accents and line breaks; alarms are not courses', () => {
  const result = parseICS(calendar(event('UID:escape\r\nDTSTART:20261207T071500\r\nDURATION:PT55M\r\nSUMMARY:Physique-\r\n chimie\r\nLOCATION:B1\\, bâtiment\\; 2\r\nDESCRIPTION:L’œuvre\\nL’ADN\\, les cellules\\; test\\\\fin\r\nBEGIN:VALARM\r\nDESCRIPTION:Invisible\r\nEND:VALARM')), opts);
  assert.equal(result.lessons[0].subject, 'Physique-chimie'); assert.equal(result.lessons[0].room, 'B1, bâtiment; 2');
  assert.equal(result.lessons[0].description, 'L’œuvre\nL’ADN, les cellules; test\\fin');
});

test('UID dedup picks newest SEQUENCE and import stays idempotent across file reimports', () => {
  const body = n => event(`UID:same\r\nSEQUENCE:${n}\r\nDTSTART:20261207T071500\r\nDURATION:PT55M\r\nSUMMARY:Mathématiques\r\nLOCATION:C${n}`);
  const data = parseICS(calendar(body(2) + '\r\n' + body(1) + '\r\n' + body(2)), opts);
  assert.equal(data.lessons.length, 1); assert.equal(data.lessons[0].room, 'C2');
  const first = mergeSnapshot({ timetable: [{ id: 'manual-q2', period: 'Q2' }], notes: [], events: [] }, data);
  const next = mergeSnapshot(first.state, data); assert.equal(next.state.pronote.lessons.length, 1); assert.equal(next.state.timetable.length, 1); assert.equal(next.state.pronote.lessons[0].source, 'ics');
});

test('Weekly interval, BYDAY, COUNT and EXDATE expand without generating unlimited courses', () => {
  const data = parseICS(calendar(event('UID:weekly\r\nDTSTART;TZID=Pacific/Tahiti:20261130T071500\r\nDURATION:PT55M\r\nSUMMARY:SVT\r\nRRULE:FREQ=WEEKLY;INTERVAL=2;BYDAY=MO,WE;COUNT=5\r\nEXDATE;TZID=Pacific/Tahiti:20261202T071500')), opts);
  assert.deepEqual(data.lessons.map(r => r.start.slice(0, 10)), ['2026-12-14', '2026-12-16', '2026-12-28']);
  const unbounded = parseICS(calendar(event('UID:forever\r\nDTSTART:20200106T071500\r\nDURATION:PT55M\r\nSUMMARY:Mathématiques\r\nRRULE:FREQ=WEEKLY')), opts);
  assert.equal(unbounded.lessons.length, 4);
});

test('UNTIL, RDATE, recurrence overrides and cancellation are honored', () => {
  const original = event('UID:series\r\nDTSTART:20261207T071500\r\nDURATION:PT55M\r\nSUMMARY:Mathématiques\r\nRRULE:FREQ=WEEKLY;UNTIL=20261221T171500Z\r\nRDATE:20261223T071500');
  const moved = event('UID:series\r\nRECURRENCE-ID:20261214T071500\r\nDTSTART:20261215T081000\r\nDTEND:20261215T090500\r\nSUMMARY:Mathématiques\r\nLOCATION:Nouvelle salle');
  const canceled = event('UID:series\r\nRECURRENCE-ID:20261221T071500\r\nSTATUS:CANCELLED');
  const data = parseICS(calendar([original, moved, canceled].join('\r\n')), opts);
  assert.deepEqual(data.lessons.map(r => r.start.slice(0, 10)), ['2026-12-07', '2026-12-15', '2026-12-23']); assert.equal(data.lessons[1].room, 'Nouvelle salle');
});

test('Other official TZIDs are converted with DST while preserving weekly wall clock time', () => {
  const text = calendar(event('UID:paris\r\nDTSTART;TZID=Europe/Paris:20261019T081000\r\nDURATION:PT55M\r\nSUMMARY:Anglais\r\nRRULE:FREQ=WEEKLY;COUNT=3'));
  const result = parseICS(text, { ...opts, start: '2026-10-18', end: '2026-11-02' });
  assert.deepEqual(result.lessons.map(r => r.start), ['2026-10-19T06:10:00.000Z', '2026-10-26T07:10:00.000Z', '2026-11-02T07:10:00.000Z']);
});

test('Unsupported recurrence and all-day events produce actionable warnings rather than imaginary hours', () => {
  const result = parseICS(calendar([
    event('UID:all-day\r\nDTSTART;VALUE=DATE:20261207\r\nDTEND;VALUE=DATE:20261208\r\nSUMMARY:Vacances'),
    event('UID:monthly\r\nDTSTART:20261207T071500\r\nDURATION:PT55M\r\nSUMMARY:SES\r\nRRULE:FREQ=MONTHLY'),
    event('UID:bad-zone\r\nDTSTART;TZID=Invalid/Zone:20261207T071500\r\nDURATION:PT55M\r\nSUMMARY:Invalid'),
  ].join('\r\n')), opts);
  assert.equal(result.lessons.length, 1); assert.deepEqual(new Set(result.warnings.map(w => w.code)), new Set(['all-day', 'unsupported-recurrence', 'invalid-event']));
});

test('Invalid bounds, non-calendar text, oversized input and impossible dates are rejected safely', () => {
  assert.throws(() => parseICS('https://school.test/calendar.ics?token=PRIVATE', opts), /calendrier/);
  assert.throws(() => parseICS(calendar(''), { ...opts, start: '2026-02-30' }), /période/);
  assert.throws(() => parseICS(calendar(''), { ...opts, end: '2030-12-31' }), /période/);
  assert.throws(() => parseICS('x'.repeat(5 * 1024 * 1024 + 1), opts), /5 Mo/);
  const data = parseICS(calendar(event('UID:invalid\r\nDTSTART:20260230T071500\r\nDURATION:PT55M\r\nSUMMARY:No')), opts);
  assert.equal(data.lessons.length, 0); assert.equal(data.warnings[0].code, 'invalid-event');
});
