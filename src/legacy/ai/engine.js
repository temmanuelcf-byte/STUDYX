/* STUDYX Intelligence — moteur pédagogique déterministe.
   Il ne « fait pas semblant » : chaque réponse est calculée ou extraite des contenus
   réellement présents dans STUDYX, avec citations. Aucune génération statistique ici. */
import { calcValue, tex, nf, gcd } from '../core/mathx.js';
import { LESSONS, LESSON_MAP, getMap, mapsOfLesson, subName, subShort, LESSONS_BY_SUBJECT, getFlashcards } from '../data/index.js';
import { store } from '../core/store.js';
import { search, retrieve, tokenize, norm } from './knowledge.js';
import { conjugate, TENSES, LEX_EN, LEX_ZH, DICO, ELEMENTS, CAT_LABEL } from '../data/references.js';
import { buildSession, nextControl, weakestSubject, priorities } from './planner.js';
import { bankStats } from '../gen/quiz.js';

/* correspondance par mot entier pour éviter « photosynthèse » → « synthèse » */
const has = (t, ...ws) => ws.some((w) => (w.includes(' ')
  ? t.includes(w)
  : new RegExp(`(^|[^a-z0-9])${w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}[a-z]{0,3}([^a-z0-9]|$)`).test(t)));

/* ------------------------------------------------------------------ */
/*  Détection d'intention                                              */
/* ------------------------------------------------------------------ */
export function detectIntent(raw) {
  const t = norm(raw);
  if (!t) return 'help';
  if (has(t, 'bonjour', 'salut', 'coucou', 'hello', 'bonsoir')) return 'greet';
  if (has(t, 'qui es tu', 'que sais tu faire', 'aide moi a utiliser', 'comment ca marche')) return 'help';
  if (has(t, 'prochain controle', 'prochain devoir', 'quand est mon controle')) return 'control';
  if (has(t, 'difficulte', 'matiere la plus faible', 'ou suis je faible', 'points faibles')) return 'weak';
  if (has(t, 'planifie', 'organise', 'planning', 'seance', 'reviser aujourd hui', 'que dois je reviser', 'par quoi commencer', 'emploi du temps de revision')) return 'plan';
  if (has(t, 'carte mentale', 'carte conceptuelle', 'mindmap')) return 'map';
  if (has(t, 'flashcard', 'cartes de revision', 'paquet de cartes')) return 'flashcards';
  if (has(t, 'fiche')) return 'fiche';
  if (has(t, 'qcm', 'quiz', 'teste moi', 'interroge moi', 'questions', 'exercices')) return 'quiz';
  if (has(t, 'resume', 'synthese', 'resumer', 'l essentiel')) return 'summary';
  if (has(t, 'conjugue', 'conjugaison', 'conjuguer')) return 'conj';
  if (has(t, 'traduis', 'traduction', 'en anglais', 'en chinois', 'pinyin', 'comment dit on')) return 'translate';
  if (has(t, 'element', 'symbole', 'tableau periodique', 'atome de')) return 'element';
  if (has(t, 'converti', 'convertir', 'conversion', 'en km', 'en kg', 'en litres')) return 'convert';
  if (has(t, 'calcule', 'combien font', 'combien fait', 'resultat de', 'resous', 'resoudre', 'equation', 'inequation', 'developpe', 'factorise', 'moyenne de', 'mediane')) return 'compute';
  if (has(t, 'defini', 'definition', 'c est quoi', 'qu est ce que', 'explique', 'explication', 'comment fonctionne', 'pourquoi')) return 'explain';
  if (has(t, 'compare', 'difference entre', 'difference')) return 'explain';
  return 'question';
}

/* ------------------------------------------------------------------ */
/*  Aides de composition                                               */
/* ------------------------------------------------------------------ */
const p = (text) => ({ type: 'p', text });
const h = (text) => ({ type: 'h', text });
const ul = (items) => ({ type: 'ul', items: items.filter(Boolean) });
const ol = (items) => ({ type: 'ol', items: items.filter(Boolean) });
const formula = (t) => ({ type: 'formula', tex: t });
const callout = (tone, text) => ({ type: 'callout', tone, text });

function citeFrom(hits, max = 4) {
  const seen = new Set();
  const citations = [];
  for (const h2 of hits) {
    const it = h2.item;
    const key = it.url || it.id;
    if (seen.has(key)) continue;
    seen.add(key);
    citations.push({
      n: citations.length + 1, title: it.title, kind: it.kind, url: it.url, sub: it.sub,
      page: it.page ?? null, lessonId: it.lessonId || null, mapId: it.mapId || null,
      excerpt: it.text.slice(0, 220),
    });
    if (citations.length >= max) break;
  }
  return citations;
}

const GENERIC = new Set(('explique expliquer montre montrer donne donner parle parler dis dire veux vouloir savoir comprendre comment pourquoi quoi quel quelle peux pouvoir aide aider stp svp merci bien sur avec dans pour plus moins aussi encore tout tous toute faire fais fiche resume resumer carte mentale flashcard qcm quiz exercice question controle devoir lecon chapitre cours notion notions point points principal principales principale element parle').split(' ').map((w) => tokenize(w)[0] || stemLike(w)));

function stemLike(w) {
  let s = String(w);
  for (const suf of ['er', 'ir', 're', 'es', 's', 'e']) if (s.length > suf.length + 3 && s.endsWith(suf)) return s.slice(0, -suf.length);
  return s;
}

/** Choisit la leçon la plus pertinente en mesurant la couverture réelle des termes de la requête. */
let LESSON_TOKENS = null;
function lessonTokens() {
  if (LESSON_TOKENS) return LESSON_TOKENS;
  LESSON_TOKENS = new Map();
  for (const l of LESSONS) {
    const hay = `${l.title} ${l.theme} ${(l.keywords || []).join(' ')} ${l.notions.map((n) => `${n.t} ${n.d}`).join(' ')} ${l.formulas.join(' ')}`;
    LESSON_TOKENS.set(l.id, new Set(tokenize(hay)));
  }
  return LESSON_TOKENS;
}

function bestLesson(query, opts = {}) {
  const all = [...new Set(tokenize(query))].filter((t) => !GENERIC.has(t));
  const long = all.filter((t) => t.length >= 4);
  const qTokens = long.length ? long : all;
  const map = lessonTokens();
  let best = null;
  if (qTokens.length) {
    for (const l of LESSONS) {
      if (opts.sub && l.sub !== opts.sub) continue;
      const toks = map.get(l.id);
      let score = 0;
      let matched = 0;
      for (const t of qTokens) {
        if (toks.has(t)) { matched++; score += 1 + Math.min(4, t.length / 4); }
      }
      if (!matched) continue;
      const titleToks = new Set(tokenize(l.title));
      for (const t of qTokens) if (titleToks.has(t)) score += 6;
      if (norm(l.title).includes(norm(query).replace(/^(explique[- ]moi|resume|explique)\s*/i, ''))) score += 8;
      /* couverture : un terme rare de la requête doit compter plus qu'un terme courant */
      score *= matched / qTokens.length + 0.35;
      if (!best || score > best.score) best = { id: l.id, score, matched };
    }
  }
  if (best && best.matched >= Math.min(2, qTokens.length)) return LESSON_MAP[best.id];
  /* repli : classement plein texte */
  const hits = search(query, { limit: 12, ...opts });
  const byLesson = new Map();
  for (const h2 of hits) {
    const id = h2.item.lessonId;
    if (!id) continue;
    byLesson.set(id, Math.max(byLesson.get(id) || 0, h2.score));
  }
  const ranked = [...byLesson.entries()].sort((a, b) => b[1] - a[1]);
  return ranked.length ? LESSON_MAP[ranked[0][0]] : (best ? LESSON_MAP[best.id] : null);
}

function lessonActions(l) {
  const maps = mapsOfLesson(l.id);
  const acts = [
    { label: 'Ouvrir le cours', route: `/lecon/${l.id}` },
    { label: 'QCM de la leçon', route: `/qcm/${l.id}` },
    { label: 'Flashcards', route: `/flashcards/${l.id}` },
  ];
  if (maps.length) acts.unshift({ label: `Carte mentale`, route: `/carte/${maps[0].id}` });
  return acts;
}

/* ------------------------------------------------------------------ */
/*  Calculs vérifiables                                                */
/* ------------------------------------------------------------------ */
function solveEquation(eqRaw) {
  const eq = eqRaw.replace(/−/g, '-').replace(/\s+/g, '').replace(/,/g, '.');
  /* linéaire : ax + b = c */
  let m = eq.match(/^(-?\d*\.?\d*)\*?x([+-]\d+\.?\d*)?=(-?\d+\.?\d*)$/);
  if (m) {
    const a = m[1] === '' || m[1] === '+' ? 1 : m[1] === '-' ? -1 : parseFloat(m[1]);
    const b = m[2] ? parseFloat(m[2]) : 0;
    const c = parseFloat(m[3]);
    if (!a) return null;
    const x = (c - b) / a;
    return {
      kind: 'lineaire', a, b, c, solutions: [x],
      steps: [
        `Équation de départ : ${a}x ${b >= 0 ? '+' : '−'} ${Math.abs(b)} = ${c}`.replace('+ 0', ''),
        `On isole le terme en x : ${a}x = ${c} ${b >= 0 ? '−' : '+'} ${Math.abs(b)} = ${nf(c - b, 4)}`,
        `On divise par ${a} (non nul) : x = ${nf(c - b, 4)} / ${a} = ${nf(x, 4)}`,
      ],
    };
  }
  /* second degré : ax² + bx + c = 0 */
  m = eq.match(/^(-?\d*\.?\d*)x\^?2([+-]\d*\.?\d*)?x?([+-]\d+\.?\d*)?=0$/);
  if (m) {
    const a = m[1] === '' || m[1] === '+' ? 1 : m[1] === '-' ? -1 : parseFloat(m[1]);
    const b = m[2] ? parseFloat(m[2]) : 0;
    const c = m[3] ? parseFloat(m[3]) : 0;
    const d = b * b - 4 * a * c;
    const steps = [
      `Identification : a = ${a}, b = ${b}, c = ${c}`,
      `Discriminant : Δ = b² − 4ac = ${nf(b * b, 3)} − ${nf(4 * a * c, 3)} = ${nf(d, 4)}`,
    ];
    let solutions = [];
    if (d > 0) {
      const x1 = (-b - Math.sqrt(d)) / (2 * a), x2 = (-b + Math.sqrt(d)) / (2 * a);
      solutions = [x1, x2];
      steps.push(`Δ > 0 : deux solutions, x₁ = (−b − √Δ)/2a = ${nf(x1, 4)} et x₂ = (−b + √Δ)/2a = ${nf(x2, 4)}`);
    } else if (Math.abs(d) < 1e-9) {
      const x0 = -b / (2 * a);
      solutions = [x0];
      steps.push(`Δ = 0 : une solution double, x₀ = −b/2a = ${nf(x0, 4)}`);
    } else {
      steps.push('Δ < 0 : aucune solution réelle.');
    }
    steps.push(`Sommet : α = −b/2a = ${nf(-b / (2 * a), 4)}, β = −Δ/4a = ${nf(-d / (4 * a), 4)}`);
    return { kind: 'second-degre', a, b, c, delta: d, solutions, steps };
  }
  return null;
}

const UNITS = {
  longueur: { m: 1, km: 1000, cm: 0.01, mm: 0.001, dm: 0.1 },
  masse: { g: 1, kg: 1000, mg: 0.001, t: 1e6 },
  volume: { L: 1, mL: 0.001, cL: 0.01, m3: 1000, cm3: 0.001 },
  temps: { s: 1, min: 60, h: 3600, ms: 0.001 },
  vitesse: { 'm/s': 1, 'km/h': 1 / 3.6 },
  donnees: { o: 1, Ko: 1024, Mo: 1048576, Go: 1073741824 },
};
function convert(value, from, to) {
  for (const family of Object.values(UNITS)) {
    if (from in family && to in family) return { value: value * family[from] / family[to], family: Object.keys(UNITS).find((k) => UNITS[k] === family) };
  }
  const temps = { C: 'C', F: 'F', K: 'K' };
  if (from in temps && to in temps) {
    let kelvin;
    if (from === 'C') kelvin = value + 273.15;
    else if (from === 'F') kelvin = (value - 32) * 5 / 9 + 273.15;
    else kelvin = value;
    const out = to === 'C' ? kelvin - 273.15 : to === 'F' ? (kelvin - 273.15) * 9 / 5 + 32 : kelvin;
    return { value: out, family: 'température' };
  }
  return null;
}
function stats(vals) {
  const s = [...vals].sort((a, b) => a - b);
  const n = s.length;
  const mean = s.reduce((a, b) => a + b, 0) / n;
  const med = n % 2 ? s[(n - 1) / 2] : (s[n / 2 - 1] + s[n / 2]) / 2;
  const q = (pp) => { const pos = (n - 1) * pp, lo = Math.floor(pos), hi = Math.ceil(pos); return s[lo] + (s[hi] - s[lo]) * (pos - lo); };
  const varr = s.reduce((a, b) => a + (b - mean) ** 2, 0) / n;
  return { n, sorted: s, mean, med, q1: q(0.25), q3: q(0.75), sd: Math.sqrt(varr), min: s[0], max: s[n - 1] };
}

/* ------------------------------------------------------------------ */
/*  Réponses par intention                                             */
/* ------------------------------------------------------------------ */
function answerGreet() {
  const prio = priorities().slice(0, 3);
  return {
    blocks: [
      p('Bonjour ! Je suis **STUDYX Intelligence**, l’assistant de ton espace scolaire. Je travaille sur tes contenus réels : leçons, cartes mentales, flashcards, tes notes et tes erreurs.'),
      prio.length ? h('Ce qui ressort de tes données aujourd’hui') : null,
      prio.length ? ul(prio.map((x) => `**${x.title}** — ${x.detail}`)) : p('Aucune échéance ni erreur enregistrée pour l’instant : dis-moi simplement sur quoi tu veux travailler.'),
    ].filter(Boolean),
    citations: [], actions: [{ label: 'Planifier ma révision', route: '/ia' }, { label: 'Ouvrir les QCM', route: '/qcm' }], engine: 'deterministe',
  };
}

function answerHelp() {
  return {
    blocks: [
      p('Je fonctionne avec trois capacités réelles, et je te dis toujours laquelle j’utilise :'),
      ul([
        '**Moteur déterministe** — calculs vérifiés, équations, statistiques, conversions, conjugaison, lexiques, planification. Il fonctionne même sans modèle de langage.',
        '**Recherche documentaire (RAG)** — je cherche dans tes 86 leçons, les 200 cartes mentales, tes flashcards, tes notes, tes erreurs et les documents que tu importes, puis je cite mes sources.',
        '**Modèle local (WebLLM)** — si ton appareil le permet et que tu as téléchargé un modèle, je peux rédiger des réponses libres, toujours à partir des sources récupérées.',
      ]),
      callout('info', 'Je n’invente pas de contenu absent de tes sources : quand je ne trouve rien, je te le dis explicitement.'),
    ],
    citations: [], actions: [{ label: 'Gérer les modèles', route: '/ia/modeles' }, { label: 'Importer un document', route: '/ia/documents' }], engine: 'deterministe',
  };
}

function answerExplain(query, opts) {
  const lesson = bestLesson(query, opts);
  const { hits } = retrieve(query, { limit: 10, ...opts });
  if (!lesson && !hits.length) return null;
  const l = lesson || LESSON_MAP[hits[0]?.item.lessonId];
  const blocks = [];
  if (l) {
    const focus = hits.find((x) => x.item.lessonId === l.id && (x.item.kind === 'notion' || x.item.kind === 'branche'))?.item;
    blocks.push(p(`**${l.title}** — ${subName(l.sub)}, ${l.theme}.`));
    if (focus && norm(focus.title) !== norm(l.title)) {
      blocks.push(p(`**${focus.title}** — ${focus.text}`));
    }
    blocks.push(p(l.intro || ''));
    const ordered = focus ? [focus, ...l.notions.filter((n) => norm(n.t) !== norm(focus.title))] : l.notions;
    const notions = ordered.slice(0, 6);
    if (notions.length) {
      blocks.push(h('Les notions à retenir'));
      blocks.push(ul(notions.map((n) => `**${n.t}** — ${n.d}`)));
    }
    if (l.formulas.length) {
      blocks.push(h('Formules'));
      l.formulas.slice(0, 4).forEach((f) => blocks.push(formula(f)));
    }
    if (l.methods.length) {
      blocks.push(h('Méthode'));
      blocks.push(ol(l.methods.slice(0, 3)));
    }
    if (l.examples.length) {
      blocks.push(h('Exemple corrigé'));
      blocks.push(p(l.examples[0]));
    }
    if (l.errors.length) {
      blocks.push(h('Erreurs fréquentes'));
      blocks.push(ul(l.errors.slice(0, 3).map((e) => `**${e.e}** → ${e.fix}`)));
    }
    const map = mapsOfLesson(l.id)[0];
    if (map) blocks.push(p(`Une carte mentale complète existe pour ce chapitre : « ${map.title} » (${map.nBranches} branches, ${map.nNodes} nœuds).`));
    return { blocks, citations: citeFrom(hits), actions: lessonActions(l), engine: 'deterministe', lessonId: l.id };
  }
  /* pas de leçon identifiée : réponse construite à partir des passages */
  const top = hits.slice(0, 4);
  blocks.push(p(`D’après tes contenus, voici ce que je trouve sur « ${query.trim()} » :`));
  blocks.push(ul(top.map((x) => `${x.item.title} : ${x.item.text.slice(0, 220)}${x.item.text.length > 220 ? '…' : ''}`)));
  return { blocks, citations: citeFrom(hits), actions: [], engine: 'deterministe' };
}

function answerSummary(query, opts) {
  const l = bestLesson(query, opts) || LESSON_MAP[(retrieve(query, opts).hits[0] || {}).item?.lessonId];
  if (!l) return null;
  const blocks = [
    p(`**Fiche express — ${l.title}** (${subName(l.sub)})`),
    p(`**Objectif du chapitre :** ${l.intro}`),
    h('Les 5 points essentiels'),
    ul([
      ...l.notions.slice(0, 4).map((n) => `**${n.t}** : ${n.d}`),
      l.formulas[0] ? `**Formule clé :** ${l.formulas[0]}` : null,
      l.methods[0] ? `**Méthode :** ${l.methods[0]}` : null,
    ]),
  ];
  if (l.errors[0]) blocks.push(callout('warn', `Piège classique : ${l.errors[0].e} → ${l.errors[0].fix}`));
  if (l.keywords?.length) blocks.push(p(`**Mots-clés :** ${l.keywords.join(', ')}`));
  return { blocks, citations: [], actions: [{ label: 'Fiche complète', route: `/lecon/${l.id}?tab=fiche` }, ...lessonActions(l)], engine: 'deterministe', lessonId: l.id };
}

function answerCompute(query) {
  const q = query.replace(/[?？]/g, ' ').trim();
  /* équation */
  const eqMatch = q.match(/([0-9x^²+\-−=., ]{3,40}=[0-9x^²+\-−=., ]{0,40})/);
  if (eqMatch && /x/.test(eqMatch[1])) {
    const sol = solveEquation(eqMatch[1].replace(/²/g, '^2'));
    if (sol) {
      const blocks = [p(`Résolution vérifiée par le moteur de calcul (aucun modèle de langage n’intervient) :`), ol(sol.steps)];
      if (sol.solutions.length) blocks.push(callout('ok', `Solution${sol.solutions.length > 1 ? 's' : ''} : ${sol.solutions.map((x) => `x = ${nf(x, 4)}`).join('  ou  ')}`));
      return {
        blocks, citations: [], engine: 'deterministe',
        actions: [{ label: 'Tracer la fonction', route: '/ia' }, { label: 'S’entraîner sur les équations', route: '/qcm/math-06' }],
      };
    }
  }
  /* pourcentage d'un nombre */
  const pct = q.match(/(\d+(?:[.,]\d+)?)\s*%\s*(?:de|du|des|d'|d’)?\s*(\d+(?:[.,]\d+)?)/i);
  if (pct) {
    const rate = parseFloat(pct[1].replace(',', '.'));
    const base = parseFloat(pct[2].replace(',', '.'));
    const val = (rate / 100) * base;
    return {
      blocks: [
        p(`**${nf(rate, 4)} %** de **${nf(base, 4)}** = ${nf(val, 4)}`),
        p(`Calcul : ${nf(rate, 4)} ÷ 100 × ${nf(base, 4)} = ${nf(val, 4)}.`),
        p(`Pour mémoire : une augmentation de ${nf(rate, 4)} % donnerait ${nf(base * (1 + rate / 100), 4)} et une baisse ${nf(base * (1 - rate / 100), 4)}.`),
      ],
      citations: [], actions: [{ label: 'Calculatrice', route: '/outils/calc' }], engine: 'deterministe',
    };
  }
  /* série statistique */
  const nums = (q.match(/-?\d+(?:[.,]\d+)?/g) || []).map((x) => parseFloat(x.replace(',', '.')));
  if (nums.length >= 4 && has(norm(q), 'moyenne', 'mediane', 'ecart type', 'statistique')) {
    const s = stats(nums);
    return {
      blocks: [
        p(`Série de ${s.n} valeurs : ${s.sorted.join(' ; ')}`),
        { type: 'table', head: ['Indicateur', 'Valeur'], rows: [['Moyenne', nf(s.mean, 3)], ['Médiane', nf(s.med, 3)], ['Q1', nf(s.q1, 3)], ['Q3', nf(s.q3, 3)], ['Écart type', nf(s.sd, 3)], ['Étendue', nf(s.max - s.min, 3)]] },
      ],
      citations: [], actions: [{ label: 'Laboratoire statistiques', route: '/outils/labs' }], engine: 'deterministe',
    };
  }
  /* expression arithmétique */
  const expr = q.replace(/[a-zA-Zéèàùç]+/g, ' ').replace(/[?=]/g, ' ').trim();
  if (/\d/.test(expr)) {
    try {
      const v = calcValue(expr.replace(/\s+/g, ''));
      const blocks = [p(`Calcul : \`${expr.replace(/\s+/g, '')}\` = **${nf(v, 6)}**`)];
      if (!Number.isInteger(v)) blocks.push(p(`Valeur exacte approchée : ${nf(v, 10)}`));
      return { blocks, citations: [], actions: [{ label: 'Calculatrice', route: '/outils/calc' }], engine: 'deterministe' };
    } catch (e) { /* on continue vers les autres intentions */ }
  }
  return null;
}

function answerConvert(query) {
  const m = query.match(/(-?\d+(?:[.,]\d+)?)\s*(km\/h|m\/s|km|cm|mm|dm|kg|mg|t|mL|cL|m3|cm3|min|ms|h|Go|Mo|Ko|o|L|g|m|s|°C|°F|K)\s*(?:en|vers|->|→)\s*(km\/h|m\/s|km|cm|mm|dm|kg|mg|t|mL|cL|m3|cm3|min|ms|h|Go|Mo|Ko|o|L|g|m|s|°C|°F|K)/i);
  if (!m) return null;
  const value = parseFloat(m[1].replace(',', '.'));
  const r = convert(value, m[2].replace('°', ''), m[3].replace('°', ''));
  if (!r) return { blocks: [callout('warn', `Ces deux unités n’appartiennent pas à la même grandeur : la conversion n’a pas de sens physique.`)], citations: [], actions: [], engine: 'deterministe' };
  return {
    blocks: [
      p(`${nf(value, 4)} ${m[2]} = **${nf(r.value, 6)} ${m[3]}**`),
      p(`Conversion de ${r.family} : les deux unités sont reliées par un facteur fixe, le résultat est exact au arrondi près.`),
    ],
    citations: [], actions: [{ label: 'Convertir autre chose', route: '/ia' }], engine: 'deterministe',
  };
}

function answerConj(query) {
  const m = query.match(/([a-zà-ÿ]{3,}(?:er|ir|re))\b/i);
  const verb = m ? m[1].toLowerCase() : null;
  if (!verb) return null;
  const tenseAsked = TENSES.find((t) => norm(query).includes(norm(t))) || 'Présent';
  const forms = conjugate(verb, tenseAsked);
  if (!forms) return { blocks: [callout('warn', `Je ne connais pas « ${verb} ». Le conjugueur gère les verbes réguliers en -er, -ir, -re et une liste de verbes irréguliers usuels.`)], citations: [], actions: [{ label: 'Ouvrir le conjugueur', route: '/outils/conj' }], engine: 'deterministe' };
  return {
    blocks: [
      p(`**${verb}** au **${tenseAsked.toLowerCase()}** :`),
      ul(forms.map((f) => f)),
      p(`Tu peux consulter la conjugaison et changer de temps dans le conjugueur.`),
    ],
    citations: [], actions: [{ label: 'Conjugueur complet', route: '/outils/conj' }], engine: 'deterministe',
  };
}

function answerTranslate(query) {
  const qn = norm(query);
  const isZh = has(qn, 'chinois', 'pinyin', 'mandarin') || /[\u4e00-\u9fff]/.test(query);
  const qTokens = new Set(tokenize(query).filter((t) => !GENERIC.has(t)));
  const scoreRow = (parts) => {
    const toks = new Set(tokenize(parts.join(' ')));
    let n = 0;
    for (const t of qTokens) if (toks.has(t)) n++;
    return n;
  };
  if (isZh) {
    const scored = LEX_ZH.map((row) => ({ row, s: scoreRow(row) + (/[\u4e00-\u9fff]/.test(query) && query.includes(row[0]) ? 3 : 0) }))
      .filter((x) => x.s > 0).sort((a, b) => b.s - a.s).slice(0, 5);
    if (!scored.length) return translateMiss(query, 'chinois');
    return {
      blocks: [
        p('Lexique chinois (données réelles du programme) :'),
        { type: 'table', head: ['Caractères', 'Pinyin', 'Français', 'Exemple'], rows: scored.map(({ row }) => [row[0], row[1], row[2], row[3] || '—']) },
        p('Chaque caractère peut être ajouté en flashcard pour mémoriser pinyin, ton et sens ensemble.'),
      ],
      citations: [], actions: [{ label: 'Lexique chinois', route: '/outils/lexiques' }, { label: 'Flashcards chinois', route: '/flashcards/zh-01' }], engine: 'deterministe',
    };
  }
  const scored = LEX_EN.map((row) => ({ row, s: scoreRow(row) })).filter((x) => x.s > 0).sort((a, b) => b.s - a.s).slice(0, 5);
  if (!scored.length) return translateMiss(query, 'anglais');
  return {
    blocks: [
      p('Lexique anglais (traductions et exemples réels) :'),
      { type: 'table', head: ['Anglais', 'Français', 'Exemple'], rows: scored.map(({ row }) => [row[0], row[1], row[2] || '—']) },
      p('Astuce : dis « flashcards anglais » pour transformer ces entrées en cartes de révision.'),
    ],
    citations: [], actions: [{ label: 'Lexique anglais', route: '/outils/lexiques' }, { label: 'Flashcards anglais', route: '/flashcards/en-01' }], engine: 'deterministe',
  };
}

/** Aucune correspondance : on le dit, sans inventer de traduction. */
function translateMiss(query, lang) {
  return {
    blocks: [
      p(`Je n’ai pas cette expression dans le lexique ${lang} de STUDYX : je ne vais donc pas inventer de traduction.`),
      callout('warn', 'Le lexique local couvre le vocabulaire du programme (49 entrées anglais, 65 entrées chinois). Pour une phrase complète, tu peux demander une explication de ses mots ou utiliser le notebook de la leçon de langue.'),
      p(`Expression reçue : « ${query.trim()} »`),
    ],
    citations: [], actions: [{ label: 'Ouvrir le lexique', route: '/outils/lexiques' }, { label: 'Leçons d’anglais', route: '/matieres' }], engine: 'deterministe', noSource: true,
  };
}

function answerElement(query) {
  const qn = norm(query);
  const el = ELEMENTS.find(([, sym, name]) => qn.split(' ').includes(norm(sym)) || qn.includes(norm(name)));
  if (!el) return null;
  const [z, sym, name, mass, fam, per, grp] = el;
  return {
    blocks: [
      p(`**${name} (${sym})** — Z = ${z}, masse atomique ${nf(mass, 3)} u, ${CAT_LABEL[fam]}, période ${per}, groupe ${grp}.`),
      p('La configuration électronique et la position dans le tableau sont calculées à partir de Z ; tu peux la consulter en détail dans le tableau périodique.'),
    ],
    citations: [], actions: [{ label: 'Tableau périodique', route: '/outils/periodique' }, { label: 'Leçon atome', route: '/lecon/pc-03' }], engine: 'deterministe',
  };
}

function answerQuiz(query, opts) {
  const l = bestLesson(query, opts);
  if (!l) {
    return {
      blocks: [p('Sur quelle leçon veux-tu être interrogé ? Précise une notion (par exemple « fonctions affines », « ADN », « argumentation ») ou choisis directement une matière.')],
      citations: [], actions: [{ label: 'Choisir une matière', route: '/qcm' }], engine: 'deterministe',
    };
  }
  const s = bankStats(l.id);
  return {
    blocks: [
      p(`Je peux te lancer une série sur **${l.title}**. La banque de cette leçon contient **${s.total} questions** validées (${s.generated} générées par calcul, ${s.editorial} rédigées).`),
      p('Dis-moi juste le nombre : 5, 10, 20, 50 ou 100 — ou lance directement depuis le bouton ci-dessous.'),
      callout('info', 'Les corrections sont calculées et vérifiées à la construction de chaque question ; aucune réponse n’est produite par un modèle de langage.'),
    ],
    citations: [], actions: [{ label: `10 QCM sur ${subShort(l.sub)}`, route: `/qcm/${l.id}` }, { label: 'Toute la banque', route: '/qcm' }], engine: 'deterministe', lessonId: l.id,
  };
}

function answerPlan(query) {
  const qn = norm(query);
  const minutes = (() => {
    const m = qn.match(/(\d{2,3})\s*(min|minutes)/);
    if (m) return parseInt(m[1], 10);
    if (has(qn, '1 heure', 'une heure')) return 60;
    if (has(qn, '2 heures')) return 120;
    return 30;
  })();
  const session = buildSession({ minutes });
  if (!session.steps.length) {
    return { blocks: [callout('warn', 'Je n’ai trouvé aucun créneau libre : renseigne ton emploi du temps pour que je calcule tes disponibilités réelles.')], citations: [], actions: [{ label: 'Emploi du temps', route: '/emploi-du-temps' }], engine: 'deterministe' };
  }
  const blocks = [
    p(`**Séance de ${session.total} minutes** — ${session.slot ? `${session.slot.dayLabel} à partir de ${String(Math.floor(session.slot.start / 60)).padStart(2, '0')}:${String(session.slot.start % 60).padStart(2, '0')}` : 'créneau libre'} (calculée depuis ton emploi du temps, pause déjeuner exclue).`),
    ol(session.steps.map((s) => `**${s.minutes} min** — ${s.title}${s.detail ? ` (${s.detail})` : ''}`)),
  ];
  const c = nextControl();
  if (c) blocks.push(callout('info', `Prochain contrôle enregistré : « ${c.title} » le ${c.date}.`));
  return {
    blocks, citations: [], engine: 'deterministe',
    actions: [{ label: 'Ajouter au planning', route: '/planificateur' }, { label: 'QCM ciblé', route: '/revisions' }],
    plan: session,
  };
}

function answerControl() {
  const c = nextControl();
  if (!c) return { blocks: [p('Aucun contrôle n’est enregistré à venir. Tu peux en ajouter un : il sera pris en compte par le planificateur.'), callout('info', 'STUDYX n’invente jamais d’échéance : les contrôles viennent uniquement de ce que tu saisis.')], citations: [], actions: [{ label: 'Ajouter un contrôle', route: '/controles' }], engine: 'deterministe' };
  const {
    days,
  } = (() => { const d = Math.round((new Date(c.date) - new Date()) / 864e5); return { days: d }; })();
  return {
    blocks: [
      p(`Prochain contrôle : **${c.title}** — ${c.date} (${days <= 0 ? 'aujourd’hui' : days === 1 ? 'demain' : `dans ${days} jours`})${c.subject ? ` en ${subName(c.subject)}` : ''}.`),
      p(c.notes ? `Notes : ${c.notes}` : 'Tu peux préparer une séance de révision ciblée dès maintenant.'),
    ],
    citations: [], actions: [{ label: 'Préparer une séance', route: '/planificateur' }, { label: 'Voir les contrôles', route: '/controles' }], engine: 'deterministe',
  };
}

function answerWeak() {
  const w = weakestSubject();
  if (!w) return { blocks: [p('Je n’ai pas encore assez de données : le carnet d’erreurs se remplit automatiquement dès que tu fais des QCM.')], citations: [], actions: [{ label: 'Faire un QCM', route: '/qcm' }], engine: 'deterministe' };
  const errs = store.state.errors.filter((e) => e.subject === w.subject).slice(0, 5);
  return {
    blocks: [
      p(`La matière où tu accumules le plus d’erreurs est **${w.label}** (${w.count} erreur(s) enregistrée(s)).`),
      errs.length ? h('Notions à consolider') : null,
      errs.length ? ul(errs.map((e) => `${e.notion || 'notion'} — ${LESSON_MAP[e.lessonId]?.title || ''}`)) : null,
    ].filter(Boolean),
    citations: [], actions: [{ label: 'Carnet d’erreurs', route: '/erreurs' }, { label: 'Séance ciblée', route: '/revisions' }], engine: 'deterministe',
  };
}

function answerMap(query, opts) {
  const l = bestLesson(query, opts);
  if (!l) return null;
  const maps = mapsOfLesson(l.id);
  if (!maps.length) {
    return {
      blocks: [p(`La leçon « ${l.title} » n’a pas encore de carte mentale associée. Tu peux en générer une dans STUDIO à partir de ses ${l.notions.length} notions.`)],
      citations: [], actions: [{ label: 'Générer dans STUDIO', route: '/ia/studio' }], engine: 'deterministe',
    };
  }
  return {
    blocks: [
      p(`**${maps.length} carte(s) mentale(s)** existent pour « ${l.title} » :`),
      ul(maps.map((m) => `**${m.title}** — ${m.nBranches} branches, ${m.nNodes} nœuds`)),
      p('Chaque carte est interactive : zoom, déplacement, niveaux de mémorisation, édition et export.'),
    ],
    citations: [], actions: maps.slice(0, 3).map((m) => ({ label: m.title.slice(0, 28), route: `/carte/${m.id}` })), engine: 'deterministe',
  };
}

function answerGeneric(query, opts) {
  const { hits, sources } = retrieve(query, { limit: 10, ...opts });
  if (!hits.length) {
    return {
      blocks: [
        p(`Je ne trouve **rien dans tes sources** sur « ${query.trim()} ».`),
        callout('warn', 'Je préfère te le dire plutôt que d’inventer une réponse. Reformule avec un terme du programme, ou importe un document qui traite ce sujet.'),
      ],
      citations: [], actions: [{ label: 'Importer un document', route: '/ia/documents' }, { label: 'Chercher dans STUDYX', route: '/bibliotheque' }], engine: 'deterministe', noSource: true,
    };
  }
  const lessonIds = [...new Set(hits.map((x) => x.item.lessonId).filter(Boolean))].slice(0, 2);
  const blocks = [p(`D’après tes sources, voici les passages les plus proches de « ${query.trim()} » :`)];
  blocks.push(ul(hits.slice(0, 4).map((x, i) => `[${i + 1}] **${x.item.title}** — ${x.item.text.slice(0, 200)}${x.item.text.length > 200 ? '…' : ''}`)));
  if (sources.length) blocks.push(p(`${sources.length} source(s) mobilisée(s). Ouvre une citation pour vérifier le passage exact.`));
  const l = lessonIds[0] ? LESSON_MAP[lessonIds[0]] : null;
  return { blocks, citations: citeFrom(hits), actions: l ? lessonActions(l) : [], engine: 'deterministe' };
}

/* ------------------------------------------------------------------ */
/*  Point d'entrée déterministe                                        */
/* ------------------------------------------------------------------ */
export function deterministicAnswer(query, { mode = 'auto', sub = null, docIds = null, notebookId = null } = {}) {
  const opts = { sub: sub || null, docIds: docIds && docIds.length ? docIds : null, notebookId: notebookId || null };
  const intent = detectIntent(query);
  const run = (fn) => {
    try { return fn(); } catch (e) { console.warn('[STUDYX IA]', e); return null; }
  };
  let out = null;
  switch (intent) {
    case 'greet': out = answerGreet(); break;
    case 'help': out = answerHelp(); break;
    case 'compute': out = run(() => answerCompute(query)); break;
    case 'convert': out = run(() => answerConvert(query)); break;
    case 'conj': out = run(() => answerConj(query)); break;
    case 'translate': out = run(() => answerTranslate(query)); break;
    case 'element': out = run(() => answerElement(query)); break;
    case 'plan': out = run(() => answerPlan(query)); break;
    case 'control': out = answerControl(); break;
    case 'weak': out = answerWeak(); break;
    case 'quiz': out = run(() => answerQuiz(query, opts)); break;
    case 'map': out = run(() => answerMap(query, opts)); break;
    case 'summary': out = run(() => answerSummary(query, opts)); break;
    case 'fiche': out = run(() => answerFiche(query, opts)); break;
    case 'flashcards': out = run(() => answerFlash(query, opts)); break;
    case 'explain': out = run(() => answerExplain(query, opts)); break;
    default: out = null;
  }
  if (!out) out = run(() => answerGeneric(query, opts));
  if (!out) out = answerGeneric(query, opts);
  out.intent = intent;
  out.mode = mode;
  out.engine = out.engine || 'deterministe';
  return out;
}

function answerFiche(query, opts) {
  const l = bestLesson(query, opts);
  if (!l) return null;
  return {
    blocks: [
      p(`La leçon **${l.title}** contient déjà une fiche complète (modèles Apple, Cornell, scientifique, comparatif) et une fiche express.`),
      ul([
        `${l.notions.length} notions définies`,
        `${l.formulas.length} formule(s)`,
        `${l.methods.length} méthode(s)`,
        `${l.errors.length} erreur(s) fréquente(s) corrigée(s)`,
      ]),
      p('Tu peux aussi générer une fiche à partir de tes propres documents dans STUDIO.'),
    ],
    citations: [], actions: [{ label: 'Fiche de la leçon', route: `/lecon/${l.id}?tab=fiche` }, { label: 'STUDIO', route: '/ia/studio' }], engine: 'deterministe', lessonId: l.id,
  };
}

function answerFlash(query, opts) {
  const l = bestLesson(query, opts);
  if (!l) return null;
  const cards = getFlashcards().filter((c) => c.lessonId === l.id);
  return {
    blocks: [
      p(`**${cards.length} flashcard(s)** sont disponibles pour « ${l.title} ».`),
      cards.length ? ul(cards.slice(0, 5).map((c) => `**${c.front}** → ${c.back.slice(0, 120)}${c.back.length > 120 ? '…' : ''}`)) : callout('warn', 'Aucune carte pour cette leçon : tu peux en générer depuis STUDIO.'),
    ],
    citations: [], actions: [{ label: 'Réviser ce paquet', route: `/flashcards/${l.id}` }, { label: 'Toutes les cartes', route: '/flashcards' }], engine: 'deterministe', lessonId: l.id,
  };
}
