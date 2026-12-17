/** @typedef {{kind: 'numeric', value: number, tolerance: number} | {kind: 'rational', numerator: number, denominator: number}} Grading */

const decimal = /^[+-]?(?:\d+(?:\.\d+)?|\.\d+)$/;
const fraction = /^([+-]?\d+)\s*\/\s*([+-]?\d+)$/;

export function parseNumber(answer) {
  const clean = answer.trim().replaceAll('−', '-').replaceAll(',', '.');
  if (clean.length > 40) return null;
  const pair = fraction.exec(clean);
  if (pair) {
    const n = Number(pair[1]), d = Number(pair[2]);
    return Number.isSafeInteger(n) && Number.isSafeInteger(d) && d !== 0 ? n / d : null;
  }
  if (!decimal.test(clean)) return null;
  const number = Number(clean);
  return Number.isFinite(number) ? number : null;
}

/** @param {Grading} rule @param {string} input */
export function grade(rule, input) {
  if (rule.kind === 'rational') {
    const found = fraction.exec(input.trim().replaceAll('−', '-'));
    if (!found || input.length > 40 || BigInt(found[2]) === 0n) return 'invalid';
    return BigInt(found[1]) * BigInt(rule.denominator) === BigInt(rule.numerator) * BigInt(found[2]) ? 'correct' : 'incorrect';
  }
  const value = parseNumber(input);
  if (value === null) return 'invalid';
  return Math.abs(value - rule.value) <= rule.tolerance ? 'correct' : 'incorrect';
}
