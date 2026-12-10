import {store} from '../../legacy/core/store.js';
/** Identifiants uniques déterministes et utilitaires de date/normalisation. */

export function uid(prefix = 'id'): string {
  const rand =
    typeof crypto !== 'undefined' && 'randomUUID' in crypto
      ? crypto.randomUUID().replace(/-/g, '').slice(0, 12)
      : Math.random().toString(36).slice(2, 14);
  return `${prefix}_${Date.now().toString(36)}${rand}`;
}

export const DAY_MS = 86_400_000;

export function now(): number {
  return Date.now();
}

export function startOfDay(d: Date | number = new Date()): number {
  return new Date(dayKey(d)+'T00:00:00-10:00').getTime();
}
export function endOfDay(d:Date|number=new Date()):number {return startOfDay(d)+DAY_MS-1;}
export function addDays(d:Date|number,days:number):Date{return new Date(new Date(d).getTime()+days*DAY_MS);}
export function dayKey(d:Date|number=new Date()):string{return new Intl.DateTimeFormat('sv-SE',{timeZone:'Pacific/Tahiti'}).format(new Date(d));}
export function tahitiDate():Date{return new Date(new Date().toLocaleString('en-US',{timeZone:'Pacific/Tahiti'}));}

export function isoWeek(d: Date | number = new Date()): number {
  const date = new Date(d);
  const target = new Date(date.valueOf());
  const dayNr = (date.getDay() + 6) % 7;
  target.setDate(target.getDate() - dayNr + 3);
  const firstThursday = new Date(target.getFullYear(), 0, 4);
  const diff = target.getTime() - firstThursday.getTime();
  return 1 + Math.round(diff / (7 * DAY_MS));
}

export function isEvenWeek(d: Date | number = new Date()): boolean {
  return isoWeek(d) % 2 === 0;
}

/** Semaine A/B (Q1/Q2 dans le vocabulaire de l'élève). */
export function currentQuarter(d: Date | number = new Date()): 'Q1' | 'Q2' {
  return store.state.settings.timetablePeriod === 'Q1' ? 'Q1' : 'Q2';
}

export function daysBetween(a: Date | number, b: Date | number = Date.now()): number {
  return Math.round((startOfDay(b) - startOfDay(a)) / DAY_MS);
}

export function clamp(n: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, n));
}

/** Normalisation des réponses saisies (accents, casse, espaces, virgule décimale). */
export function normalizeAnswer(input: string): string {
  return input
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+/g, ' ')
    .replace(/,/g, '.')
    .replace(/[«»"'’`]/g, '')
    .trim();
}

export function answersMatch(given: string, expected: string, alternatives: string[] = []): boolean {
  const g = normalizeAnswer(given);
  if (!g) return false;
  return [expected, ...alternatives].some((candidate) => {
    const c = normalizeAnswer(candidate);
    if (g === c) return true;
    // tolérance numérique : 0.5 == 0,5 == .5
    const gn = Number(g);
    const cn = Number(c);
    if (Number.isFinite(gn) && Number.isFinite(cn) && c !== '') {
      return Math.abs(gn - cn) < 1e-9;
    }
    return false;
  });
}

export function formatDate(ts: number, opts: Intl.DateTimeFormatOptions = {}): string {
  return new Intl.DateTimeFormat('fr-FR', { timeZone:'Pacific/Tahiti',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    ...opts,
  }).format(new Date(ts));
}

export function formatShortDate(ts: number): string {
  return new Intl.DateTimeFormat('fr-FR', { timeZone:'Pacific/Tahiti', day: '2-digit', month: '2-digit' }).format(new Date(ts));
}

export function formatTime(ts: number): string {
  return new Intl.DateTimeFormat('fr-FR', { timeZone:'Pacific/Tahiti', hour: '2-digit', minute: '2-digit' }).format(new Date(ts));
}

export function relativeDay(ts: number, nowTs: number = Date.now()): string {
  const diff = daysBetween(nowTs, ts);
  if (diff === 0) return "aujourd'hui";
  if (diff === 1) return 'demain';
  if (diff === -1) return 'hier';
  if (diff > 1 && diff <= 6) return `dans ${diff} jours`;
  if (diff < -1 && diff >= -6) return `il y a ${Math.abs(diff)} jours`;
  return formatDate(ts, { year: undefined });
}

export function formatDuration(ms: number): string {
  const totalSec = Math.max(0, Math.round(ms / 1000));
  const m = Math.floor(totalSec / 60);
  const s = totalSec % 60;
  return `${m}:${`${s}`.padStart(2, '0')}`;
}

export function formatMinutes(min: number): string {
  if (min < 60) return `${Math.round(min)} min`;
  const h = Math.floor(min / 60);
  const m = Math.round(min % 60);
  return m === 0 ? `${h} h` : `${h} h ${m}`;
}

export function plural(n: number, singular: string, pluralForm = `${singular}s`): string {
  return `${n} ${n > 1 ? pluralForm : singular}`;
}

export function percent(part: number, total: number): number {
  if (total <= 0) return 0;
  return Math.round((part / total) * 100);
}
