export function mulberry32(seed: number) {
  let a = seed | 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function gaussian(rng: () => number) {
  let u = 0;
  while (u === 0) u = rng();
  const v = rng();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
}

export function erf(x: number) {
  const s = Math.sign(x);
  const ax = Math.abs(x);
  const a1 = 0.254829592,
    a2 = -0.284496736,
    a3 = 1.421413741,
    a4 = -1.453152027,
    a5 = 1.061405429,
    p = 0.3275911;
  const t = 1 / (1 + p * ax);
  const y =
    1 - (((((a5 * t + a4) * t + a3) * t + a2) * t + a1) * t) * Math.exp(-ax * ax);
  return s * y;
}

export const normCdf = (x: number) => 0.5 * (1 + erf(x / Math.SQRT2));

/**
 * Valeur capitalisée année par année (index 0 = départ).
 * rate : taux annuel (0.05 = 5 %). Versements en fin de mois.
 */
export function growth(opts: {
  initial: number;
  monthly: number;
  rate: number;
  years: number;
  simple?: boolean;
}): number[] {
  const { initial, monthly, rate, years, simple } = opts;
  const out = [initial];
  if (simple) {
    let principal = initial;
    let interest = 0;
    for (let y = 1; y <= years; y++) {
      for (let m = 0; m < 12; m++) {
        interest += (principal * rate) / 12;
        principal += monthly;
      }
      out.push(principal + interest);
    }
    return out;
  }
  const mr = Math.pow(1 + rate, 1 / 12) - 1;
  let bal = initial;
  for (let y = 1; y <= years; y++) {
    for (let m = 0; m < 12; m++) bal = bal * (1 + mr) + monthly;
    out.push(bal);
  }
  return out;
}
