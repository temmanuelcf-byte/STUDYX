/** Pure PRONOTE/ICS cache model. Only allowlisted educational data cross this boundary. */
export const PRONOTE_TIMEZONE = 'Pacific/Tahiti';
const LIMIT = 20000;
const str = (v, max = 2000) => typeof v === 'string' ? v.normalize('NFC').trim().slice(0, max) : '';
const list = v => Array.isArray(v) ? v.filter(x => x !== null && x !== undefined).slice(0, LIMIT) : [];
const norm = v => str(v).normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
const identityText = v => str(v, 8000).replace(/\s+/g, ' ').toLowerCase();
const finite = v => typeof v === 'number' && Number.isFinite(v) ? v : null;

/** Non-secret deterministic key, independent of volatile upstream session IDs. */
export function stableKey(value) {
  const text = JSON.stringify(value); let a = 2166136261, b = 2246822507;
  for (let i = 0; i < text.length; i++) { a = Math.imul(a ^ text.charCodeAt(i), 16777619); b = Math.imul(b ^ text.charCodeAt(i), 3266489909); }
  return `${(a >>> 0).toString(16).padStart(8, '0')}${(b >>> 0).toString(16).padStart(8, '0')}`;
}

export function validDate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const t = Date.parse(`${value}T12:00:00Z`);
  return Number.isFinite(t) && new Date(t).toISOString().slice(0, 10) === value;
}
export function tahitiDate(value = new Date()) {
  const t = new Date(value).getTime();
  return Number.isFinite(t) ? new Date(t - 10 * 3600000).toISOString().slice(0, 10) : '';
}
function instant(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?(?:Z|[+-]\d{2}:?\d{2})$/.test(value)) return null;
  const t = Date.parse(value); return Number.isFinite(t) ? new Date(t).toISOString() : null;
}
function instanceUrl(value, source) {
  if (source === 'ics') return 'local-file';
  try { const u = new URL(value); return u.protocol === 'https:' ? `${u.origin}${u.pathname}` : ''; } catch { return ''; }
}
export function subjectId(value) {
  const n = norm(value);
  if (/^(math|mathematiques|maths)\b/.test(n)) return 'math';
  if (/^francais\b|^fr$/.test(n)) return 'fr';
  if (/^dnl\b/.test(n)) return 'dnl';
  if (/^histoire|^geographie|^hg$/.test(n)) return 'hg';
  if (/^physique|^chimie|^pc$/.test(n)) return 'pc';
  if (/^svt$|sciences (de la )?vie/.test(n)) return 'svt';
  if (/^ses$|sciences economiques/.test(n)) return 'ses';
  if (/^snt$|sc.*numeriq/.test(n)) return 'snt';
  if (/^anglais|^en$/.test(n)) return 'en';
  if (/^espagnol|^es$/.test(n)) return 'es';
  if (/^chinois|^zh$/.test(n)) return 'zh';
  if (/^eps$|education physique/.test(n)) return 'eps';
  if (/^emc$|moral.*civique/.test(n)) return 'emc';
  if (/^ap$|accompagnement|accomp choix/.test(n)) return 'ap';
  return str(value, 100);
}

export function namespaceFor(snapshot = {}) {
  const source = snapshot.source === 'ics' ? 'ics' : 'pronote';
  const mode = source === 'ics' ? 'ics' : snapshot.mode === 'demo' ? 'demo' : 'school';
  return `${source}:${mode}:${stableKey([instanceUrl(snapshot.instance, source), str(snapshot.accountKey, 128) || 'default'])}`;
}

function identity(kind, row) {
  if (kind === 'lessons') return [norm(row.subject), row.start, row.groups.slice().sort()];
  if (kind === 'homework') return [norm(row.subject), row.date, identityText(row.description)];
  return [norm(row.subject), row.date, identityText(row.title), row.periodId];
}
function uniqueRows(rows, kind, namespace, source) {
  const groups = new Map();
  for (const row of rows) {
    const key = stableKey(identity(kind, row));
    const siblings = groups.get(key) || new Map();
    // Exact duplicates collapse; distinct grades with the same date/title survive.
    siblings.set(JSON.stringify(row), row); groups.set(key, siblings);
  }
  return [...groups].flatMap(([key, siblings]) => {
    const sorted = [...siblings].sort(([a], [b]) => a < b ? -1 : a > b ? 1 : 0);
    // For courses/homework, a duplicate semantic identity is the latest version.
    const records = kind === 'grades' || kind === 'evaluations' ? sorted.map(([, row]) => row) : [[...siblings.values()].at(-1)];
    return records.map((row, index) => {
      const sourceKey = index ? `${key}-${index}` : key;
      const id = `${namespace}:${kind}:${sourceKey}`;
      return { ...row, id, source, sourceNamespace: namespace, sourceKey };
    });
  });
}

/** Returns a fresh, explicit allowlist; QR payloads, credentials and arbitrary fields are dropped. */
export function sanitizeSnapshot(input = {}) {
  if (!input || typeof input !== 'object') throw new TypeError('Synchronisation PRONOTE invalide.');
  const source = input.source === 'ics' ? 'ics' : 'pronote';
  const output = {
    schema: 1, source, mode: source === 'ics' ? 'ics' : input.mode === 'demo' ? 'demo' : 'school',
    instance: instanceUrl(input.instance, source), accountKey: str(input.accountKey, 128),
    timezone: PRONOTE_TIMEZONE, sourceTimezone: str(input.sourceTimezone, 80) || PRONOTE_TIMEZONE,
    syncedAt: instant(input.syncedAt),
    window: { start: validDate(input.window?.start) ? input.window.start : null, end: validDate(input.window?.end) ? input.window.end : null },
    periods: list(input.periods).map(p => ({ id: str(p.id, 120), name: str(p.name, 200), start: validDate(p.start) ? p.start : null, end: validDate(p.end) ? p.end : null,
      gradesComplete: p.gradesComplete !== false, evaluationsComplete: p.evaluationsComplete !== false })),
    warnings: list(input.warnings).slice(0, 100).map(w => ({ code: str(typeof w === 'string' ? 'import' : w.code, 80), message: str(typeof w === 'string' ? w : w.message, 500) })),
  };
  const namespace = namespaceFor(output);
  output.lessons = uniqueRows(list(input.lessons).map(r => ({
    subject: str(r.subject, 200), start: instant(r.start), end: instant(r.end),
    room: str(r.room, 200), teacher: str(r.teacher, 200), canceled: r.canceled === true,
    status: str(r.status, 200), groups: list(r.groups).slice(0, 30).map(x => str(x, 100)),
    sourceCycle: r.sourceCycle === 'Q1' || r.sourceCycle === 'Q2' ? r.sourceCycle : null,
    description: source === 'ics' ? str(r.description, 8000) : '',
  })).filter(r => r.subject && r.start && r.end && r.end > r.start), 'lessons', namespace, source);
  output.homework = uniqueRows(list(input.homework).map(r => ({ subject: str(r.subject, 200), date: validDate(r.date) ? r.date : null, description: str(r.description, 8000), done: r.done === true })).filter(r => r.date && r.description), 'homework', namespace, source);
  output.grades = uniqueRows(list(input.grades).map(r => ({
    subject: str(r.subject, 200), date: validDate(r.date) ? r.date : null, title: str(r.title, 500) || 'Évaluation',
    value: finite(r.value), valueLabel: str(r.valueLabel, 100), outOf: finite(r.outOf), coefficient: finite(r.coefficient),
    periodId: str(r.periodId, 120), isBonus: r.isBonus === true, isOptional: r.isOptional === true,
  })), 'grades', namespace, source);
  output.evaluations = uniqueRows(list(input.evaluations).map(r => ({
    subject: str(r.subject, 200), date: validDate(r.date) ? r.date : null, title: str(r.title, 500) || 'Compétences', periodId: str(r.periodId, 120),
    description: str(r.description, 8000), coefficient: finite(r.coefficient),
    acquisitions: list(r.acquisitions).slice(0, 200).map(a => ({ name: str(a.name, 500), level: str(a.level, 200), value: finite(a.value) })),
  })), 'evaluations', namespace, source);
  return output;
}

const belongs = (row, namespace) => (row?.source === 'pronote' || row?.source === 'ics') && (!namespace || row.sourceNamespace === namespace);
function upsert(previous, incoming) {
  const map = new Map(list(previous).map(row => [row.id, row]));
  for (const row of incoming) map.set(row.id, row);
  return [...map.values()];
}

/** Merge returns {state,namespace,addedHomework,addedGrades,addedEvaluations,firstSync,changed,notifications}. */
export function mergeSnapshot(state = {}, input = {}) {
  const snapshot = sanitizeSnapshot(input), namespace = namespaceFor(snapshot), previous = state.pronote || {};
  const existingEvents = new Map(list(state.events).map(e => [e.id, e]));
  const existingNotes = new Map(list(state.notes).map(e => [e.id, e]));
  const knownHomework = new Set(list(previous.homework).map(e => e.id));
  const knownGrades = new Set(list(previous.grades).map(e => e.id));
  const knownEvaluations = new Set(list(previous.evaluations).map(e => e.id));
  const addedHomework = snapshot.homework.filter(r => !knownHomework.has(r.id)).length;
  const addedGrades = snapshot.grades.filter(r => !knownGrades.has(r.id)).length;
  const addedEvaluations = snapshot.evaluations.filter(r => !knownEvaluations.has(r.id)).length;
  const incomingEvents = (snapshot.mode === 'demo' ? [] : snapshot.homework).map(r => {
    const old = existingEvents.get(r.id);
    return { id: r.id, type: 'devoir', title: r.description.split('\n')[0].slice(0, 250), date: r.date, subject: subjectId(r.subject),
      subjectName: r.subject, done: old && old.done !== old.sourceDone ? old.done === true : r.done,
      notes: old && old.notes !== old.sourceDescription ? old.notes : r.description,
      lessonId: old?.lessonId || '', source: r.source, sourceNamespace: namespace, sourceKey: r.sourceKey, sourceDone: r.done, sourceDescription: r.description };
  });
  // Non-numeric/bonus/optional grades stay visible in the source cache, outside ordinary averages.
  const normalGrades = snapshot.mode === 'demo' ? [] : snapshot.grades.filter(r => r.value !== null && r.outOf > 0 && !r.isBonus && !r.isOptional);
  const incomingNotes = normalGrades.map(r => ({ id: r.id, title: r.title, subject: subjectId(r.subject), subjectName: r.subject,
    date: r.date || '', value: r.value, bareme: r.outOf, coef: r.coefficient ?? 1,
    lessonId: existingNotes.get(r.id)?.lessonId || '', source: r.source, sourceNamespace: namespace, sourceKey: r.sourceKey, periodId: r.periodId, periodName: snapshot.periods.find(p=>p.id===r.periodId)?.name || existingNotes.get(r.id)?.periodName || '', trimester: existingNotes.get(r.id)?.trimester || '' }));
  const noLongerNumeric = new Set(snapshot.grades.filter(r => !normalGrades.includes(r)).map(r => r.id));
  const window = snapshot.window;
  const keepLessons = list(previous.lessons).filter(r => !belongs(r, namespace) || !window.start || !window.end || tahitiDate(r.start) < window.start || tahitiDate(r.start) > window.end);
  // Only authoritative collections can remove missing data. Unsupported/partial
  // period reads retain the cached records independently for grades and skills.
  const completeGradePeriods = new Set(snapshot.periods.filter(p => p.gradesComplete).map(p => p.id).filter(Boolean));
  const completeEvaluationPeriods = new Set(snapshot.periods.filter(p => p.evaluationsComplete).map(p => p.id).filter(Boolean));
  const keepGrade = r => !belongs(r, namespace) || !completeGradePeriods.has(r.periodId);
  const keepEvaluation = r => !belongs(r, namespace) || !completeEvaluationPeriods.has(r.periodId);
  const next = { ...state, events: upsert(state.events, incomingEvents), notes: upsert(list(state.notes).filter(r => !noLongerNumeric.has(r.id) && keepGrade(r)), incomingNotes),
    pronote: { ...previous, schema: 1, timezone: PRONOTE_TIMEZONE, lastSync: snapshot.syncedAt, namespace, mode: snapshot.mode, instance: snapshot.instance,
      snapshot, sources: { ...previous.sources, [namespace]: { source: snapshot.source, mode: snapshot.mode, instance: snapshot.instance, accountKey: snapshot.accountKey, lastSync: snapshot.syncedAt, window, periods: snapshot.periods.length ? snapshot.periods : previous.sources?.[namespace]?.periods || [] } },
      lessons: upsert(keepLessons, snapshot.lessons), homework: upsert(previous.homework, snapshot.homework), grades: upsert(list(previous.grades).filter(keepGrade), snapshot.grades), evaluations: upsert(list(previous.evaluations).filter(keepEvaluation), snapshot.evaluations) } };
  const firstSync = !previous.sources?.[namespace];
  return { state: next, namespace, addedHomework, addedGrades, addedEvaluations, firstSync,
    changed: JSON.stringify(state) !== JSON.stringify(next),
    notifications: [{ kind: 'homework', count: addedHomework }, { kind: 'grades', count: addedGrades }, { kind: 'evaluations', count: addedEvaluations }].filter(n => n.count) };
}

/** Purges imported records only. Manual recurring Q1/Q2 timetable is always preserved. */
export function clearImported(state = {}, namespace) {
  const previous = state.pronote || {}, sources = { ...previous.sources };
  for (const key of Object.keys(sources)) if (!namespace || key === namespace) delete sources[key];
  const nextPronote = { ...previous, sources };
  for (const kind of ['lessons', 'homework', 'grades', 'evaluations']) nextPronote[kind] = list(previous[kind]).filter(row => !belongs(row, namespace));
  if (!namespace || previous.namespace === namespace) {
    nextPronote.snapshot = null; nextPronote.lastSync = null; nextPronote.namespace = null; nextPronote.mode = null; nextPronote.instance = null;
  }
  return { ...state, events: list(state.events).filter(row => !belongs(row, namespace)), notes: list(state.notes).filter(row => !belongs(row, namespace)), pronote: nextPronote };
}

/** Date-specific courses do not inherit the manual recurrent timetable Q1/Q2 selector. */
/** @param {any} state @param {{start?:string,end?:string,namespace?:string,includeCanceled?:boolean}} options */
export function datedLessons(state = {}, { start, end, namespace, includeCanceled = false } = {}) {
  return list(state.pronote?.lessons).filter(row => (!namespace || row.sourceNamespace === namespace) && (includeCanceled || !row.canceled) && (!start || tahitiDate(row.start) >= start) && (!end || tahitiDate(row.start) <= end)).sort((a, b) => a.start.localeCompare(b.start));
}
export function lessonsForDate(state, date, options = {}) { return validDate(date) ? datedLessons(state, { ...options, start: date, end: date }) : []; }
