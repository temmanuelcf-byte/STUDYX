import type { LabDefinition, LabResult, Point, Values } from './lab.ts';

const zero: Point = [0, 0];
export const initialValues = (lab: LabDefinition): Values => Object.fromEntries(lab.parameters.map(p => [p.key, p.initial]));
export const vector = (a: Point, b: Point): Point => [b[0] - a[0], b[1] - a[1]];
export const sum = (u: Point, v: Point): Point => [u[0] + v[0], u[1] + v[1]];
export const determinant = (u: Point, v: Point): number => u[0] * v[1] - u[1] * v[0];
export const format = (v: number): string => new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 3 }).format(v === 0 ? 0 : v);
export const point = (p: Point): string => '(' + format(p[0]) + ' ; ' + format(p[1]) + ')';

export function zeros(a: number, h: number, k: number): 'all' | number[] {
  if (a === 0) return k === 0 ? 'all' : [];
  const radicand = -k / a;
  if (radicand < 0) return [];
  if (radicand === 0) return [h];
  const d = Math.sqrt(radicand);
  return [h - d, h + d];
}

export function simulate(lab: LabDefinition, values: Values): LabResult {
  const clean: Values = {};
  for (const p of lab.parameters) {
    const n = values[p.key];
    clean[p.key] = Number.isFinite(n) ? Math.min(p.max, Math.max(p.min, n)) : p.initial;
  }
  const { ax, ay, bx, by, ux, uy, vx, vy, a, b, x, h, k } = clean;
  const result: LabResult = { curves: [], segments: [], handles: [], measures: [] };
  const measure = (label: string, value: string) => result.measures.push({ label, value });
  if (lab.variant === 'vector') {
    const start: Point = [ax, ay], end: Point = [bx, by];
    const d = vector(start, end);
    result.handles.push({ key: 'A', label: 'A', point: start }, { key: 'B', label: 'B', point: end });
    result.segments.push({ from: start, to: [bx, ay], label: 'Écart horizontal', projection: true }, { from: [bx, ay], to: end, label: 'Écart vertical', projection: true }, { from: start, to: end, label: 'AB', arrow: true });
    measure('Coordonnées de AB', point(d));
    measure('Norme de AB', format(Math.hypot(...d)));
    measure('Direction', d[0] === 0 && d[1] === 0 ? 'Indéfinie : vecteur nul' : 'Droite (AB)');
  } else if (lab.variant === 'sum' || lab.variant === 'determinant') {
    const u: Point = [ux, uy], v: Point = [vx, vy];
    const addition = lab.variant === 'sum';
    const end = addition ? sum(u, v) : v;
    result.segments.push({ from: zero, to: u, label: 'u', arrow: true }, { from: addition ? u : zero, to: end, label: 'v', arrow: true });
    if (addition) {
      result.segments.push({ from: zero, to: end, label: 'u + v', arrow: true });
      measure('u + v', point(end));
      measure('Déplacement à partir de O', end[0] === 0 && end[1] === 0 ? 'Nul' : 'Arrivée ' + point(end));
    } else {
      const det = determinant(u, v);
      measure('Déterminant', format(det));
      measure('Colinéarité', det === 0 ? 'Oui' : 'Non');
      measure('Aire du parallélogramme', format(Math.abs(det)));
    }
  } else {
    const affine = lab.variant === 'affine';
    const f = affine ? (t: number) => a * t + b : (t: number) => a * (t - h) ** 2 + k;
    const value = f(x);
    result.curves.push({ label: 'Courbe de f', points: Array.from({ length: 121 }, (_, i) => {
      const t = (i - 60) / 10;
      return [t, f(t)] as const;
    }) });
    if (Math.abs(value) <= 6) {
      result.segments.push({ from: [x, 0], to: [x, value], label: 'Image', projection: true });
    }
    const roots = affine ? (a === 0 ? (b === 0 ? 'all' : []) : [-b / a]) : zeros(a, h, k);
    measure('Image f(' + format(x) + ')', format(value) + (Math.abs(value) > 6 ? ' (hors fenêtre)' : ''));
    measure('Zéros', roots === 'all' ? 'Tous les réels' : roots.length ? roots.map(format).join(' et ') : 'Aucun');
    measure(affine ? 'Ordonnée à l’origine' : 'Sommet', affine ? format(b) : (a === 0 ? 'Aucun : fonction constante' : point([h, k])));
  }
  return result;
}
