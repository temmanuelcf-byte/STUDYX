/* STUDYX — rendu mathématique léger + évaluateur d'expressions (aucune dépendance) */

/* ---------- rendu « TeX-lite » ---------- */
const SYMBOLS = {
  '\\pi': 'π', '\\alpha': 'α', '\\beta': 'β', '\\gamma': 'γ', '\\delta': 'δ', '\\Delta': 'Δ', '\\theta': 'θ',
  '\\lambda': 'λ', '\\mu': 'µ', '\\rho': 'ρ', '\\sigma': 'σ', '\\Sigma': 'Σ', '\\omega': 'ω', '\\Omega': 'Ω',
  '\\times': '×', '\\cdot': '·', '\\div': '÷', '\\pm': '±', '\\le': '≤', '\\leq': '≤', '\\ge': '≥', '\\geq': '≥',
  '\\ne': '≠', '\\neq': '≠', '\\approx': '≈', '\\infty': '∞', '\\Rightarrow': '⇒', '\\implies': '⇒',
  '\\Leftrightarrow': '⇔', '\\rightarrow': '→', '\\to': '→', '\\in': '∈', '\\notin': '∉', '\\subset': '⊂',
  '\\cup': '∪', '\\cap': '∩', '\\emptyset': '∅', '\\forall': '∀', '\\exists': '∃', '\\sum': 'Σ', '\\int': '∫',
  '\\sqrt': '√', '\\angle': '∠', '\\perp': '⊥', '\\parallel': '∥', '\\simeq': '≃', '\\propto': '∝',
  '\\circ': '∘', '\\degree': '°', '\\ldots': '…', '\\cdots': '⋯', '\\vec': '', '\\bar': '', '\\hat': '',
  '\\mathbb{R}': 'ℝ', '\\mathbb{N}': 'ℕ', '\\mathbb{Z}': 'ℤ', '\\mathbb{Q}': 'ℚ', '\\mathbb{D}': '𝔻', '\\mathbb{C}': 'ℂ',
  '\\mathbb': '',
};

export function tex(input = '') {
  let s = String(input);
  /* échappement HTML de base */
  s = s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  /* commandes composées avant les simples */
  s = s.replace(/\\mathbb\{([A-Z])\}/g, (_, c) => ({ R: 'ℝ', N: 'ℕ', Z: 'ℤ', Q: 'ℚ', C: 'ℂ', D: '𝔻' }[c] || c));
  s = s.replace(/\\vec\{([^}]*)\}/g, '<span style="text-decoration:overline">$1</span>');
  s = s.replace(/\\overline\{([^}]*)\}/g, '<span style="text-decoration:overline">$1</span>');
  s = s.replace(/\\bar\{([^}]*)\}/g, '<span style="text-decoration:overline">$1</span>');
  s = s.replace(/\\text\{([^}]*)\}/g, '$1');
  s = s.replace(/\\mathrm\{([^}]*)\}/g, '$1');
  /* fractions imbriquées (2 passes) */
  for (let i = 0; i < 2; i++) {
    s = s.replace(/\\frac\{([^{}]*)\}\{([^{}]*)\}/g, (_, a, b) => `<span class="frac"><span>${a}</span><span>${b}</span></span>`);
    s = s.replace(/\\dfrac\{([^{}]*)\}\{([^{}]*)\}/g, (_, a, b) => `<span class="frac"><span>${a}</span><span>${b}</span></span>`);
  }
  /* racines */
  s = s.replace(/\\sqrt\{([^{}]*)\}/g, (_, a) => `<span style="border-top:1.2px solid currentColor;padding:0 2px">√<span style="border-top:1.2px solid currentColor;padding:0 2px">${a}</span></span>`);
  /* exposants / indices (un niveau) */
  s = s.replace(/\^\{([^{}]*)\}/g, '<sup>$1</sup>');
  s = s.replace(/\_\{([^{}]*)\}/g, '<sub>$1</sub>');
  s = s.replace(/\^(-?\w)/g, '<sup>$1</sup>');
  s = s.replace(/\_(-?\w)/g, '<sub>$1</sub>');
  /* symboles restants */
  for (const [k, v] of Object.entries(SYMBOLS)) s = s.split(k).join(v);
  s = s.replace(/\\,/g, ' ').replace(/\\ /g, ' ').replace(/\\%/g, '%').replace(/\\\\/g, '<br>');
  return s;
}
export const math = (s) => `<span class="math">${tex(s)}</span>`;

/* ---------- évaluateur ---------- */
const FUNCS = {
  sin: Math.sin, cos: Math.cos, tan: Math.tan, asin: Math.asin, acos: Math.acos, atan: Math.atan,
  ln: Math.log, log: Math.log10, log2: Math.log2, sqrt: Math.sqrt, abs: Math.abs, exp: Math.exp,
  floor: Math.floor, ceil: Math.ceil, round: (x) => Math.round(x), sign: Math.sign,
  sinh: Math.sinh, cosh: Math.cosh, tanh: Math.tanh, fact: (n) => { let r = 1; for (let i = 2; i <= n; i++) r *= i; return r; },
};
const CONSTS = { pi: Math.PI, π: Math.PI, e: Math.E, tau: Math.PI * 2 };

export function tokenize(src) {
  const out = []; let i = 0;
  const t = String(src).replace(/,/g, '.').replace(/×/g, '*').replace(/÷/g, '/').replace(/−/g, '-').replace(/\s+/g, '');
  while (i < t.length) {
    const c = t[i];
    if (/[0-9.]/.test(c)) { let j = i; while (j < t.length && /[0-9.]/.test(t[j])) j++; out.push({ t: 'num', v: parseFloat(t.slice(i, j)) }); i = j; continue; }
    if (/[a-zA-Z_π]/.test(c)) { let j = i; while (j < t.length && /[a-zA-Z_0-9π]/.test(t[j])) j++; out.push({ t: 'id', v: t.slice(i, j) }); i = j; continue; }
    if ('+-*/^%()!'.includes(c)) { out.push({ t: c }); i++; continue; }
    throw new Error(`Caractère invalide : « ${c} »`);
  }
  return out;
}

export function evalExpr(src, vars = {}) {
  let toks;
  try { toks = tokenize(src); } catch (e) { return { ok: false, error: e.message }; }
  if (!toks.length) return { ok: false, error: 'Expression vide' };
  let p = 0;
  const peek = () => toks[p];
  const eat = (t) => { const k = toks[p]; if (!k) return null; if (t && (k.t !== t && k.v !== t)) return null; p++; return k; };

  function parseExpr() { return parseAdd(); }
  function parseAdd() {
    let left = parseMul();
    while (peek() && (peek().t === '+' || peek().t === '-')) {
      const op = eat().t;
      const r = parseMul();
      left = op === '+' ? left + r : left - r;
    }
    return left;
  }
  function parseMul() {
    let left = parseUnary();
    while (peek() && (peek().t === '*' || peek().t === '/' || peek().t === '%')) {
      const op = eat().t;
      const r = parseUnary();
      if (op === '*') left *= r; else if (op === '/') { if (r === 0) throw new Error('Division par zéro'); left /= r; } else left %= r;
    }
    /* multiplication implicite : 2x */
    while (peek() && (peek().t === 'id' || peek().t === '(' || peek().t === 'num')) {
      const r = parseUnary();
      left *= r;
    }
    return left;
  }
  function parseUnary() {
    if (peek() && peek().t === '-') { eat('-'); return -parseUnary(); }
    if (peek() && peek().t === '+') { eat('+'); return parseUnary(); }
    return parsePow();
  }
  function parsePow() {
    const base = parseAtom();
    if (peek() && peek().t === '^') { eat('^'); const exp = parseUnary(); return Math.pow(base, exp); }
    return base;
  }
  function parseAtom() {
    const k = eat();
    if (!k) throw new Error('Expression incomplète');
    if (k.t === 'num') {
      if (peek() && peek().t === '!') { eat('!'); return FUNCS.fact(k.v); }
      return k.v;
    }
    if (k.t === '(') { const v = parseExpr(); if (!eat(')')) throw new Error('Parenthèse fermante manquante'); return v; }
    if (k.t === 'id') {
      const name = k.v;
      if (peek() && peek().t === '(') {
        eat('(');
        const args = [];
        if (peek() && peek().t !== ')') { args.push(parseExpr()); while (peek() && peek().t === ',') { eat(','); args.push(parseExpr()); } }
        if (!eat(')')) throw new Error('Parenthèse fermante manquante');
        const f = FUNCS[name];
        if (!f) throw new Error(`Fonction inconnue : ${name}`);
        const v = f(...args);
        if (Number.isNaN(v)) throw new Error('Résultat indéfini');
        return v;
      }
      if (name in vars) return Number(vars[name]);
      if (name in CONSTS) return CONSTS[name];
      if (name in FUNCS) throw new Error(`« ${name} » attend une parenthèse`);
      throw new Error(`Variable inconnue : ${name}`);
    }
    throw new Error('Expression invalide');
  }
  try {
    const v = parseExpr();
    if (p < toks.length) throw new Error('Expression mal formée');
    if (!Number.isFinite(v)) return { ok: false, error: 'Résultat non défini' };
    return { ok: true, value: v };
  } catch (e) { return { ok: false, error: e.message }; }
}


/** Évalue une expression et renvoie directement le nombre, ou lève une erreur. */
export function calcValue(src, vars = {}) {
  const r = evalExpr(src, vars);
  if (!r.ok) throw new Error(r.error || 'Expression invalide');
  return r.value;
}

/* ---------- utilitaires numériques ---------- */
export const nf = (x, d = 2) => {
  if (x == null || Number.isNaN(x)) return '—';
  const r = Math.abs(x) < 1e-12 ? 0 : x;
  const s = Number(r).toLocaleString('fr-FR', { maximumFractionDigits: d, minimumFractionDigits: 0 });
  return s.replace(/\u202f|\u00a0/g, ' ');
};
export const sign = (x) => (x > 0 ? 1 : x < 0 ? -1 : 0);
export function gcd(a, b) { a = Math.abs(a); b = Math.abs(b); while (b) { [a, b] = [b, a % b]; } return a || 1; }
export function simplifyFraction(n, d) {
  const s = sign(n) * sign(d); n = Math.abs(n); d = Math.abs(d);
  const g = gcd(n, d);
  return { n: s * n / g, d: d / g };
}
export function fracTex(n, d) { return d === 1 ? `${n}` : `\\frac{${n}}{${d}}`; }
export function gcdList(arr) { return arr.reduce((a, b) => gcd(a, b)); }
export function primes(n) { const out = []; for (let i = 2; i <= n; i++) { let ok = true; for (let j = 2; j * j <= i; j++) if (i % j === 0) { ok = false; break; } if (ok) out.push(i); } return out; }
export function simplifySqrt(n) {
  let outside = 1, inside = n;
  for (let i = 2; i * i <= inside; i++) { while (inside % (i * i) === 0) { inside /= i * i; outside *= i; } }
  return { outside, inside };
}
export function sqrtTex(n) {
  if (Number.isInteger(n) && n >= 0) {
    const r = Math.sqrt(n);
    if (Number.isInteger(r)) return `${r}`;
    const { outside, inside } = simplifySqrt(n);
    if (inside === 1) return `${outside}`;
    return outside !== 1 ? `${outside}\\sqrt{${inside}}` : `\\sqrt{${inside}}`;
  }
  return `\\sqrt{${nf(n)}}`;
}
export function scientificTex(x, digits = 3) {
  if (x === 0) return '0';
  const exp = Math.floor(Math.log10(Math.abs(x)));
  const man = x / Math.pow(10, exp);
  return `${Number(man.toFixed(digits)).toString().replace('.', ',')}\\times 10^{${exp}}`;
}
/* générateur pseudo-aléatoire déterministe (mulberry32) */
export function rng(seed) {
  let a = seed >>> 0;
  return function () {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export const pick = (rnd, arr) => arr[Math.floor(rnd() * arr.length)];
export const randInt = (rnd, a, b) => a + Math.floor(rnd() * (b - a + 1));
export function shuffle(rnd, arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
/* hash rapide pour identifiants stables de questions générées */
export function hash32(s) {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; }
  return h >>> 0;
}
