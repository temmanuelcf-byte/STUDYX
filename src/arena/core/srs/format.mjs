/**
 * STUDYX — format JSON des flashcards (paquets), validation et déduplication.
 *
 * Contrat v1 (documenté dans docs/FLASHCARDS-FORMAT.md et le schéma
 * docs/schemas/flashcards-v1.schema.json) :
 *
 * {
 *   "format": "studyx-flashcards",
 *   "version": 1,
 *   "pack": "mathematiques",
 *   "title": "Mathématiques — Seconde",
 *   "subject": "math",
 *   "language": "fr",
 *   "source": "Programme officiel de seconde (travaux STUDYX)",
 *   "cards": [ { "id": "...", "type": "text|cloze|math|visual|vocab|hanzi", ... } ]
 * }
 *
 * Règles fortes (erreurs) :
 * - identifiant global unique, kebab-case, ≤ 80 caractères ;
 * - recto/verso non vides, matière connue, difficulté 1–5 ;
 * - cloze : au moins un trou `[[réponse]]` au recto, aucun au verso ;
 * - math : formule `$…$` (ou champ `latex`) ;
 * - visual : SVG en ligne propre (pas de script, pas d’événement inline) ;
 * - hanzi : caractère(s) CJK + pinyin obligatoire ;
 * - vocab : recto/verso + traduction non vide ;
 * - aucun doublon d’identifiant ni d’empreinte dans le paquet et entre paquets.
 *
 * L’empreinte (« fingerprint ») normalise puis hache (FNV-1a ×2, 64 bits)
 * matière + type + recto + verso : elle détecte les doublons même si les
 * espaces ou la casse diffèrent.
 */

export const CARD_FORMAT = 'studyx-flashcards';
export const CARD_FORMAT_VERSION = 1;

export const CARD_TYPES = Object.freeze(['text', 'cloze', 'math', 'visual', 'vocab', 'hanzi']);

/** Référentiel matière — programme de seconde générale. */
export const SUBJECTS = Object.freeze({
  fr: { label: 'Français', lang: 'fr' },
  math: { label: 'Mathématiques', lang: 'fr' },
  pc: { label: 'Physique-chimie', lang: 'fr' },
  svt: { label: 'SVT', lang: 'fr' },
  hg: { label: 'Histoire-géographie', lang: 'fr' },
  emc: { label: 'EMC', lang: 'fr' },
  ang: { label: 'Anglais', lang: 'en' },
  esp: { label: 'Espagnol', lang: 'es' },
  zh: { label: 'Chinois', lang: 'zh' },
  es: { label: 'Enseignement scientifique', lang: 'fr' },
  snt: { label: 'SNT', lang: 'fr' },
  hlp: { label: 'Humanités, littérature et philosophie', lang: 'fr' },
});

const ID_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const CJK_PATTERN = /[\u3000-\u303f\u3400-\u4dbf\u4e00-\u9fff\uf900-\ufaff]/;
// Lettres (toutes langues) + signes diacritiques + espaces/apostrophes/tirets.
const PINYIN_PATTERN = /^[\p{L}\p{M}'\u2019 -]+$/u;

/* ------------------------------------------------------------------ */
/* Normalisation et empreinte                                          */
/* ------------------------------------------------------------------ */

/** Normalisation déterministe : NFKC, espaces réduits, casse réduite. */
export function normalizeForFingerprint(text) {
  return String(text ?? '')
    .normalize('NFKC')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
}

function fnv1a(text, seed) {
  let hash = seed >>> 0;
  for (let i = 0; i < text.length; i += 1) {
    hash ^= text.charCodeAt(i);
    // hash *= 16777619 (sur 32 bits)
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  return hash >>> 0;
}

/** Empreinte 64 bits (16 hex) stable d’une carte. */
export function fingerprint(card) {
  const basis = [
    normalizeForFingerprint(card?.subject),
    normalizeForFingerprint(card?.type),
    normalizeForFingerprint(card?.front),
    normalizeForFingerprint(card?.back),
  ].join('|');
  const a = fnv1a(basis, 0x811c9dc5);
  const b = fnv1a(`${basis}#studyx`, 0x9e3779b9);
  return a.toString(16).padStart(8, '0') + b.toString(16).padStart(8, '0');
}

/* ------------------------------------------------------------------ */
/* Fragments utilitaires                                               */
/* ------------------------------------------------------------------ */

/** Réponses d’un texte à trous `[[…]]`. */
export function clozeAnswers(text) {
  const out = [];
  const re = /\[\[([^\]]+)\]\]/g;
  let match = re.exec(String(text ?? ''));
  while (match) {
    out.push(match[1].trim());
    match = re.exec(String(text ?? ''));
  }
  return out;
}

/** Détection d’une formule inline `$…$` équilibrée. */
export function hasMathFormula(text) {
  const str = String(text ?? '');
  const dollars = (str.match(/\$/g) ?? []).length;
  if (dollars >= 2 && dollars % 2 === 0 && /\$[^$\s][^$]*\$/.test(str)) return true;
  return /\\\((?:[^()]|\\\))+\\\)/.test(str) || /\\\[(?:[^[\]]|\\\])+\\\]/.test(str);
}

/** Contrôle de sécurité d’un SVG en ligne. */
export function svgIsSafe(svg) {
  const str = String(svg ?? '').trim();
  if (!/^<svg[\s>]/i.test(str) || !/<\/svg>$/i.test(str)) return false;
  if (/<script/i.test(str)) return false;
  if (/\son[a-z]+\s*=/i.test(str)) return false;
  if (/javascript:/i.test(str)) return false;
  if (/<foreignObject/i.test(str)) return false;
  return true;
}

/* ------------------------------------------------------------------ */
/* Validation d’une carte                                              */
/* ------------------------------------------------------------------ */

function pushError(errors, where, message) {
  errors.push(`${where} : ${message}`);
}

/** Valide une carte. Retourne la liste des erreurs (vide = valide). */
export function validateCard(card, where = 'carte') {
  const errors = [];
  if (!card || typeof card !== 'object' || Array.isArray(card)) {
    return [`${where} : objet attendu.`];
  }
  if (typeof card.id !== 'string' || !ID_PATTERN.test(card.id) || card.id.length > 80) {
    pushError(errors, where, 'id kebab-case attendu (a-z, 0-9, tirets, ≤ 80).');
  }
  if (!CARD_TYPES.includes(card.type)) {
    pushError(errors, where, `type inconnu « ${String(card.type)} » (valeurs : ${CARD_TYPES.join(', ')}).`);
  }
  if (typeof card.front !== 'string' || !card.front.trim()) {
    pushError(errors, where, 'recto (front) non vide attendu.');
  } else if (card.front.length > 2000) {
    pushError(errors, where, 'recto trop long (2 000 caractères max).');
  }
  if (typeof card.back !== 'string' || !card.back.trim()) {
    pushError(errors, where, 'verso (back) non vide attendu.');
  } else if (card.back.length > 4000) {
    pushError(errors, where, 'verso trop long (4 000 caractères max).');
  }
  if (!Object.hasOwn(SUBJECTS, card.subject)) {
    pushError(errors, where, `matière inconnue « ${String(card.subject)} ».`);
  }
  if (
    card.difficulty !== undefined &&
    (!Number.isInteger(card.difficulty) || card.difficulty < 1 || card.difficulty > 5)
  ) {
    pushError(errors, where, 'difficulté entière de 1 à 5 attendue.');
  }
  if (card.tags !== undefined) {
    if (!Array.isArray(card.tags) || card.tags.some((t) => typeof t !== 'string' || t.length > 40)) {
      pushError(errors, where, 'tags : tableau de chaînes ≤ 40 caractères attendu.');
    } else if (card.tags.length > 8) {
      pushError(errors, where, '8 tags maximum.');
    }
  }
  if (card.extra !== undefined && (typeof card.extra !== 'string' || card.extra.length > 4000)) {
    pushError(errors, where, 'extra : chaîne ≤ 4 000 caractères attendue.');
  }

  switch (card.type) {
    case 'cloze': {
      const holes = clozeAnswers(card.front);
      if (!holes.length) pushError(errors, where, 'texte à trous : au moins un trou [[réponse]] au recto.');
      if (holes.some((h) => !h)) pushError(errors, where, 'texte à trous : trou vide.');
      if (typeof card.back === 'string' && card.back.includes('[[')) {
        pushError(errors, where, 'texte à trous : le verso ne doit pas contenir [[…]].');
      }
      break;
    }
    case 'math': {
      const inFront = hasMathFormula(card.front);
      const inBack = hasMathFormula(card.back);
      const hasLatex = typeof card.latex === 'string' && card.latex.trim().length > 0;
      if (!inFront && !inBack && !hasLatex) {
        pushError(errors, where, 'math : formule $…$ (ou champ latex) attendue.');
      }
      if (hasLatex && (card.latex.match(/\$/g) ?? []).length % 2 !== 0) {
        pushError(errors, where, 'math : dollar non apparié dans latex.');
      }
      break;
    }
    case 'visual': {
      if (typeof card.svg !== 'string' || !svgIsSafe(card.svg)) {
        pushError(errors, where, 'visual : SVG inline propre attendu (pas de script ni d’événement).');
      }
      break;
    }
    case 'vocab': {
      if (typeof card.back !== 'string' || !card.back.trim()) {
        pushError(errors, where, 'vocab : traduction attendue au verso.');
      }
      break;
    }
    case 'hanzi': {
      if (typeof card.front !== 'string' || !CJK_PATTERN.test(card.front)) {
        pushError(errors, where, 'hanzi : caractère(s) chinois attendu(s) au recto.');
      }
      if (typeof card.pinyin !== 'string' || !card.pinyin.trim()) {
        pushError(errors, where, 'hanzi : pinyin obligatoire.');
      } else if (!PINYIN_PATTERN.test(card.pinyin.trim()) || CJK_PATTERN.test(card.pinyin)) {
        pushError(errors, where, 'hanzi : pinyin invalide (lettres latines, tons, espaces).');
      }
      break;
    }
    default:
      break;
  }
  return errors;
}

/* ------------------------------------------------------------------ */
/* Validation d’un paquet et croisement                                */
/* ------------------------------------------------------------------ */

function validatePackHeader(pack, where, errors) {
  if (!pack || typeof pack !== 'object') return false;
  if (pack.format !== CARD_FORMAT) pushError(errors, where, `format « ${CARD_FORMAT} » attendu.`);
  if (pack.version !== CARD_FORMAT_VERSION) {
    pushError(errors, where, `version ${CARD_FORMAT_VERSION} attendue.`);
  }
  if (typeof pack.pack !== 'string' || !ID_PATTERN.test(pack.pack)) {
    pushError(errors, where, 'identifiant de paquet kebab-case attendu.');
  }
  if (typeof pack.title !== 'string' || !pack.title.trim()) pushError(errors, where, 'titre attendu.');
  if (!Object.hasOwn(SUBJECTS, pack.subject)) {
    pushError(errors, where, `matière inconnue « ${String(pack.subject)} ».`);
  }
  if (!Array.isArray(pack.cards) || pack.cards.length === 0) {
    pushError(errors, where, 'tableau de cartes non vide attendu.');
    return false;
  }
  return true;
}

/** Valide un paquet entier. */
export function validatePack(pack) {
  const where = `paquet ${String(pack?.pack ?? '?')}`;
  const errors = [];
  if (!validatePackHeader(pack, where, errors)) return { ok: false, errors, warnings: [], stats: null };

  const seenIds = new Map();
  const seenPrints = new Map();
  const warnings = [];
  pack.cards.forEach((card, index) => {
    const label = `${where} · carte ${index + 1} (${String(card?.id ?? 'sans id')})`;
    const cardErrors = validateCard(card, label);
    errors.push(...cardErrors);
    if (card && typeof card.id === 'string') {
      if (seenIds.has(card.id)) {
        errors.push(`${label} : identifiant déjà utilisé dans le paquet (${seenIds.get(card.id) + 1}).`);
      }
      seenIds.set(card.id, index);
    }
    if (card && !cardErrors.length) {
      const print = fingerprint(card);
      if (seenPrints.has(print)) {
        errors.push(`${label} : doublon de ${seenPrints.get(print)} (même recto/verso normalisés).`);
      }
      seenPrints.set(print, index);
      if (card.subject !== pack.subject) {
        warnings.push(`${label} : matière « ${card.subject} » différente de la matière du paquet.`);
      }
    }
  });
  return {
    ok: errors.length === 0,
    errors,
    warnings,
    stats: packStats(pack),
  };
}

/** Statistiques d’un paquet (types, matières, difficultés). */
export function packStats(pack) {
  const byType = Object.fromEntries(CARD_TYPES.map((t) => [t, 0]));
  const bySubject = {};
  const difficulties = [];
  for (const card of pack?.cards ?? []) {
    if (byType[card.type] !== undefined) byType[card.type] += 1;
    bySubject[card.subject] = (bySubject[card.subject] ?? 0) + 1;
    if (Number.isInteger(card.difficulty)) difficulties.push(card.difficulty);
  }
  return {
    total: pack?.cards?.length ?? 0,
    byType,
    bySubject,
    avgDifficulty: difficulties.length
      ? Math.round((difficulties.reduce((a, b) => a + b, 0) / difficulties.length) * 10) / 10
      : null,
  };
}

/** Validation croisée de plusieurs paquets (ids + empreintes uniques). */
export function validatePacks(packs) {
  const errors = [];
  const warnings = [];
  const seenIds = new Map();
  const seenPrints = new Map();
  const byType = Object.fromEntries(CARD_TYPES.map((t) => [t, 0]));
  const bySubject = {};
  let total = 0;

  for (const pack of packs ?? []) {
    const result = validatePack(pack);
    errors.push(...result.errors);
    warnings.push(...result.warnings);
    for (const card of pack?.cards ?? []) {
      total += 1;
      if (byType[card.type] !== undefined) byType[card.type] += 1;
      bySubject[card.subject] = (bySubject[card.subject] ?? 0) + 1;
      if (typeof card.id === 'string') {
        if (seenIds.has(card.id)) {
          errors.push(`paquet ${pack.pack} · ${card.id} : identifiant déjà utilisé par ${seenIds.get(card.id)}.`);
        }
        seenIds.set(card.id, pack.pack);
      }
      if (validateCard(card, `${pack.pack}/${card.id}`).length === 0) {
        const print = fingerprint(card);
        if (seenPrints.has(print)) {
          errors.push(`paquet ${pack.pack} · ${card.id} : doublon global de ${seenPrints.get(print)}.`);
        }
        seenPrints.set(print, `${pack.pack}/${card.id}`);
      }
    }
  }
  return { ok: errors.length === 0, errors, warnings, stats: { total, byType, bySubject } };
}

/**
 * Déduplication : conserve la première occurrence de chaque empreinte.
 * @returns {{ unique: Array, duplicates: Array<{card: object, duplicateOf: string}> }}
 */
export function dedupeCards(cards) {
  const unique = [];
  const duplicates = [];
  const seen = new Map();
  for (const card of cards ?? []) {
    const print = fingerprint(card);
    if (seen.has(print)) {
      duplicates.push({ card, duplicateOf: seen.get(print) });
    } else {
      seen.set(print, card.id ?? `#${unique.length}`);
      unique.push(card);
    }
  }
  return { unique, duplicates };
}
