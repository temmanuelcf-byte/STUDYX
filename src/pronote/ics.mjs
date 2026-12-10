/** Local RFC 5545 calendar import. Never accepts/fetches a calendar URL. */
import { PRONOTE_TIMEZONE, stableKey, tahitiDate, validDate } from './model.mjs';
const DAY = 86400000, MAX_EVENTS = 10000, MAX_WORK = 100000;
const WEEKDAYS = { SU: 0, MO: 1, TU: 2, WE: 3, TH: 4, FR: 5, SA: 6 };
const addDays = (date, count) => new Date(Date.parse(`${date}T12:00:00Z`) + count * DAY).toISOString().slice(0, 10);
const dayNumber = date => Math.floor(Date.parse(`${date}T00:00:00Z`) / DAY);
const textValue = s => String(s || '').replace(/\\([nN,;\\])/g, (_, c) => c === 'n' || c === 'N' ? '\n' : c).normalize('NFC');
const formatters = new Map();

function wallParts(ms, timezone) {
  let formatter = formatters.get(timezone);
  if (!formatter) { formatter = new Intl.DateTimeFormat('en-CA', { timeZone: timezone, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23' }); formatters.set(timezone, formatter); }
  return Object.fromEntries(formatter.formatToParts(new Date(ms)).filter(p => p.type !== 'literal').map(p => [p.type, Number(p.value)]));
}
function wallToUtc(parts, timezone) {
  const naive = Date.UTC(parts.year, parts.month - 1, parts.day, parts.hour, parts.minute, parts.second);
  if (timezone === 'UTC') return naive;
  if (timezone === PRONOTE_TIMEZONE) return naive + 10 * 3600000;
  let result = naive;
  for (let i = 0; i < 4; i++) {
    const wall = wallParts(result, timezone);
    const delta = naive - Date.UTC(wall.year, wall.month - 1, wall.day, wall.hour, wall.minute, wall.second);
    if (!delta) return result;
    result += delta;
  }
  const wall = wallParts(result, timezone);
  if (wall.year !== parts.year || wall.month !== parts.month || wall.day !== parts.day || wall.hour !== parts.hour || wall.minute !== parts.minute) throw new Error('Heure locale inexistante lors du changement d’heure.');
  return result;
}
function property(line) {
  let colon = -1, quoted = false;
  for (let i = 0; i < line.length; i++) { if (line[i] === '"') quoted = !quoted; if (line[i] === ':' && !quoted) { colon = i; break; } }
  if (colon < 1) return null;
  const head = line.slice(0, colon).split(/;(?=(?:[^"]*"[^"]*")*[^"]*$)/), params = {};
  for (const part of head.slice(1)) { const eq = part.indexOf('='); if (eq > 0) params[part.slice(0, eq).toUpperCase()] = part.slice(eq + 1).replace(/^"|"$/g, ''); }
  return { name: head[0].toUpperCase(), params, value: line.slice(colon + 1) };
}
function dateTime(prop, fallbackZone = PRONOTE_TIMEZONE) {
  if (!prop) return null;
  const m = /^(\d{4})(\d{2})(\d{2})(?:T(\d{2})(\d{2})(\d{2})?(Z)?)?$/.exec(prop.value);
  if (!m) throw new Error('Date ICS invalide.');
  const date = `${m[1]}-${m[2]}-${m[3]}`, allDay = !m[4];
  const parts = { year: +m[1], month: +m[2], day: +m[3], hour: +(m[4] || 0), minute: +(m[5] || 0), second: +(m[6] || 0) };
  if (!validDate(date) || parts.hour > 23 || parts.minute > 59 || parts.second > 59) throw new Error('Date ICS invalide.');
  const timezone = m[7] ? 'UTC' : prop.params.TZID || fallbackZone;
  const ms = wallToUtc(parts, timezone);
  return { ms, date, parts, timezone, allDay };
}
function durationMs(value) {
  const m = /^P(?:(\d+)W)?(?:(\d+)D)?(?:T(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?)?$/.exec(value || '');
  if (!m) return null;
  return ((+m[1] || 0) * 7 + (+m[2] || 0)) * DAY + ((+m[3] || 0) * 3600 + (+m[4] || 0) * 60 + (+m[5] || 0)) * 1000;
}
function eventProperties(text) {
  const events = []; let current = null, depth = 0;
  for (const line of text.replace(/\r\n?/g, '\n').replace(/\n[ \t]/g, '').split('\n')) {
    if (line.toUpperCase() === 'BEGIN:VEVENT') { current = []; depth = 0; continue; }
    if (!current) continue;
    if (line.toUpperCase() === 'END:VEVENT') { if (events.length >= MAX_EVENTS) throw new Error('Le fichier contient trop d’événements (maximum 10 000).'); events.push(current); current = null; continue; }
    if (/^BEGIN:/i.test(line)) { depth++; continue; }
    if (/^END:/i.test(line)) { depth--; continue; }
    if (!depth) { const p = property(line); if (p) current.push(p); }
  }
  return events;
}
function first(event, name) { return event.find(p => p.name === name); }
function parseRule(value) { return Object.fromEntries(value.split(';').map(p => { const i = p.indexOf('='); return [p.slice(0, i).toUpperCase(), p.slice(i + 1).toUpperCase()]; })); }

/** Returns a backend-compatible snapshot. Dates are inclusive, recurrence expansion is bounded. */
export function parseICS(text, options = {}) {
  if (typeof text !== 'string' || text.length > 5 * 1024 * 1024) throw new Error('Choisis un fichier ICS de moins de 5 Mo.');
  if (!/BEGIN:VCALENDAR/i.test(text)) throw new Error('Ce fichier n’est pas un calendrier ICS.');
  const now = new Date(options.now ?? Date.now());
  if (!Number.isFinite(now.getTime())) throw new Error('Date de référence invalide.');
  const today = tahitiDate(now), start = options.start ?? addDays(today, -7), end = options.end ?? addDays(today, 42);
  if (!validDate(start) || !validDate(end) || end < start || dayNumber(end) - dayNumber(start) > 365) throw new Error('La période d’import doit contenir de 1 à 366 jours.');
  const warnings = [], warnKeys = new Set();
  const warn = (code, message) => { if (!warnKeys.has(code) && warnings.length < 100) { warnKeys.add(code); warnings.push({ code, message }); } };
  const events = eventProperties(text), groups = new Map(); let work = 0;
  for (const event of events) {
    const uid = textValue(first(event, 'UID')?.value) || stableKey(event.filter(p => !['DTSTAMP', 'SEQUENCE'].includes(p.name)));
    const recurrence = first(event, 'RECURRENCE-ID');
    let recurrenceMs = null;
    try { recurrenceMs = recurrence ? dateTime(recurrence)?.ms : null; } catch { warn('invalid-recurrence-id', 'Une exception de récurrence invalide a été ignorée.'); continue; }
    const version = Number(first(event, 'SEQUENCE')?.value) || 0, stamp = first(event, 'LAST-MODIFIED')?.value || first(event, 'DTSTAMP')?.value || '';
    const group = groups.get(uid) || new Map(), key = recurrenceMs ?? 'base', old = group.get(key);
    if (!old || version > old.version || (version === old.version && stamp >= old.stamp)) group.set(key, { event, version, stamp, recurrenceMs });
    groups.set(uid, group);
  }
  const lessons = [], outputIds = new Set();
  const push = (uid, event, ms, endMs) => {
    if (lessons.length >= MAX_EVENTS) throw new Error('La période contient trop de cours (maximum 10 000).');
    if (tahitiDate(ms) < start || tahitiDate(ms) > end) return;
    const id = `ics-${stableKey([uid, ms])}`;
    if (outputIds.has(id)) return;
    outputIds.add(id);
    lessons.push({ id, subject: textValue(first(event, 'SUMMARY')?.value) || 'Cours importé', start: new Date(ms).toISOString(), end: new Date(endMs).toISOString(),
      room: textValue(first(event, 'LOCATION')?.value), teacher: '', groups: [], sourceCycle: null,
      canceled: first(event, 'STATUS')?.value.toUpperCase() === 'CANCELLED', status: textValue(first(event, 'STATUS')?.value), description: textValue(first(event, 'DESCRIPTION')?.value) });
  };
  for (const [uid, versions] of groups) {
    const base = versions.get('base');
    const overrides = new Map([...versions].filter(([k]) => k !== 'base'));
    const render = (event, givenStart = null, givenDuration = null) => {
      const eventStart = dateTime(first(event, 'DTSTART'));
      if (!eventStart) throw new Error('Cours sans date de début.');
      if (eventStart.allDay) { warn('all-day', 'Les événements sur une journée entière ne sont pas ajoutés aux horaires de cours.'); return null; }
      const eventEnd = dateTime(first(event, 'DTEND'), eventStart.timezone);
      const duration = givenDuration ?? (eventEnd ? eventEnd.ms - eventStart.ms : durationMs(first(event, 'DURATION')?.value));
      if (!(duration > 0) || duration > 7 * DAY) { warn('invalid-duration', 'Un cours sans durée valide a été ignoré.'); return null; }
      return { eventStart, duration, ms: givenStart ?? eventStart.ms };
    };
    try {
      if (base && first(base.event, 'STATUS')?.value.toUpperCase() !== 'CANCELLED') {
        const info = render(base.event);
        if (!info) continue;
        const { eventStart, duration } = info, candidates = new Set([eventStart.ms]);
        const ruleProperty = first(base.event, 'RRULE');
        if (ruleProperty) {
          const rule = parseRule(ruleProperty.value);
          if (rule.FREQ !== 'WEEKLY' || Object.keys(rule).some(k => !['FREQ', 'INTERVAL', 'BYDAY', 'WKST', 'COUNT', 'UNTIL'].includes(k))) warn('unsupported-recurrence', 'Une récurrence non hebdomadaire ou complexe est limitée à sa première occurrence.');
          else {
            const interval = Number(rule.INTERVAL || 1), count = rule.COUNT ? Number(rule.COUNT) : Infinity;
            const weekStart = WEEKDAYS[rule.WKST || 'MO'];
            const days = rule.BYDAY ? rule.BYDAY.split(',').map(d => WEEKDAYS[d]) : [new Date(`${eventStart.date}T12:00:00Z`).getUTCDay()];
            if (!Number.isInteger(interval) || interval < 1 || interval > 5200 || !(count > 0) || !Number.isInteger(weekStart) || days.some(d => !Number.isInteger(d))) warn('invalid-recurrence', 'Une règle de récurrence invalide est limitée à sa première occurrence.');
            else {
              const until = rule.UNTIL ? dateTime({ value: rule.UNTIL, params: {} }, eventStart.timezone) : null;
              const last = Math.min(dayNumber(addDays(end, 1)), until ? dayNumber(addDays(until.date, 1)) : Infinity);
              const baseDay = dayNumber(eventStart.date), baseDow = new Date(`${eventStart.date}T12:00:00Z`).getUTCDay();
              const baseWeek = baseDay - (baseDow - weekStart + 7) % 7;
              const offsets = [...new Set(days.map(d => (d - weekStart + 7) % 7))].sort((a, b) => a - b);
              const firstOffsets = offsets.filter(d => baseWeek + d >= baseDay);
              const extraStart = days.includes(baseDow) ? 0 : 1;
              // Jump directly to the visible weeks; COUNT still counts previous occurrences.
              const visibleDay = dayNumber(addDays(start, -1));
              const initialWeek = Math.max(0, Math.floor((visibleDay - baseWeek) / (7 * interval)));
              for (let week = initialWeek; baseWeek + week * 7 * interval <= last; week++) {
                for (const offset of offsets) {
                  if (++work > MAX_WORK) throw new Error('Le calendrier demande trop de calculs de récurrence.');
                  const day = baseWeek + week * 7 * interval + offset;
                  if (day < baseDay || day > last) continue;
                  const ordinal = extraStart + (week === 0 ? firstOffsets.indexOf(offset) + 1 : firstOffsets.length + (week - 1) * offsets.length + offsets.indexOf(offset) + 1);
                  if (ordinal > count) continue;
                  const date = new Date(day * DAY).toISOString().slice(0, 10), [year, month, dateDay] = date.split('-').map(Number);
                  const ms = wallToUtc({ ...eventStart.parts, year, month, day: dateDay }, eventStart.timezone);
                  if (!until || ms <= until.ms || until.allDay && date <= until.date) candidates.add(ms);
                }
              }
            }
          }
        }
        for (const prop of base.event.filter(p => p.name === 'RDATE')) for (const value of prop.value.split(',')) { const d = dateTime({ ...prop, value }, eventStart.timezone); if (d && !d.allDay) candidates.add(d.ms); }
        const excluded = new Set();
        for (const prop of base.event.filter(p => p.name === 'EXDATE')) for (const value of prop.value.split(',')) { const d = dateTime({ ...prop, value }, eventStart.timezone); if (d) excluded.add(d.ms); }
        for (const ms of candidates) {
          if (excluded.has(ms)) continue;
          const override = overrides.get(ms);
          if (override) { overrides.delete(ms); if (first(override.event, 'STATUS')?.value.toUpperCase() === 'CANCELLED') continue; const moved = render(override.event); if (moved) push(uid, override.event, moved.ms, moved.ms + moved.duration); }
          else push(uid, base.event, ms, ms + duration);
        }
      }
      // An override can move an occurrence from outside the imported window into it.
      for (const override of overrides.values()) { if (first(override.event, 'STATUS')?.value.toUpperCase() === 'CANCELLED') continue; const moved = render(override.event); if (moved) push(uid, override.event, moved.ms, moved.ms + moved.duration); }
    } catch (error) {
      if (/trop de/.test(error.message)) throw error;
      warn('invalid-event', 'Un événement contient une date, un fuseau horaire ou une durée invalide et a été ignoré.');
    }
  }
  return { schema: 1, source: 'ics', mode: 'ics', instance: 'local-file', accountKey: stableKey(options.calendarId || 'personal-calendar'), timezone: PRONOTE_TIMEZONE, sourceTimezone: PRONOTE_TIMEZONE,
    syncedAt: now.toISOString(), window: { start, end }, periods: [], lessons: lessons.sort((a, b) => a.start.localeCompare(b.start)), homework: [], grades: [], evaluations: [], warnings };
}
