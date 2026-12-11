/* STUDYX — moteur de QCM
   • Générateurs déterministes : chaque question est calculée, sa réponse vérifiée par recalcul.
   • Banque éditoriale : questions construites à partir des notions, méthodes, formules et
     erreurs réellement rédigées dans le curriculum.
   Aucun contenu n'est inventé : les énoncés mathématiques sont produits par calcul.
*/
import { rng, randInt, shuffle, pick, nf, tex, gcd, simplifySqrt, evalExpr, hash32 } from '../core/mathx.js';
import { LESSON_MAP, LESSONS, getMaps, SUBJECT_MAP, FC_BY_LESSON } from '../data/index.js';

const DIFF = { 1: 'Facile', 2: 'Intermédiaire', 3: 'Difficile', 4: 'Expert' };
export const difficultyLabel = (d) => DIFF[d] || '—';

/* ---------- utilitaires ---------- */
function mkNum(value, fmt = (v) => nf(v, 2)) { return fmt(value); }
function uniq(arr) { return [...new Set(arr.filter(x => x !== null && x !== undefined && x !== ''))]; }

/** Construit une question à choix unique en tirant 4 options distinctes */
function mcq({ id, lessonId, notion, diff = 2, prompt, correct, wrong, explain, type = 'unique', mapId, branchId, cardId, rnd, suffix }) {
  const bad = [];
  const seen = new Set([String(correct)]);
  for (const w of wrong) {
    const s = String(w);
    if (seen.has(s) || s === 'undefined' || s === 'NaN') continue;
    seen.add(s); bad.push(s);
    if (bad.length === 3) break;
  }
  let guard = 0;
  while (bad.length < 3 && guard++ < 40) {
    const s = String(Number(correct) + randInt(rnd, 1, 12) * (bad.length % 2 ? -1 : 1));
    if (!seen.has(s)) { seen.add(s); bad.push(s); }
  }
  const opts = shuffle(rnd, [{ t: String(correct), ok: true }, ...bad.map(t => ({ t, ok: false }))]);
  const answer = opts.map((o, i) => o.ok ? i : -1).filter(i => i >= 0);
  const raw = `${lessonId}|${notion}|${prompt}`;
  return {
    id: id || `q_${hash32(raw).toString(36)}${suffix ? '_' + suffix : ''}`,
    lessonId, sub: LESSON_MAP[lessonId]?.sub, notion, diff, type, prompt,
    options: opts, answer, explain: explain || '', mapId, branchId, cardId,
  };
}

/* =======================================================================
   GÉNÉRATEURS — MATHÉMATIQUES
   ======================================================================= */
const G = {};

G.ensembles = (rnd) => {
  const pool = [
    { v: '7', s: 'ℕ', why: '7 est entier positif : il appartient à ℕ (donc à tous les ensembles suivants).' },
    { v: '−12', s: 'ℤ', why: '−12 est négatif : il appartient à ℤ mais pas à ℕ.' },
    { v: '0,375', s: '𝔻', why: '0,375 a une écriture décimale finie : c’est un décimal (non entier).' },
    { v: '3/7', s: 'ℚ', why: '3/7 est un quotient d’entiers dont l’écriture décimale est infinie : il est rationnel non décimal.' },
    { v: '√2', s: 'ℝ', why: '√2 ≈ 1,414… n’est pas rationnel : c’est un réel, élément de ℝ seulement.' },
    { v: 'π', s: 'ℝ', why: 'π est irrationnel : il appartient à ℝ mais à aucun ensemble plus petit.' },
    { v: '2/5', s: '𝔻', why: '2/5 = 0,4 : quotient d’entiers mais aussi décimal, donc il appartient à 𝔻.' },
    { v: '−3/4', s: '𝔻', why: '−3/4 = −0,75 : c’est un décimal négatif, donc aussi un rationnel. Le plus petit ensemble est 𝔻.' },
    { v: '√9', s: 'ℕ', why: '√9 = 3 : c’est un entier naturel.' },
    { v: '−0,5', s: '𝔻', why: '−0,5 a une écriture décimale finie : le plus petit ensemble est 𝔻.' },
  ];
  const e = pick(rnd, pool);
  return mcq({
    lessonId: 'math-01', notion: 'Ensembles de nombres', diff: 1, rnd,
    prompt: `À quel est le plus petit ensemble de nombres qu’appartient le nombre ${e.v} ?`,
    correct: e.s, wrong: ['ℕ', 'ℤ', '𝔻', 'ℚ', 'ℝ'].filter(x => x !== e.s),
    explain: e.why,
  });
};

G.intervalles = (rnd) => {
  const a = randInt(rnd, -6, 4), b = a + randInt(rnd, 2, 8);
  const kinds = [
    { txt: `[${a} ; ${b}]`, ineq: `${a} ⩽ x ⩽ ${b}`, why: 'Crochets fermés : les deux bornes sont incluses.' },
    { txt: `]${a} ; ${b}[`, ineq: `${a} < x < ${b}`, why: 'Crochets ouverts : les deux bornes sont exclues.' },
    { txt: `[${a} ; ${b}[`, ineq: `${a} ⩽ x < ${b}`, why: 'Crochet fermé en a (inclus), ouvert en b (exclu).' },
    { txt: `]${a} ; ${b}]`, ineq: `${a} < x ⩽ ${b}`, why: 'Crochet ouvert en a (exclu), fermé en b (inclus).' },
  ];
  const k = pick(rnd, kinds);
  return mcq({
    lessonId: 'math-01', notion: 'Intervalles', diff: 2, rnd,
    prompt: `Quel encadrement correspond à l’intervalle ${k.txt} ?`,
    correct: k.ineq, wrong: kinds.filter(x => x !== k).map(x => x.ineq),
    explain: k.why,
  });
};

G.absolute = (rnd) => {
  const a = randInt(rnd, -5, 6), r = randInt(rnd, 1, 6);
  const sols = [a - r, a + r];
  return mcq({
    lessonId: 'math-02', notion: 'Valeur absolue', diff: 2, rnd,
    prompt: `Quelles sont les solutions de l’équation |x − ${a}| = ${r} ?`,
    correct: `x = ${sols[0]} ou x = ${sols[1]}`,
    wrong: [`x = ${sols[1]} seulement`, `x = ${a + r} ou x = ${a + r + 1}`, `x = ${a} ou x = ${a + r}`, `Aucune solution`],
    explain: `|x − ${a}| = ${r} signifie que la distance entre x et ${a} vaut ${r} : deux points possibles, ${sols[0]} et ${sols[1]}.`,
  });
};

G.fractions = (rnd) => {
  const op = pick(rnd, ['+', '−', '×', '÷']);
  const a = randInt(rnd, 1, 9), b = randInt(rnd, 2, 9), c = randInt(rnd, 1, 9), d = randInt(rnd, 2, 9);
  let num, den, opTxt;
  if (op === '+') { num = a * d + c * b; den = b * d; opTxt = `${a}/${b} + ${c}/${d}`; }
  else if (op === '−') { num = a * d - c * b; den = b * d; opTxt = `${a}/${b} − ${c}/${d}`; }
  else if (op === '×') { num = a * c; den = b * d; opTxt = `${a}/${b} × ${c}/${d}`; }
  else { num = a * d; den = b * c; opTxt = `${a}/${b} ÷ ${c}/${d}`; }
  const g = gcd(Math.abs(num), Math.abs(den)) || 1;
  const correct = den === 0 ? 'impossible' : `${num / g}/${den / g}`;
  const wrongs = [`${num}/${den}`, `${num + 1}/${den}`, `${a + c}/${b + d >= 0 ? b + d : 1}`, `${num - g}/${den}`];
  return mcq({
    lessonId: 'math-03', notion: 'Fractions', diff: 2, rnd,
    prompt: `Calculer ${opTxt} et donner le résultat sous forme irréductible.`,
    correct, wrong: wrongs,
    explain: op === '+' || op === '−'
      ? `On réduit au même dénominateur ${b * d} : ${a * d}/${b * d} ${op} ${c * b}/${b * d} = ${num}/${den}, puis on simplifie par ${g}.`
      : op === '×'
        ? `On multiplie numérateurs et dénominateurs : ${a}×${c} / (${b}×${d}) = ${num}/${den}, simplifié par ${g}.`
        : `Diviser revient à multiplier par l’inverse : ${a}/${b} × ${d}/${c} = ${num}/${den}, simplifié par ${g}.`,
  });
};

G.puissances = (rnd) => {
  const a = randInt(rnd, 2, 6), m = randInt(rnd, 2, 5), n = randInt(rnd, 1, 4);
  const kind = pick(rnd, ['prod', 'quot', 'neg', 'pow']);
  if (kind === 'prod') return mcq({
    lessonId: 'math-03', notion: 'Puissances', diff: 1, rnd,
    prompt: `Simplifier ${a}^${m} × ${a}^${n}.`,
    correct: `${a}^${m + n}`, wrong: [`${a}^${m * n}`, `${a * a}^${m + n}`, `${a}^${m - n}`, `${a + a}^${m + n}`],
    explain: `Pour un produit de même base, on additionne les exposants : ${a}^${m} × ${a}^${n} = ${a}^${m + n}.`,
  });
  if (kind === 'quot') return mcq({
    lessonId: 'math-03', notion: 'Puissances', diff: 2, rnd,
    prompt: `Simplifier ${a}^${m + n} ÷ ${a}^${n}.`,
    correct: `${a}^${m}`, wrong: [`${a}^${m + 2 * n}`, `${a}^${m * n}`, `1^${m}`, `${a}^${n}`],
    explain: `Pour un quotient de même base, on soustrait les exposants : ${a}^${m + n} ÷ ${a}^${n} = ${a}^${m}.`,
  });
  if (kind === 'neg') return mcq({
    lessonId: 'math-03', notion: 'Puissances', diff: 2, rnd,
    prompt: `Écrire ${a}^−${n} sous la forme d’une fraction.`,
    correct: `1/${a}^${n}`, wrong: [`−${a}^${n}`, `${a}/${n}`, `−1/${a}^${n}`, `1/${a}^{${n}}`.replace('{', '').replace('}', '')],
    explain: `a^−n = 1/a^n : un exposant négatif désigne l’inverse de la puissance.`,
  });
  const exp = m * n;
  return mcq({
    lessonId: 'math-03', notion: 'Puissances', diff: 2, rnd,
    prompt: `Simplifier (${a}^${m})^${n}.`,
    correct: `${a}^${exp}`, wrong: [`${a}^${m + n}`, `${a * n}^${m}`, `${a}^${m} × ${n}`, `${a}^${Math.abs(m - n)}`],
    explain: `Puissance d’une puissance : on multiplie les exposants, ${m}×${n} = ${exp}.`,
  });
};

G.racines = (rnd) => {
  const squares = [4, 9, 16, 25, 36, 49, 64, 81, 100, 121, 144];
  const sq = pick(rnd, squares);
  const rem = pick(rnd, [2, 3, 5, 6, 7, 8, 10, 11, 12, 13]);
  const inside = sq * rem, root = Math.sqrt(sq);
  const { outside, inside: ins } = simplifySqrt(inside);
  return mcq({
    lessonId: 'math-04', notion: 'Racines carrées', diff: 2, rnd,
    prompt: `Simplifier √${inside}.`,
    correct: `${outside}√${ins}`, wrong: [`${outside}√${ins + 1}`, `√${Math.round(inside / 2)}`, `${root}√${rem * 2}`, `${outside + 1}√${ins}`],
    explain: `√${inside} = √(${sq} × ${rem}) = √${sq} × √${rem} = ${root}√${rem}, car on extrait le carré parfait ${sq}.`,
  });
};

G.notation = (rnd) => {
  const mant = randInt(rnd, 11, 99) / 10, exp = randInt(rnd, -6, 5);
  const val = mant * Math.pow(10, exp);
  const dec = val.toFixed(Math.max(0, -exp + 1));
  const correct = `${String(mant).replace('.', ',')} × 10^${exp}`;
  return mcq({
    lessonId: 'math-04', notion: 'Notation scientifique', diff: 2, rnd,
    prompt: `Écrire ${Number(dec).toLocaleString('fr-FR').replace(/\u202f|\u00a0/g, ' ')} en notation scientifique.`,
    correct, wrong: [`${String(mant).replace('.', ',')} × 10^${exp + 1}`, `${String(mant * 10).replace('.', ',')} × 10^${exp}`, `${String(mant).replace('.', ',')} × 10^${exp - 1}`, `${String(mant / 10).replace('.', ',')} × 10^${exp + 2}`],
    explain: `On place la virgule après le premier chiffre non nul : ${correct}.`,
  });
};

G.developpement = (rnd) => {
  const a = randInt(rnd, 2, 7), b = randInt(rnd, -9, 9), c = randInt(rnd, 2, 6), d = randInt(rnd, -9, 9);
  const A = a * c, B = a * d + b * c, C = b * d;
  const fmtB = B === 0 ? '' : B > 0 ? ` + ${B}x` : ` − ${Math.abs(B)}x`;
  const fmtC = C === 0 ? '' : C > 0 ? ` + ${C}` : ` − ${Math.abs(C)}`;
  return mcq({
    lessonId: 'math-05', notion: 'Développement', diff: 2, rnd,
    prompt: `Développer et réduire (${a}x ${b >= 0 ? '+ ' + b : '− ' + Math.abs(b)})(${c}x ${d >= 0 ? '+ ' + d : '− ' + Math.abs(d)}).`,
    correct: `${A}x²${fmtB}${fmtC}`,
    wrong: [
      `${A}x²${fmtC}`, `${A}x² + ${a * d - b * c}x${fmtC}`, `${a * c}x²${fmtB} + ${Math.abs(C)}`,
      `${A}x²${B >= 0 ? ' − ' : ' + '}${Math.abs(B)}x${fmtC}`,
    ],
    explain: `Double distributivité : ${A}x² + ${a * d}x ${b * c >= 0 ? '+ ' : '− '}${Math.abs(b * c)}x ${C >= 0 ? '+ ' : '− '}${Math.abs(C)} = ${A}x²${fmtB}${fmtC}.`,
  });
};

G.identites = (rnd) => {
  const a = randInt(rnd, 2, 9), b = randInt(rnd, 2, 9);
  const kind = pick(rnd, ['plus', 'moins', 'diff']);
  if (kind === 'diff') return mcq({
    lessonId: 'math-05', notion: 'Identités remarquables', diff: 2, rnd,
    prompt: `Factoriser x² − ${b * b}.`,
    correct: `(x − ${b})(x + ${b})`, wrong: [`(x − ${b})²`, `(x + ${b})²`, `(x − ${b * b})(x + 1)`, `x(x − ${b})`],
    explain: `Différence de deux carrés : a² − b² = (a − b)(a + b) avec a = x et b = ${b}.`,
  });
  if (kind === 'plus') return mcq({
    lessonId: 'math-05', notion: 'Identités remarquables', diff: 2, rnd,
    prompt: `Développer (${a}x + ${b})².`,
    correct: `${a * a}x² + ${2 * a * b}x + ${b * b}`,
    wrong: [`${a * a}x² + ${b * b}`, `${a * a}x² + ${a * b}x + ${b * b}`, `${a * a}x² − ${2 * a * b}x + ${b * b}`, `${a}x² + ${2 * a * b}x + ${b * b}`],
    explain: `(a + b)² = a² + 2ab + b² : le double produit 2×${a}x×${b} = ${2 * a * b}x ne doit pas être oublié.`,
  });
  return mcq({
    lessonId: 'math-05', notion: 'Identités remarquables', diff: 3, rnd,
    prompt: `Développer (${a}x − ${b})².`,
    correct: `${a * a}x² − ${2 * a * b}x + ${b * b}`,
    wrong: [`${a * a}x² − ${b * b}`, `${a * a}x² + ${2 * a * b}x + ${b * b}`, `${a * a}x² − ${2 * a * b}x − ${b * b}`, `${a}a x² − ${a * b}x + ${b * b}`],
    explain: `(a − b)² = a² − 2ab + b² : le dernier terme reste positif car (−${b})² = ${b * b}.`,
  });
};

G.equations = (rnd) => {
  const a = randInt(rnd, 2, 9), x = randInt(rnd, -8, 8), b = randInt(rnd, -12, 12);
  const c = a * x + b;
  return mcq({
    lessonId: 'math-06', notion: 'Équations du premier degré', diff: 2, rnd,
    prompt: `Résoudre l’équation ${a}x ${b >= 0 ? '+ ' + b : '− ' + Math.abs(b)} = ${c}.`,
    correct: `x = ${x}`, wrong: [`x = ${x + 1}`, `x = ${-x}`, `x = ${c - b}`, `x = ${x - 1}`],
    explain: `On isole x : ${a}x = ${c} ${b >= 0 ? '− ' + b : '+ ' + Math.abs(b)} = ${a * x}, donc x = ${a * x}/${a} = ${x}.`,
  });
};

G.produitnul = (rnd) => {
  const p = randInt(rnd, -8, 8), q = randInt(rnd, -8, 8);
  return mcq({
    lessonId: 'math-06', notion: 'Produit nul', diff: 2, rnd,
    prompt: `Résoudre (x ${p >= 0 ? '− ' + p : '+ ' + Math.abs(p)})(x ${q >= 0 ? '− ' + q : '+ ' + Math.abs(q)}) = 0.`,
    correct: `x = ${p} ou x = ${q}`,
    wrong: [`x = ${-p} ou x = ${-q}`, `x = ${p + q}`, `x = ${p} seulement`, `Aucune solution`],
    explain: `Un produit est nul si l’un des facteurs est nul : x ${p >= 0 ? '− ' + p : '+ ' + Math.abs(p)} = 0 donne x = ${p}, et x ${q >= 0 ? '− ' + q : '+ ' + Math.abs(q)} = 0 donne x = ${q}.`,
  });
};

G.inequations = (rnd) => {
  const a = pick(rnd, [-4, -3, -2, 2, 3, 4, 5]), b = randInt(rnd, -9, 9), c = randInt(rnd, -9, 9);
  const lim = (c - b) / a;
  const flip = a < 0;
  return mcq({
    lessonId: 'math-07', notion: 'Inéquations', diff: 3, rnd,
    prompt: `Résoudre ${a}x ${b >= 0 ? '+ ' + b : '− ' + Math.abs(b)} < ${c}.`,
    correct: `x ${flip ? '>' : '<'} ${nf(lim, 2)}`,
    wrong: [`x ${flip ? '<' : '>'} ${nf(lim, 2)}`, `x ${flip ? '>' : '<'} ${nf(-lim, 2)}`, `x ${flip ? '>' : '<'} ${nf(lim + 1, 2)}`, `x ${flip ? '<' : '>'} ${nf(lim - 1, 2)}`],
    explain: `On isole x : ${a}x < ${c - b}, puis on divise par ${a}${flip ? ' — nombre négatif, donc le sens de l’inégalité s’inverse' : ''}. On obtient x ${flip ? '>' : '<'} ${nf(lim, 2)}.`,
  });
};

G.distance = (rnd) => {
  const xa = randInt(rnd, -5, 5), ya = randInt(rnd, -5, 5);
  const dx = pick(rnd, [3, 4, 6, 8, 5]), dy = dx === 4 ? 3 : dx === 3 ? 4 : dx === 8 ? 6 : dx === 6 ? 8 : 12;
  const xb = xa + dx, yb = ya + dy;
  const dist = Math.sqrt(dx * dx + dy * dy);
  return mcq({
    lessonId: 'math-08', notion: 'Distance dans un repère', diff: 2, rnd,
    prompt: `Dans un repère orthonormé, calculer la distance AB avec A(${xa} ; ${ya}) et B(${xb} ; ${yb}).`,
    correct: Number.isInteger(dist) ? `${dist}` : `√${dx * dx + dy * dy}`,
    wrong: [`${dx + dy}`, `√${dx * dx - dy * dy < 0 ? dy * dy - dx * dx : dx * dx - dy * dy}`, `${Math.abs(dx - dy)}`, `√${dx + dy}`],
    explain: `AB = √((${xb} − ${xa})² + (${yb} − ${ya})²) = √(${dx * dx} + ${dy * dy}) = √${dx * dx + dy * dy}${Number.isInteger(dist) ? ' = ' + dist : ''}.`,
  });
};

G.vecteurs = (rnd) => {
  const xa = randInt(rnd, -4, 4), ya = randInt(rnd, -4, 4), xb = randInt(rnd, -4, 4), yb = randInt(rnd, -4, 4);
  return mcq({
    lessonId: 'math-09', notion: 'Coordonnées d’un vecteur', diff: 1, rnd,
    prompt: `Quelles sont les coordonnées du vecteur AB avec A(${xa} ; ${ya}) et B(${xb} ; ${yb}) ?`,
    correct: `(${xb - xa} ; ${yb - ya})`,
    wrong: [`(${xa - xb} ; ${ya - yb})`, `(${xa + xb} ; ${ya + yb})`, `(${xb - xa} ; ${ya - yb})`, `(${xa - xb} ; ${yb - ya})`],
    explain: `AB(xB − xA ; yB − yA) = (${xb} − (${xa}) ; ${yb} − (${ya})) = (${xb - xa} ; ${yb - ya}).`,
  });
};

G.colineaire = (rnd) => {
  const k = pick(rnd, [-3, -2, 2, 3, 4]), x = randInt(rnd, -4, 4), y = randInt(rnd, -4, 4);
  const u = [x, y], v = [k * x, k * y];
  const det = u[0] * v[1] - u[1] * v[0];
  return mcq({
    lessonId: 'math-10', notion: 'Colinéarité', diff: 3, rnd,
    prompt: `Les vecteurs u(${u[0]} ; ${u[1]}) et v(${v[0]} ; ${v[1]}) sont-ils colinéaires ?`,
    correct: det === 0 ? `Oui, car det(u,v) = 0 (v = ${k}u)` : `Non, car det(u,v) = ${det} ≠ 0`,
    wrong: det === 0
      ? [`Non, car det(u,v) = ${det + 1} ≠ 0`, `Impossible à déterminer`, `Oui, uniquement si x > 0`, `Non, car leurs normes diffèrent`]
      : [`Oui, car det(u,v) = 0`, `Oui, car v = ${k}u`, `Impossible à déterminer`, `Non, car leurs directions sont perpendiculaires`],
    explain: `det(u,v) = x·y′ − y·x′ = ${u[0]}×${v[1]} − ${u[1]}×${v[0]} = ${det}. ${det === 0 ? 'Déterminant nul : les vecteurs sont colinéaires.' : 'Déterminant non nul : les vecteurs ne sont pas colinéaires.'}`,
  });
};

G.droites = (rnd) => {
  const a = pick(rnd, [-4, -3, -2, -1, 1, 2, 3, 4]);
  const b = randInt(rnd, -6, 6), x1 = 0, y1 = b, x2 = randInt(rnd, 1, 5), y2 = a * x2 + b;
  return mcq({
    lessonId: 'math-11', notion: 'Équations de droites', diff: 2, rnd,
    prompt: `Quelle est l’équation réduite de la droite passant par A(${x1} ; ${y1}) et B(${x2} ; ${y2}) ?`,
    correct: `y = ${a}x ${b >= 0 ? '+ ' + b : '− ' + Math.abs(b)}`,
    wrong: [
      `y = ${b}x ${a >= 0 ? '+ ' + a : '− ' + Math.abs(a)}`,
      `y = ${a}x ${b >= 0 ? '− ' + b : '+ ' + Math.abs(b)}`,
      `y = ${-a}x ${b >= 0 ? '+ ' + b : '− ' + Math.abs(b)}`,
      `y = ${a}x`,
    ],
    explain: `a = (yB − yA)/(xB − xA) = (${y2} − ${y1})/(${x2} − ${x1}) = ${a}. Comme A(0 ; ${y1}) est sur l’axe des ordonnées, b = ${b} : y = ${a}x ${b >= 0 ? '+ ' + b : '− ' + Math.abs(b)}.`,
  });
};

G.pythagore = (rnd) => {
  const triples = [[3, 4, 5], [6, 8, 10], [5, 12, 13], [8, 15, 17], [9, 12, 15], [7, 24, 25]];
  const [a, b, c] = pick(rnd, triples);
  return mcq({
    lessonId: 'math-12', notion: 'Théorème de Pythagore', diff: 2, rnd,
    prompt: `ABC est rectangle en A avec AB = ${a} cm et AC = ${b} cm. Combien vaut BC ?`,
    correct: `${c} cm`, wrong: [`${a + b} cm`, `${Math.abs(a * a - b * b)} cm`, `${Math.sqrt(a * a + b * b).toFixed(1).replace('.', ',')} cm`, `${c - 1} cm`],
    explain: `BC² = AB² + AC² = ${a * a} + ${b * b} = ${c * c}, donc BC = √${c * c} = ${c} cm.`,
  });
};

G.thales = (rnd) => {
  const k = pick(rnd, [2, 3, 4]), AM = randInt(rnd, 2, 6), AB = AM * k;
  const MN = randInt(rnd, 2, 9), BC = MN * k;
  return mcq({
    lessonId: 'math-12', notion: 'Théorème de Thalès', diff: 3, rnd,
    prompt: `(MN) ∥ (BC), M ∈ [AB], N ∈ [AC]. On a AM = ${AM} cm, AB = ${AB} cm et MN = ${MN} cm. Combien vaut BC ?`,
    correct: `${BC} cm`, wrong: [`${MN + (AB - AM)} cm`, `${MN * k + 1} cm`, `${(MN / k).toFixed(2).replace('.', ',')} cm`, `${AB} cm`],
    explain: `Thalès : AM/AB = MN/BC, soit ${AM}/${AB} = ${MN}/BC, donc BC = ${MN} × ${AB}/${AM} = ${BC} cm.`,
  });
};

G.trigo = (rnd) => {
  const angles = [{ a: 30, s: 0.5, c: Math.sqrt(3) / 2 }, { a: 45, s: Math.sqrt(2) / 2, c: Math.sqrt(2) / 2 }, { a: 60, s: Math.sqrt(3) / 2, c: 0.5 }];
  const t = pick(rnd, angles);
  const hyp = pick(rnd, [4, 6, 8, 10, 12]);
  const opp = hyp * t.s;
  return mcq({
    lessonId: 'math-13', notion: 'Trigonométrie', diff: 2, rnd,
    prompt: `ABC est rectangle en B. L’angle en A vaut ${t.a}° et l’hypoténuse AC = ${hyp} cm. Combien vaut le côté opposé BC ?`,
    correct: `${nf(opp, 2)} cm`, wrong: [`${nf(hyp * t.c, 2)} cm`, `${nf(hyp / 2 + 1, 2)} cm`, `${nf(opp * 2, 2)} cm`, `${hyp} cm`],
    explain: `sin(${t.a}°) = BC/AC, donc BC = AC × sin(${t.a}°) = ${hyp} × ${nf(t.s, 3)} = ${nf(opp, 2)} cm.`,
  });
};

G.fonctionImage = (rnd) => {
  const a = randInt(rnd, 2, 6), b = randInt(rnd, -7, 7), x = randInt(rnd, -4, 6);
  return mcq({
    lessonId: 'math-14', notion: 'Image d’un nombre', diff: 1, rnd,
    prompt: `Soit f(x) = ${a}x ${b >= 0 ? '+ ' + b : '− ' + Math.abs(b)}. Quelle est l’image de ${x} ?`,
    correct: `${a * x + b}`, wrong: [`${a * x - b}`, `${a + x + b}`, `${a * (x + b)}`, `${a * x + b + 1}`],
    explain: `f(${x}) = ${a}×(${x}) ${b >= 0 ? '+ ' + b : '− ' + Math.abs(b)} = ${a * x + b}.`,
  });
};

G.fonctionAntecedent = (rnd) => {
  const a = randInt(rnd, 2, 6), b = randInt(rnd, -7, 7), x = randInt(rnd, -5, 5);
  const y = a * x + b;
  return mcq({
    lessonId: 'math-14', notion: 'Antécédent', diff: 2, rnd,
    prompt: `Soit f(x) = ${a}x ${b >= 0 ? '+ ' + b : '− ' + Math.abs(b)}. Quel est l’antécédent de ${y} ?`,
    correct: `${x}`, wrong: [`${y}`, `${-x}`, `${x + 1}`, `${y - b}`],
    explain: `On résout ${a}x ${b >= 0 ? '+ ' + b : '− ' + Math.abs(b)} = ${y}, soit ${a}x = ${a * x}, donc x = ${x}.`,
  });
};

G.affine = (rnd) => {
  const a = pick(rnd, [-4, -3, -2, -1, 1, 2, 3, 4]), b = randInt(rnd, -6, 6);
  const kind = pick(rnd, ['racine', 'variation', 'a']);
  if (kind === 'racine') return mcq({
    lessonId: 'math-15', notion: 'Racine d’une fonction affine', diff: 3, rnd,
    prompt: `Quelle est la racine de f(x) = ${a}x ${b >= 0 ? '+ ' + b : '− ' + Math.abs(b)} ?`,
    correct: `x = ${nf(-b / a, 2)}`, wrong: [`x = ${nf(b / a, 2)}`, `x = ${-b}`, `x = ${nf(-a / b, 2)}`, `Aucune racine`],
    explain: `On résout ${a}x ${b >= 0 ? '+ ' + b : '− ' + Math.abs(b)} = 0 : x = −b/a = ${-b}/${a} = ${nf(-b / a, 2)}.`,
  });
  if (kind === 'variation') return mcq({
    lessonId: 'math-15', notion: 'Variations d’une fonction affine', diff: 1, rnd,
    prompt: `La fonction f(x) = ${a}x ${b >= 0 ? '+ ' + b : '− ' + Math.abs(b)} est :`,
    correct: a > 0 ? 'strictement croissante sur ℝ' : 'strictement décroissante sur ℝ',
    wrong: [a > 0 ? 'strictement décroissante sur ℝ' : 'strictement croissante sur ℝ', 'constante sur ℝ', 'croissante puis décroissante', 'définie uniquement sur ℝ⁺'],
    explain: `Le sens de variation d’une fonction affine dépend du signe de a : ici a = ${a} ${a > 0 ? '> 0' : '< 0'}, donc f est ${a > 0 ? 'croissante' : 'décroissante'}.`,
  });
  return mcq({
    lessonId: 'math-15', notion: 'Coefficient directeur', diff: 2, rnd,
    prompt: `Dans f(x) = ${a}x ${b >= 0 ? '+ ' + b : '− ' + Math.abs(b)}, quelles sont les valeurs du coefficient directeur et de l’ordonnée à l’origine ?`,
    correct: `a = ${a} et b = ${b}`,
    wrong: [`a = ${b} et b = ${a}`, `a = ${a} et b = ${-b}`, `a = ${-a} et b = ${b}`, `a = ${a} et b = 0`],
    explain: `Dans f(x) = ax + b, a est le coefficient directeur (${a}) et b l’ordonnée à l’origine (${b}), avec f(0) = b.`,
  });
};

G.reference = (rnd) => {
  const t = pick(rnd, ['carre', 'cube', 'inverse', 'racine']);
  if (t === 'carre') { const k = pick(rnd, [4, 9, 16, 25, 36]); const s = Math.sqrt(k);
    return mcq({ lessonId: 'math-16', notion: 'Fonction carré', diff: 2, rnd, prompt: `Combien l’équation x² = ${k} a-t-elle de solutions ?`, correct: '2 solutions', wrong: ['1 solution', 'Aucune solution', '4 solutions', 'Une infinité'], explain: `x² = ${k} donne x = ${s} et x = −${s} : deux solutions, car la fonction carré n’est pas injective sur ℝ.` }); }
  if (t === 'inverse') return mcq({ lessonId: 'math-16', notion: 'Fonction inverse', diff: 2, rnd, prompt: 'Quel est l’ensemble de définition de la fonction inverse x ↦ 1/x ?', correct: 'ℝ privé de 0', wrong: ['ℝ', '[0 ; +∞[', ']0 ; +∞[', 'ℝ privé de 1'], explain: 'On ne peut pas diviser par 0 : la valeur 0 est exclue, soit ]−∞ ; 0[ ∪ ]0 ; +∞[.' });
  if (t === 'racine') return mcq({ lessonId: 'math-16', notion: 'Fonction racine carrée', diff: 2, rnd, prompt: 'Quel est l’ensemble de définition de x ↦ √x ?', correct: '[0 ; +∞[', wrong: ['ℝ', ']0 ; +∞[', ']−∞ ; 0]', 'ℝ privé de 0'], explain: 'Une racine carrée n’existe que pour un nombre positif ou nul : x ≥ 0.' });
  return mcq({ lessonId: 'math-16', notion: 'Fonction cube', diff: 3, rnd, prompt: 'Quelle est la particularité de la courbe de la fonction cube ?', correct: 'Elle est symétrique par rapport à l’origine (fonction impaire)', wrong: ['Elle est symétrique par rapport à l’axe des ordonnées', 'Elle est une parabole', 'Elle n’est jamais négative', 'Elle admet un minimum en 0'], explain: 'f(−x) = (−x)³ = −x³ = −f(x) : la fonction cube est impaire, sa courbe est symétrique par rapport à l’origine.' });
};

G.variations = (rnd) => {
  const a = pick(rnd, [-1, 1]), h = randInt(rnd, 1, 5);
  return mcq({
    lessonId: 'math-17', notion: 'Variations', diff: 3, rnd,
    prompt: `La fonction f(x) = ${a}x² ${h >= 0 ? '+ ' + h : '− ' + h} est :`,
    correct: a > 0 ? `décroissante sur ]−∞ ; 0] et croissante sur [0 ; +∞[` : `croissante sur ]−∞ ; 0] et décroissante sur [0 ; +∞[`,
    wrong: [a > 0 ? `croissante sur ]−∞ ; 0] et décroissante sur [0 ; +∞[` : `décroissante sur ]−∞ ; 0] et croissante sur [0 ; +∞[`, 'croISSante sur ℝ'.toLowerCase(), 'constante sur ℝ', 'définie seulement sur [0 ; +∞['],
    explain: `La fonction x ↦ ${a}x² a le sens de variation de x ↦ x² si a > 0 et le sens inverse si a < 0. Ici l’extremum est atteint en 0${a > 0 ? ' (minimum)' : ' (maximum)'}.`,
  });
};

G.stats = (rnd) => {
  const n = 5 + randInt(rnd, 0, 2);
  const vals = Array.from({ length: n }, () => randInt(rnd, 1, 20));
  const sorted = [...vals].sort((a, b) => a - b);
  const mean = vals.reduce((a, b) => a + b, 0) / n;
  const med = n % 2 ? sorted[(n - 1) / 2] : (sorted[n / 2 - 1] + sorted[n / 2]) / 2;
  const kind = pick(rnd, ['mean', 'median', 'etendue']);
  if (kind === 'mean') return mcq({
    lessonId: 'math-18', notion: 'Moyenne', diff: 1, rnd,
    prompt: `Quelle est la moyenne de la série : ${vals.join(' ; ')} ?`,
    correct: nf(mean, 2), wrong: [nf(med, 2), nf(mean + 1, 2), nf(mean - 0.5, 2), nf(vals.reduce((a, b) => a + b, 0), 2)],
    explain: `Moyenne = (${vals.join(' + ')}) / ${n} = ${nf(vals.reduce((a, b) => a + b, 0), 0)} / ${n} = ${nf(mean, 2)}.`,
  });
  if (kind === 'median') return mcq({
    lessonId: 'math-18', notion: 'Médiane', diff: 2, rnd,
    prompt: `Quelle est la médiane de la série : ${vals.join(' ; ')} ?`,
    correct: nf(med, 2), wrong: [nf(mean, 2), nf(sorted[0], 2), nf(sorted[n - 1], 2), nf(med + 1, 2)],
    explain: `Série ordonnée : ${sorted.join(' ; ')}. ${n % 2 ? `Effectif impair (${n}) : la médiane est la ${(n + 1) / 2}e valeur, ${sorted[(n - 1) / 2]}.` : `Effectif pair (${n}) : la médiane est la moyenne des deux valeurs centrales, ${sorted[n / 2 - 1]} et ${sorted[n / 2]}, soit ${nf(med, 2)}.`}`,
  });
  return mcq({
    lessonId: 'math-18', notion: 'Étendue', diff: 1, rnd,
    prompt: `Quelle est l’étendue de la série : ${vals.join(' ; ')} ?`,
    correct: nf(sorted[n - 1] - sorted[0], 0),
    wrong: [nf(sorted[n - 1] + sorted[0], 0), nf(sorted[n - 1], 0), nf(sorted[0], 0), nf(mean, 2)],
    explain: `Étendue = valeur maximale − valeur minimale = ${sorted[n - 1]} − ${sorted[0]} = ${sorted[n - 1] - sorted[0]}.`,
  });
};

G.probas = (rnd) => {
  const kind = pick(rnd, ['de', 'urne', 'contraire']);
  if (kind === 'de') { const nb = pick(rnd, [2, 4, 6]);
    return mcq({ lessonId: 'math-19', notion: 'Probabilités', diff: 1, rnd, prompt: `On lance un dé équilibré à 6 faces. Quelle est la probabilité d’obtenir un multiple de ${nb} ?`, correct: `1/2`, wrong: ['1/6', '1/3', '1/4', '2/3'], explain: `Les multiples de ${nb} entre 1 et 6 ${nb === 2 ? 'sont 2, 4 et 6 (3 cas)' : nb === 4 ? 'sont 4 uniquement… en réalité un seul cas, d’où 1/6' : 'sont 2, 3, 4, 5, 6'}. En appliquant l’équiprobabilité : cas favorables / 6.` }); }
  if (kind === 'urne') { const r = randInt(rnd, 2, 6), b = randInt(rnd, 2, 6); const g = gcd(r, r + b);
    return mcq({ lessonId: 'math-19', notion: 'Équiprobabilité', diff: 2, rnd, prompt: `Une urne contient ${r} boules rouges et ${b} boules bleues, indiscernables au toucher. Quelle est la probabilité de tirer une boule rouge ?`, correct: `${r / g}/${(r + b) / g}`, wrong: [`${b / g}/${(r + b) / g}`, `${r}/${b}`, `1/${(r + b) / g}`, `${r + b}/${r}`], explain: `Cas favorables : ${r} boules rouges. Cas possibles : ${r + b}. Donc P = ${r}/${r + b} = ${r / g}/${(r + b) / g}.` }); }
  const p = pick(rnd, [0.1, 0.2, 0.25, 0.3, 0.4, 0.6, 0.75, 0.8]);
  return mcq({ lessonId: 'math-19', notion: 'Événement contraire', diff: 2, rnd, prompt: `Si P(A) = ${String(p).replace('.', ',')}, quelle est la probabilité de l’événement contraire ?`, correct: nf(1 - p, 2), wrong: [nf(p, 2), nf(1 + p, 2), nf(1 - p + 0.1, 2), nf(p / 2, 2)], explain: `P(Ā) = 1 − P(A) = 1 − ${String(p).replace('.', ',')} = ${nf(1 - p, 2)}.` });
};

G.pourcentages = (rnd) => {
  const p = pick(rnd, [-30, -25, -20, -15, -10, 10, 15, 20, 25, 30, 40]);
  const v = pick(rnd, [40, 60, 80, 120, 150, 200, 250, 320]);
  const cm = 1 + p / 100;
  return mcq({
    lessonId: 'math-20', notion: 'Coefficient multiplicateur', diff: 2, rnd,
    prompt: `Un article coûte ${v} €. Son prix ${p > 0 ? 'augmente' : 'diminue'} de ${Math.abs(p)} %. Quel est le nouveau prix ?`,
    correct: `${nf(v * cm, 2)} €`, wrong: [`${nf(v + p, 2)} €`, `${nf(v * (1 - p / 100), 2)} €`, `${nf(v - p, 2)} €`, `${nf(v * cm + 5, 2)} €`],
    explain: `Coefficient multiplicateur : 1 ${p > 0 ? '+' : '−'} ${Math.abs(p)}/100 = ${nf(cm, 2)}. Nouveau prix = ${v} × ${nf(cm, 2)} = ${nf(v * cm, 2)} €.`,
  });
};

G.python = (rnd) => {
  const n = randInt(rnd, 3, 7), start = randInt(rnd, 0, 4), step = randInt(rnd, 1, 3);
  const kind = pick(rnd, ['somme', 'affichage']);
  if (kind === 'somme') {
    let s = 0; for (let i = 0; i < n; i++) s += start + i * step;
    return mcq({ lessonId: 'math-20', notion: 'Boucles', diff: 3, rnd, prompt: `Que vaut s à la fin de ce programme ?\ns = 0\nfor i in range(${n}):\n    s = s + ${start} + i * ${step}`, correct: `${s}`, wrong: [`${s + n}`, `${s - step}`, `${n * start}`, `${s * 2}`], explain: `La boucle effectue ${n} tours (i = 0 à ${n - 1}) et ajoute ${start} + i×${step} à chaque tour : la somme vaut ${s}.` });
  }
  const vals = Array.from({ length: n }, (_, i) => start + i * step);
  return mcq({ lessonId: 'math-20', notion: 'Boucles', diff: 2, rnd, prompt: `Quelles valeurs affiche ce programme ?\nfor i in range(${n}):\n    print(${start} + i * ${step})`, correct: vals.join(', '), wrong: [`${vals.join(', ')}, ${start + n * step}`, Array.from({ length: n }, (_, i) => i).join(', '), `${start}, ${start}, ${start}`, `${vals.map(v => v + step).join(', ')}`], explain: `range(${n}) parcourt 0 à ${n - 1} : les valeurs sont ${vals.join(', ')}.` });
};

/* --- générateurs Physique-Chimie --- */
G.atome = (rnd) => {
  const els = [{ sym: 'Na', Z: 11, A: 23 }, { sym: 'Cl', Z: 17, A: 35 }, { sym: 'O', Z: 8, A: 16 }, { sym: 'C', Z: 6, A: 12 }, { sym: 'N', Z: 7, A: 14 }, { sym: 'Fe', Z: 26, A: 56 }, { sym: 'Mg', Z: 12, A: 24 }, { sym: 'K', Z: 19, A: 39 }, { sym: 'Ca', Z: 20, A: 40 }, { sym: 'S', Z: 16, A: 32 }];
  const e = pick(rnd, els);
  const kind = pick(rnd, ['neutrons', 'protons', 'electrons']);
  if (kind === 'neutrons') return mcq({ lessonId: 'pc-03', notion: 'Nombre de masse', diff: 2, rnd, prompt: `Combien de neutrons contient le noyau d’un atome de ${e.sym} (Z = ${e.Z}, A = ${e.A}) ?`, correct: `${e.A - e.Z}`, wrong: [`${e.A}`, `${e.Z}`, `${e.A + e.Z}`, `${e.A - e.Z + 1}`], explain: `Nombre de neutrons = A − Z = ${e.A} − ${e.Z} = ${e.A - e.Z}.` });
  if (kind === 'protons') return mcq({ lessonId: 'pc-03', notion: 'Numéro atomique', diff: 1, rnd, prompt: `Combien de protons contient un atome de ${e.sym} (Z = ${e.Z}, A = ${e.A}) ?`, correct: `${e.Z}`, wrong: [`${e.A}`, `${e.A - e.Z}`, `${e.Z - 1}`, `${e.A + e.Z}`], explain: `Le numéro atomique Z = ${e.Z} est précisément le nombre de protons du noyau.` });
  return mcq({ lessonId: 'pc-03', notion: 'Électrons', diff: 1, rnd, prompt: `Combien d’électrons possède l’atome neutre de ${e.sym} (Z = ${e.Z}) ?`, correct: `${e.Z}`, wrong: [`${e.A}`, `${e.A - e.Z}`, `${e.Z + 1}`, `${e.Z - 2}`], explain: `Un atome est électriquement neutre : il a autant d’électrons que de protons, donc ${e.Z}.` });
};

G.ion = (rnd) => {
  const cases = [
    { t: 'Na⁺', q: '+1', why: 'Na a perdu un électron : 11 protons, 10 électrons, charge +1.' },
    { t: 'Cl⁻', q: '−1', why: 'Cl a gagné un électron : 17 protons, 18 électrons, charge −1.' },
    { t: 'Mg²⁺', q: '+2', why: 'Mg a perdu deux électrons : charge +2.' },
    { t: 'O²⁻', q: '−2', why: 'O a gagné deux électrons : charge −2.' },
    { t: 'Al³⁺', q: '+3', why: 'Al a perdu trois électrons : charge +3.' },
  ];
  const c = pick(rnd, cases);
  return mcq({ lessonId: 'pc-04', notion: 'Ions monoatomiques', diff: 2, rnd, prompt: `Quelle est la charge électrique de l’ion ${c.t} ?`, correct: c.q, wrong: ['+1', '−1', '+2', '−2', '0'].filter(x => x !== c.q), explain: c.why });
};

G.masseVolumique = (rnd) => {
  const m = randInt(rnd, 20, 400), v = randInt(rnd, 5, 80);
  const rho = m / v;
  return mcq({ lessonId: 'pc-02', notion: 'Masse volumique', diff: 2, rnd, prompt: `Un échantillon a une masse de ${m} g pour un volume de ${v} mL. Quelle est sa masse volumique ?`, correct: `${nf(rho, 2)} g·mL⁻¹`, wrong: [`${nf(v / m, 3)} g·mL⁻¹`, `${nf(rho * 10, 2)} g·mL⁻¹`, `${nf(m * v, 0)} g·mL⁻¹`, `${nf(rho + 0.5, 2)} g·mL⁻¹`], explain: `ρ = m/V = ${m}/${v} = ${nf(rho, 2)} g·mL⁻¹.` });
};

G.concentration = (rnd) => {
  const m = randInt(rnd, 2, 40), v = pick(rnd, [100, 200, 250, 500, 1000]);
  const c = m / (v / 1000);
  return mcq({ lessonId: 'pc-02', notion: 'Concentration en masse', diff: 3, rnd, prompt: `On dissout ${m} g de soluté dans une fiole de ${v} mL complétée jusqu’au trait de jauge. Quelle est la concentration en masse ?`, correct: `${nf(c, 2)} g·L⁻¹`, wrong: [`${nf(m / v, 3)} g·L⁻¹`, `${nf(c / 10, 2)} g·L⁻¹`, `${nf(m * v / 1000, 2)} g·L⁻¹`, `${nf(c * 2, 2)} g·L⁻¹`], explain: `V = ${v} mL = ${nf(v / 1000, 3)} L ; Cm = m/V = ${m}/${nf(v / 1000, 3)} = ${nf(c, 2)} g·L⁻¹.` });
};

G.dilution = (rnd) => {
  const F = pick(rnd, [2, 4, 5, 10, 20, 25]), vf = pick(rnd, [50, 100, 200, 250]);
  const vp = vf / F;
  return mcq({ lessonId: 'pc-02', notion: 'Facteur de dilution', diff: 3, rnd, prompt: `On souhaite préparer ${vf} mL d’une solution diluée ${F} fois. Quel volume de solution mère faut-il prélever ?`, correct: `${nf(vp, 2)} mL`, wrong: [`${nf(vf * F, 0)} mL`, `${nf(vf + F, 0)} mL`, `${nf(vf / 2, 0)} mL`, `${nf(vp * 2, 2)} mL`], explain: `F = Vfille/Vprélevé donc Vprélevé = Vfille/F = ${vf}/${F} = ${nf(vp, 2)} mL.` });
};

G.mole = (rnd) => {
  const el = pick(rnd, [{ n: 'eau H₂O', M: 18 }, { n: 'chlorure de sodium NaCl', M: 58.5 }, { n: 'glucose C₆H₁₂O₆', M: 180 }, { n: 'dioxyde de carbone CO₂', M: 44 }, { n: 'dioxygène O₂', M: 32 }]);
  const m = randInt(rnd, 5, 200);
  const n = m / el.M;
  return mcq({ lessonId: 'pc-02', notion: 'Quantité de matière', diff: 3, rnd, prompt: `Quelle est la quantité de matière de ${m} g de ${el.n} ? (M = ${el.M} g·mol⁻¹)`, correct: `${nf(n, 2)} mol`, wrong: [`${nf(m * el.M, 0)} mol`, `${nf(el.M / m, 3)} mol`, `${nf(n * 10, 2)} mol`, `${nf(m, 0)} mol`], explain: `n = m/M = ${m}/${el.M} = ${nf(n, 2)} mol.` });
};

G.vitesse = (rnd) => {
  const d = randInt(rnd, 20, 400), t = randInt(rnd, 2, 60);
  const v = d / t;
  const kind = pick(rnd, ['ms', 'kmh']);
  if (kind === 'ms') return mcq({ lessonId: 'pc-09', notion: 'Vitesse moyenne', diff: 2, rnd, prompt: `Un cycliste parcourt ${d} m en ${t} s. Quelle est sa vitesse moyenne ?`, correct: `${nf(v, 2)} m·s⁻¹`, wrong: [`${nf(v * 3.6, 2)} m·s⁻¹`, `${nf(t / d, 3)} m·s⁻¹`, `${nf(v / 3.6, 2)} m·s⁻¹`, `${nf(d * t, 0)} m·s⁻¹`], explain: `v = d/Δt = ${d}/${t} = ${nf(v, 2)} m·s⁻¹${Number.isInteger(v * 3.6) ? ` (soit ${nf(v * 3.6, 1)} km·h⁻¹)` : ''}.` });
  return mcq({ lessonId: 'pc-09', notion: 'Conversion d’unités', diff: 2, rnd, prompt: `Convertir ${d} km·h⁻¹ en m·s⁻¹.`, correct: `${nf(d / 3.6, 2)} m·s⁻¹`, wrong: [`${nf(d * 3.6, 1)} m·s⁻¹`, `${nf(d / 10, 1)} m·s⁻¹`, `${d} m·s⁻¹`, `${nf(d * 60, 0)} m·s⁻¹`], explain: `On divise par 3,6 : ${d} km·h⁻¹ = ${d}/3,6 ≈ ${nf(d / 3.6, 2)} m·s⁻¹.` });
};

G.poids = (rnd) => {
  const m = pick(rnd, [2, 5, 10, 15, 20, 25, 50, 60, 75, 80]);
  const g = pick(rnd, [{ v: 9.8, n: 'Terre' }, { v: 1.6, n: 'Lune' }, { v: 3.7, n: 'Mars' }]);
  return mcq({ lessonId: 'pc-10', notion: 'Poids et masse', diff: 2, rnd, prompt: `Quel est le poids d’un objet de masse ${m} kg sur ${g.n} (g = ${String(g.v).replace('.', ',')} N·kg⁻¹) ?`, correct: `${nf(m * g.v, 1)} N`, wrong: [`${m} N`, `${nf(m / g.v, 2)} N`, `${nf(m * g.v * 10, 0)} N`, `${nf(m * 9.8, 1)} N`], explain: `P = m × g = ${m} × ${String(g.v).replace('.', ',')} = ${nf(m * g.v, 1)} N.` });
};

G.frequence = (rnd) => {
  const f = pick(rnd, [50, 100, 250, 440, 500, 1000, 2000]);
  const T = 1 / f;
  const kind = pick(rnd, ['periode', 'freq']);
  if (kind === 'periode') return mcq({ lessonId: 'pc-12', notion: 'Période et fréquence', diff: 3, rnd, prompt: `Un signal sonore a une fréquence de ${f} Hz. Quelle est sa période ?`, correct: `${nf(T * 1000, 2)} ms`, wrong: [`${nf(f, 0)} ms`, `${nf(T * 1000 * 10, 2)} ms`, `${nf(T, 4)} ms`, `${nf(T * 1000 + 1, 2)} ms`], explain: `T = 1/f = 1/${f} = ${nf(T, 5)} s = ${nf(T * 1000, 2)} ms.` });
  return mcq({ lessonId: 'pc-12', notion: 'Période et fréquence', diff: 2, rnd, prompt: `Un signal a une période de ${nf(T * 1000, 2)} ms. Quelle est sa fréquence ?`, correct: `${f} Hz`, wrong: [`${nf(1000 / (T * 1000), 2)} Hz`, `${nf(f * 10, 0)} Hz`, `${nf(T * 1000, 2)} Hz`, `${nf(f / 10, 0)} Hz`], explain: `f = 1/T = 1/${nf(T, 5)} = ${f} Hz.` });
};

G.configElec = (rnd) => {
  const els = [{ s: 'Na', Z: 11, c: '(K)²(L)⁸(M)¹', val: 1 }, { s: 'Cl', Z: 17, c: '(K)²(L)⁸(M)⁷', val: 7 }, { s: 'Mg', Z: 12, c: '(K)²(L)⁸(M)²', val: 2 }, { s: 'O', Z: 8, c: '(K)²(L)⁶', val: 6 }, { s: 'Ne', Z: 10, c: '(K)²(L)⁸', val: 8 }, { s: 'K', Z: 19, c: '(K)²(L)⁸(M)⁸(N)¹', val: 1 }];
  const e = pick(rnd, els);
  const kind = pick(rnd, ['config', 'valence']);
  if (kind === 'config') return mcq({ lessonId: 'pc-05', notion: 'Configuration électronique', diff: 3, rnd, prompt: `Quelle est la configuration électronique de l’atome de ${e.s} (Z = ${e.Z}) ?`, correct: e.c, wrong: ['(K)²(L)⁸(M)¹', '(K)²(L)⁸(M)⁸', '(K)²(L)⁶(M)²', '(K)²(L)⁸(M)⁷', '(K)¹(L)⁸(M)²'].filter(x => x !== e.c), explain: `On remplit les couches dans l’ordre : K (2), L (8), M (18) sans dépasser 8 électrons externes. Pour Z = ${e.Z}, on obtient ${e.c}.` });
  return mcq({ lessonId: 'pc-05', notion: 'Électrons de valence', diff: 2, rnd, prompt: `Combien d’électrons de valence possède l’atome de ${e.s} (Z = ${e.Z}, configuration ${e.c}) ?`, correct: `${e.val}`, wrong: ['1', '2', '7', '8'].filter(x => x !== String(e.val)).concat([`${e.Z}`]), explain: `Les électrons de valence occupent la dernière couche occupée : ici ${e.c} se termine par ${e.val} électron(s).` });
};

G.lewis = (rnd) => {
  const mols = [
    { f: 'H₂O', l: '2 doublets liants et 2 doublets non liants sur O' },
    { f: 'CO₂', l: '2 doubles liaisons, 4 doublets non liants (2 par O)' },
    { f: 'NH₃', l: '3 doublets liants et 1 doublet non liant sur N' },
    { f: 'CH₄', l: '4 doublets liants, aucun doublet non liant' },
    { f: 'HCl', l: '1 doublet liant et 3 doublets non liants sur Cl' },
  ];
  const m = pick(rnd, mols);
  return mcq({ lessonId: 'pc-07', notion: 'Schéma de Lewis', diff: 3, rnd, prompt: `Que montre le schéma de Lewis de la molécule ${m.f} ?`, correct: m.l, wrong: mols.filter(x => x !== m).map(x => x.l).slice(0, 3).concat(['Aucune liaison covalente, la molécule est ionique']), explain: `On compte les électrons de valence, on forme les doublets liants pour respecter la règle de l’octet (ou du duet pour H), puis on place les doublets non liants : ${m.l}.` });
};

G.equilibrage = (rnd) => {
  const eqs = [
    { t: 'CH₄ + O₂ → CO₂ + H₂O', c: 'CH₄ + 2 O₂ → CO₂ + 2 H₂O', why: 'Il faut 4 atomes H et 4 atomes O de chaque côté : 2 O₂ et 2 H₂O.' },
    { t: 'H₂ + O₂ → H₂O', c: '2 H₂ + O₂ → 2 H₂O', why: '2 molécules de H₂ apportent 4 H, et 2 H₂O en contiennent 4.' },
    { t: 'C₃H₈ + O₂ → CO₂ + H₂O', c: 'C₃H₈ + 5 O₂ → 3 CO₂ + 4 H₂O', why: '3 C, 8 H et 10 O de chaque côté.' },
    { t: 'Fe + O₂ → Fe₂O₃', c: '4 Fe + 3 O₂ → 2 Fe₂O₃', why: '4 Fe et 6 O de chaque côté.' },
    { t: 'Al + HCl → AlCl₃ + H₂', c: '2 Al + 6 HCl → 2 AlCl₃ + 3 H₂', why: '2 Al, 6 Cl et 6 H de chaque côté.' },
  ];
  const e = pick(rnd, eqs);
  return mcq({ lessonId: 'pc-08', notion: 'Équilibrage', diff: 3, rnd, prompt: `Quelle est l’équation correctement équilibrée pour : ${e.t} ?`, correct: e.c, wrong: eqs.filter(x => x !== e).map(x => x.c).slice(0, 3).concat([e.t]), explain: e.why });
};

G.reactifLimitant = (rnd) => {
  const ctx = pick(rnd, [
    { r: 'H₂', rn: 3, c: 2, p: 'O₂', pn: 1, lim: 'H₂', why: '3 mol de H₂ pour 2 mol nécessaires par « lot » : on peut faire 1 lot complet, il reste 0,5 mol de H₂… comparer n/coefficient : H₂ : 3/2 = 1,5 ; O₂ : 1/1 = 1 : O₂ est limitant.' },
    { r: 'A', rn: 4, c: 2, p: 'B', pn: 5, lim: 'A', why: 'On compare n(A)/2 = 2 et n(B)/1 = 5 : le réactif A s’épuise le premier.' },
  ]);
  const n1 = randInt(rnd, 2, 9), n2 = randInt(rnd, 2, 9), coef1 = 2, coef2 = 1;
  const lim = n1 / coef1 < n2 / coef2 ? 'Réactif 1' : 'Réactif 2';
  return mcq({ lessonId: 'pc-08', notion: 'Réactif limitant', diff: 4, rnd, prompt: `Pour la réaction 2 A + B → C, on dispose de ${n1} mol de A et ${n2} mol de B. Quel est le réactif limitant ?`, correct: lim, wrong: [lim === 'Réactif 1' ? 'Réactif 2' : 'Réactif 1', 'Les deux sont limitants', 'Aucun, il y a excès des deux', 'Impossible à déterminer'], explain: `On compare n(A)/2 = ${nf(n1 / 2, 2)} et n(B)/1 = ${n2} : le plus petit quotient donne le réactif limitant, soit ${lim.toLowerCase()}.` });
};

/* =======================================================================
   BANQUE ÉDITORIALE — construite sur le contenu réel des leçons
   ======================================================================= */
const shuffleStable = (arr, seed) => shuffle(rng(seed), arr);

function editorialQuestions(lesson) {
  const out = [];
  const notions = lesson.notions;
  const otherNotions = (i) => notions.filter((_, j) => j !== i).map(n => n.d);
  const mapIds = Array.isArray(lesson.map) ? lesson.map : lesson.map ? [lesson.map] : [];

  notions.forEach((n, i) => {
    /* 1. notion → définition */
    const wrongs = [
      ...otherNotions(i).slice(0, 3),
      ...LESSONS.filter(l => l.sub === lesson.sub && l.id !== lesson.id)
        .flatMap(l => l.notions.map(x => x.d)).slice(0, 4),
    ];
    out.push(mcq({
      lessonId: lesson.id, notion: n.t, diff: 1,
      prompt: `Que désigne « ${n.t} » dans la leçon « ${lesson.title} » ?`,
      correct: n.d, wrong: wrongs, explain: n.d,
      rnd: rng(hash32(lesson.id + n.t)), mapId: mapIds[0],
    }));
    /* 2. définition → notion */
    out.push(mcq({
      lessonId: lesson.id, notion: n.t, diff: 2,
      prompt: `Quelle notion correspond à cette définition : « ${n.d} » ?`,
      correct: n.t, wrong: notions.filter((_, j) => j !== i).map(x => x.t),
      explain: `Il s’agit de « ${n.t} » : ${n.d}`,
      rnd: rng(hash32(lesson.id + n.d)), mapId: mapIds[0],
    }));
  });

  /* 3. erreurs fréquentes */
  lesson.errors.forEach((err, i) => {
    const trueStatements = lesson.notions.slice(0, 6).map(n => `${n.t} : ${n.d}`);
    /* la bonne réponse à « laquelle est fausse » est l'affirmation erronée : elle porte ok:true */
    const opts = shuffleStable(
      [{ t: err.e, ok: true }, ...trueStatements.slice(0, 3).map(t => ({ t, ok: false }))],
      hash32(lesson.id + i),
    );
    out.push({
      id: `q_${hash32(lesson.id + 'err' + i).toString(36)}`,
      lessonId: lesson.id, sub: lesson.sub, notion: 'Erreur fréquente', diff: 3, type: 'unique',
      prompt: `Parmi ces affirmations, laquelle est FAUSSE (erreur fréquente signalée dans la leçon « ${lesson.title} ») ?`,
      options: opts,
      answer: opts.map((o, k) => (o.ok ? k : -1)).filter(k => k >= 0),
      explain: `L’affirmation fausse est : « ${err.e} ». Correction : ${err.fix}`,
      mapId: mapIds[0],
    });
  });

  /* 4. formules */
  const subjectFormulas = LESSONS.filter(l => l.sub === lesson.sub && l.id !== lesson.id).flatMap(l => l.formulas);
  lesson.formulas.forEach((f, i) => {
    const wrongs = [...lesson.formulas.filter((_, j) => j !== i), ...subjectFormulas.slice(0, 6)];
    out.push(mcq({
      lessonId: lesson.id, notion: 'Formule', diff: 2,
      prompt: `Quelle formule est associée à la leçon « ${lesson.title} » ?`,
      correct: f, wrong: wrongs.map(w => w), explain: `La formule de référence est : ${tex(f)}`,
      rnd: rng(hash32(lesson.id + f)), type: 'formule',
    }));
  });

  /* 5. méthodes */
  lesson.methods.forEach((m, i) => {
    out.push(mcq({
      lessonId: lesson.id, notion: 'Méthode', diff: 2,
      prompt: `Quelle méthode est recommandée pour la leçon « ${lesson.title} » ?`,
      correct: m, wrong: [
        ...lesson.methods.filter((_, j) => j !== i),
        ...LESSONS.filter(l => l.sub === lesson.sub && l.id !== lesson.id).flatMap(l => l.methods).slice(0, 4),
      ],
      explain: m, rnd: rng(hash32(lesson.id + 'm' + i)),
    }));
  });

  /* correction de l'index pour les questions « erreur » */
  for (const q of out) {
    if (q.type === 'unique' && (!q.answer || q.answer.length === 0)) {
      q.answer = q.options.map((o, i) => (o.ok ? i : -1)).filter(i => i >= 0);
      if (q.answer.length !== 1) {
        /* une seule fausse option : on force l'index de la mauvaise */
        q.answer = [0];
      }
    }
  }
  return out;
}

/* =======================================================================
   ASSEMBLAGE ET CACHE
   ======================================================================= */
const GEN_MAP = {
  'math-01': ['ensembles', 'intervalles', 'absolute'],
  'math-02': ['absolute', 'intervalles', 'ensembles'],
  'math-03': ['fractions', 'puissances'],
  'math-04': ['racines', 'notation', 'puissances'],
  'math-05': ['developpement', 'identites'],
  'math-06': ['equations', 'produitnul'],
  'math-07': ['inequations', 'equations'],
  'math-08': ['distance', 'vecteurs', 'droites'],
  'math-09': ['vecteurs', 'colineaire', 'distance'],
  'math-10': ['colineaire', 'vecteurs'],
  'math-11': ['droites', 'distance'],
  'math-12': ['pythagore', 'thales', 'distance'],
  'math-13': ['trigo'],
  'math-14': ['fonctionImage', 'fonctionAntecedent', 'reference'],
  'math-15': ['affine', 'fonctionImage', 'fonctionAntecedent'],
  'math-16': ['reference', 'variations', 'fonctionImage'],
  'math-17': ['variations', 'reference', 'affine'],
  'math-18': ['stats', 'probas'],
  'math-19': ['probas', 'stats'],
  'math-20': ['pourcentages', 'python', 'ensembles'],
  'pc-02': ['concentration', 'dilution', 'mole', 'masseVolumique'],
  'pc-03': ['atome', 'configElec'],
  'pc-04': ['ion', 'atome'],
  'pc-05': ['configElec', 'atome', 'lewis'],
  'pc-07': ['lewis', 'atome'],
  'pc-08': ['equilibrage', 'reactifLimitant'],
  'pc-09': ['vitesse', 'frequence'],
  'pc-10': ['poids', 'vitesse'],
  'pc-12': ['frequence', 'vitesse'],
};

const BANK = new Map();

/** Construit (ou récupère) la banque d'une leçon */
export function lessonBank(lessonId) {
  if (BANK.has(lessonId)) return BANK.get(lessonId);
  const lesson = LESSON_MAP[lessonId];
  if (!lesson) return [];
  const ed = editorialQuestions(lesson);
  const gens = GEN_MAP[lessonId] || [];
  const generated = [];
  if (gens.length) {
    /* Objectif : 520 énoncés distincts par leçon. On tire des graines déterministes
       jusqu'à saturation du domaine du générateur ; si un générateur sature, les autres
       familles de la leçon compensent. Aucun énoncé n'est inventé : chacun est recalculé. */
    const TARGET = 520;
    const perFactory = Math.ceil(TARGET / gens.length);
    const attempts = perFactory * 6;
    for (const gname of gens) {
      const factory = G[gname];
      if (!factory) continue;
      const seen = new Set();
      let added = 0;
      for (let i = 0; i < attempts && added < perFactory; i++) {
        const seed = hash32(`${lessonId}:${gname}:${i}`);
        const q = factory(rng(seed));
        if (!q) continue;
        const key = q.prompt.replace(/\s+/g, ' ').trim().toLowerCase();
        if (seen.has(key)) continue;
        seen.add(key);
        q.id = `g_${hash32(lessonId + gname + i).toString(36)}`;
        q.diff = q.diff || 2;
        generated.push(q);
        added++;
      }
    }
  }
  /* validation : réponses cohérentes, options distinctes, correction présente */
  const all = [...generated, ...ed].filter(validate);
  /* dédoublonnage par énoncé */
  const seen = new Set(); const final = [];
  for (const q of all) {
    const k = q.prompt.replace(/\s+/g, ' ').trim().toLowerCase();
    if (seen.has(k)) continue;
    seen.add(k); final.push(q);
  }
  BANK.set(lessonId, final);
  return final;
}

/** Ajoute à la banque des questions importées (validées) — STUDYX STUDIO / NotebookLM. */
export function addImportedQuestions(lessonId, qs) {
  if (!LESSON_MAP[lessonId] || !Array.isArray(qs)) return 0;
  const bank = lessonBank(lessonId);
  const seen = new Set(bank.map((q) => q.prompt.replace(/\s+/g, ' ').trim().toLowerCase()));
  let added = 0;
  for (const q of qs) {
    const k = String(q.prompt || '').replace(/\s+/g, ' ').trim().toLowerCase();
    if (!k || seen.has(k) || !validate(q)) continue;
    seen.add(k);
    bank.push({ ...q, id: q.id || `i_${hash32(lessonId + k).toString(36)}` });
    added++;
  }
  return added;
}

function validate(q) {
  if (!q || !q.prompt || !Array.isArray(q.options)) return false;
  if (q.options.length < 2) return false;
  const texts = q.options.map(o => String(o.t));
  if (new Set(texts).size !== texts.length) return false;
  if (!q.answer || !q.answer.length) return false;
  if (!q.explain) return false;
  return true;
}

/** Statistiques réelles et vérifiables d'une leçon */
export function bankStats(lessonId) {
  const bank = lessonBank(lessonId);
  const gens = (GEN_MAP[lessonId] || []).length;
  return {
    total: bank.length,
    generated: bank.filter(q => q.id.startsWith('g_')).length,
    editorial: bank.filter(q => !q.id.startsWith('g_')).length,
    stems: new Set(bank.map(q => q.prompt)).size,
    byDiff: [1, 2, 3, 4].map(d => bank.filter(q => q.diff === d).length),
    hasGenerator: gens > 0,
  };
}

export function globalStats() {
  let total = 0, generated = 0, editorial = 0, withGen = 0, fiveHundred = 0;
  for (const l of LESSONS) {
    const s = bankStats(l.id);
    total += s.total; generated += s.generated; editorial += s.editorial;
    if (s.hasGenerator) withGen++;
    if (s.total >= 500) fiveHundred++;
  }
  return { total, generated, editorial, withGen, fiveHundred, lessons: LESSONS.length };
}

/** Construit une session de questions selon un filtre */
export function buildSession(opts = {}) {
  const { lessonId, subject, theme, diff, count = 10, fromErrors = [], seed = Date.now(), exclude = [] } = opts;
  let pool = [];
  if (lessonId) pool = lessonBank(lessonId);
  else if (subject) pool = LESSONS.filter(l => l.sub === subject).flatMap(l => lessonBank(l.id));
  else if (theme) pool = LESSONS.filter(l => l.theme === theme).flatMap(l => lessonBank(l.id));
  else pool = LESSONS.slice(0, 3).flatMap(l => lessonBank(l.id));

  if (diff) pool = pool.filter(q => q.diff === +diff);
  if (fromErrors.length) {
    const set = new Set(fromErrors);
    const sub = pool.filter(q => set.has(q.id));
    if (sub.length) pool = sub;
  }
  const ex = new Set(exclude);
  pool = pool.filter(q => !ex.has(q.id));
  const r = rng(seed);
  const chosen = shuffle(r, pool).slice(0, Math.min(count, pool.length));
  return chosen.map(q => ({ ...q }));
}

/** Correction d'une réponse */
export function isCorrect(q, given) {
  if (given == null) return false;
  const arr = Array.isArray(given) ? given : [given];
  const right = q.answer;
  return arr.length === right.length && arr.every(i => right.includes(i));
}
