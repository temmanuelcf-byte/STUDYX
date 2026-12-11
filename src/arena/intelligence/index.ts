/**
 * STUDYX Intelligence Engine — couche commune.
 * Priorité aux algorithmes déterministes et aux modèles d'exercices validés.
 * Aucun modèle IA n'est téléchargé automatiquement ; aucun envoi réseau des
 * données scolaires. Les capacités locales sont détectées, pas supposées.
 */
import type { Attempt, Concept, MasteryRecord, Mistake } from '../core/types';
import { DAY_MS, clamp } from '../core/ids';
import { computeMastery, isForgotten, labelFromScore } from './mastery';

/* --------------------------- Capacités de l'appareil ---------------------- */

export interface DeviceCapabilities {
  webgpu: boolean;
  webgl2: boolean;
  crossOriginIsolated: boolean;
  hardwareConcurrency: number;
  deviceMemoryGb: number | null;
  speechRecognition: boolean;
  speechSynthesis: boolean;
  mediaRecorder: boolean;
  indexedDb: boolean;
  /** Niveau conseillé pour un modèle local. */
  aiTier: 'aucun' | 'leger' | 'moyen' | 'confortable';
  notes: string[];
}

export function detectCapabilities(): DeviceCapabilities {
  const nav = navigator as Navigator & {
    gpu?: unknown;
    deviceMemory?: number;
    hardwareConcurrency?: number;
  };
  const webgpu = typeof nav.gpu !== 'undefined';
  let webgl2 = false;
  try {
    const canvas = document.createElement('canvas');
    webgl2 = !!canvas.getContext('webgl2');
  } catch {
    webgl2 = false;
  }
  const cores = nav.hardwareConcurrency ?? 2;
  const mem = nav.deviceMemory ?? null;
  const notes: string[] = [];
  let aiTier: DeviceCapabilities['aiTier'] = 'aucun';
  if (webgpu && cores >= 8) aiTier = 'confortable';
  else if (webgpu && cores >= 4) aiTier = 'moyen';
  else if (cores >= 4 && webgl2) aiTier = 'leger';
  if (!webgpu) notes.push('WebGPU indisponible : seuls les algorithmes déterministes sont utilisés.');
  if (!('SpeechRecognition' in window || 'webkitSpeechRecognition' in window)) {
    notes.push(
      'Reconnaissance vocale non disponible dans ce navigateur. Sur Chrome et Safari, elle peut dépendre d’un service distant : STUDYX ne l’active qu’avec votre accord explicite.',
    );
  }
  return {
    webgpu,
    webgl2,
    crossOriginIsolated: typeof crossOriginIsolated !== 'undefined' && crossOriginIsolated,
    hardwareConcurrency: cores,
    deviceMemoryGb: mem,
    speechRecognition: 'SpeechRecognition' in window || 'webkitSpeechRecognition' in window,
    speechSynthesis: 'speechSynthesis' in window,
    mediaRecorder: typeof MediaRecorder !== 'undefined',
    indexedDb: typeof indexedDB !== 'undefined',
    aiTier,
    notes,
  };
}

/* ------------------------------ Recommandations --------------------------- */

export interface Recommendation {
  conceptId: string;
  title: string;
  subjectId: string;
  priorityScore: number;
  reasons: string[];
  action: 'reviser' | 'reprendre' | 'consolider' | 'maintenir';
  estimatedMinutes: number;
}

export interface RecommendationInput {
  concepts: Concept[];
  mastery: MasteryRecord[];
  mistakes: Mistake[];
  attempts: Attempt[];
  nowTs?: number;
}

/**
 * Recommandation de révision — score de priorité additif et explicité.
 * Facteurs : faiblesse, échéance de révision, prérequis non maîtrisés,
 * erreurs ouvertes, temps depuis la dernière pratique.
 */
export function buildRecommendations(input: RecommendationInput, limit = 12): Recommendation[] {
  const nowTs = input.nowTs ?? Date.now();
  const masteryByConcept = new Map(input.mastery.map((m) => [m.conceptId, m]));
  const openMistakes = new Map<string, number>();
  for (const m of input.mistakes) {
    if (m.conceptId && m.status !== 'maitrise') {
      openMistakes.set(m.conceptId, (openMistakes.get(m.conceptId) ?? 0) + 1);
    }
  }
  const conceptById = new Map(input.concepts.map((c) => [c.id, c]));

  const results: Recommendation[] = [];
  for (const concept of input.concepts) {
    const record = masteryByConcept.get(concept.id);
    const reasons: string[] = [];
    let score = 0;

    if (!record || record.score === null) {
      // Notion non évaluée : on ne prétend pas qu'elle est faible, on propose une première évaluation.
      if (!record || record.attempts === 0) {
        const hasPrereqMissing = concept.prerequisiteIds.some((p) => {
          const r = masteryByConcept.get(p);
          return r && r.score !== null && r.score < 50;
        });
        if (hasPrereqMissing) {
          score += 22;
          reasons.push('Un prérequis direct est fragile.');
        } else {
          score += 8;
        }
        reasons.push('Aucune évaluation enregistrée : une première vérification est utile.');
        results.push({
          conceptId: concept.id,
          title: concept.title,
          subjectId: concept.subjectId,
          priorityScore: score,
          reasons,
          action: 'reprendre',
          estimatedMinutes: 10,
        });
        continue;
      }
    }

    if (record && record.score !== null) {
      if (record.score < 45) {
        score += 40 + (45 - record.score);
        reasons.push(`Maîtrise estimée faible (${record.score} %).`);
      } else if (record.score < 65) {
        score += 22;
        reasons.push(`Maîtrise intermédiaire (${record.score} %).`);
      } else if (isForgotten(record, nowTs)) {
        score += 14;
        reasons.push('Notion non pratiquée depuis plus de trois semaines.');
      }
      if (record.nextReviewAt && record.nextReviewAt <= nowTs) {
        const lateDays = Math.floor((nowTs - record.nextReviewAt) / DAY_MS);
        score += clamp(6 + lateDays, 0, 20);
        reasons.push(
          lateDays > 0 ? `Révision en retard de ${lateDays} jour(s).` : 'Révision arrivée à échéance.',
        );
      }
    }

    const missed = openMistakes.get(concept.id) ?? 0;
    if (missed > 0) {
      score += Math.min(18, missed * 8);
      reasons.push(`${missed} erreur(s) encore ouverte(s) dans le carnet.`);
    }

    const prereqWeak = concept.prerequisiteIds.filter((p) => {
      const r = masteryByConcept.get(p);
      return r && r.score !== null && r.score < 55;
    });
    if (prereqWeak.length) {
      score += 10 * prereqWeak.length;
      reasons.push(
        `Prérequis fragile(s) : ${prereqWeak
          .map((p) => conceptById.get(p)?.title ?? p)
          .join(', ')}.`,
      );
    }

    if (score <= 0) continue;
    results.push({
      conceptId: concept.id,
      title: concept.title,
      subjectId: concept.subjectId,
      priorityScore: Math.round(score),
      reasons,
      action: score > 45 ? 'reprendre' : score > 25 ? 'reviser' : 'consolider',
      estimatedMinutes: 8 + Math.round(clamp(score, 0, 40) / 4),
    });
  }

  return results.sort((a, b) => b.priorityScore - a.priorityScore).slice(0, limit);
}

/* ------------------------ Détection des lacunes --------------------------- */

export interface GapReport {
  conceptId: string;
  title: string;
  missingPrerequisites: { id: string; title: string; score: number | null }[];
  masteryScore: number | null;
}

export function detectGaps(concepts: Concept[], mastery: MasteryRecord[]): GapReport[] {
  const byId = new Map(concepts.map((c) => [c.id, c]));
  const masteryMap = new Map(mastery.map((m) => [m.conceptId, m]));
  const reports: GapReport[] = [];
  for (const concept of concepts) {
    const record = masteryMap.get(concept.id);
    const weak = concept.prerequisiteIds
      .map((id) => {
        const r = masteryMap.get(id);
        const c = byId.get(id);
        if (!c) return null;
        if (r && r.score !== null && r.score >= 65) return null;
        return { id, title: c.title, score: r?.score ?? null };
      })
      .filter((v): v is { id: string; title: string; score: number | null } => v !== null);
    if (!weak.length) continue;
    const score = record?.score ?? null;
    // Un prérequis manquant sur une notion déjà fragile est prioritaire.
    if (score === null || score < 65) {
      reports.push({ conceptId: concept.id, title: concept.title, missingPrerequisites: weak, masteryScore: score });
    }
  }
  return reports;
}

/* ----------------------------- Parcours ----------------------------------- */

export interface LearningPathStep {
  conceptId: string;
  title: string;
  reason: string;
  estimatedMinutes: number;
  depth: number;
}

/**
 * Parcours d'apprentissage : tri topologique des prérequis à partir d'une cible.
 */
export function buildLearningPath(
  targetId: string,
  concepts: Concept[],
  mastery: MasteryRecord[],
  visited = new Set<string>(),
): LearningPathStep[] {
  const byId = new Map(concepts.map((c) => [c.id, c]));
  const masteryMap = new Map(mastery.map((m) => [m.conceptId, m]));
  const steps: LearningPathStep[] = [];

  const walk = (id: string, depth: number): void => {
    if (visited.has(id)) return;
    visited.add(id);
    const concept = byId.get(id);
    if (!concept) return;
    // D'abord les prérequis, ensuite la notion elle-même.
    for (const pre of concept.prerequisiteIds) walk(pre, depth + 1);
    const record = masteryMap.get(id);
    const score = record?.score ?? null;
    if (score !== null && score >= 80) return;
    steps.push({
      conceptId: id,
      title: concept.title,
      reason:
        score === null
          ? 'Notion non évaluée : point d’entrée du parcours.'
          : `Maîtrise estimée à ${score} % : à consolider.`,
      estimatedMinutes: score === null ? 12 : Math.round(16 - score / 10),
      depth,
    });
  };

  walk(targetId, 0);
  // L'ordre est déjà correct : les prérequis sont ajoutés avant la notion.
  return steps;
}

/* ------------------------- Classification des erreurs --------------------- */

const CATEGORY_SIGNALS: Record<string, RegExp[]> = {
  calcul: [/\d\s*[+\-×x*/÷]\s*\d/, /calcul/i, /delta|discriminant|somme|produit/i, /arithm/i],
  methode: [/methode|méthode|démarche|plan|rédig|structur/i, /factoris|développ|isole/i],
  comprehension: [/comprend|consigne|notion|sens|question|interprét/i, /pourquoi|explique/i],
  memorisation: [/date|formule|vocabulaire|retenir|définition|definition|conjugaison/i],
  inattention: [/oubli|signe|unité|unite|recopie|étourderie|inattention|relire/i],
};

/**
 * Classification heuristique locale d'une erreur, avec score de confiance.
 * Résultat toujours modifiable par l'élève (aucune décision irréversible).
 */
export function classifyMistake(input: {
  prompt: string;
  givenAnswer: string;
  correctAnswer: string;
  explanation?: string;
}): { category: Mistake['category']; confidence: number; signals: string[] } {
  const text = `${input.prompt} ${input.explanation ?? ''}`;
  const scores: Record<string, number> = {};
  const signals: string[] = [];
  for (const [category, patterns] of Object.entries(CATEGORY_SIGNALS)) {
    let s = 0;
    for (const p of patterns) {
      if (p.test(text)) {
        s += 1;
        signals.push(`${category} ← ${p.source.slice(0, 24)}`);
      }
    }
    scores[category] = s;
  }
  // Réponse vide → probable inattention ou compréhension.
  if (!input.givenAnswer.trim()) {
    scores.inattention = (scores.inattention ?? 0) + 1;
    signals.push('Réponse vide');
  }
  // Écart numérique faible → calcul.
  const g = Number(input.givenAnswer.replace(',', '.'));
  const c = Number(input.correctAnswer.replace(',', '.'));
  if (Number.isFinite(g) && Number.isFinite(c) && g !== c) {
    const rel = Math.abs(g - c) / Math.max(1, Math.abs(c));
    if (rel < 0.5) {
      scores.calcul = (scores.calcul ?? 0) + 1.5;
      signals.push('Écart numérique proche de la réponse');
    }
  }
  const best = Object.entries(scores).sort((a, b) => b[1] - a[1])[0];
  if (!best || best[1] === 0) return { category: 'comprehension', confidence: 0.2, signals: ['Aucun signal fort'] };
  const total = Object.values(scores).reduce((a, b) => a + b, 0) || 1;
  return {
    category: best[0] as Mistake['category'],
    confidence: Math.round((best[1] / total) * 100) / 100,
    signals,
  };
}

/* --------------------------- Génération d'exercices ----------------------- */

export interface GeneratedExercise {
  prompt: string;
  answer: string;
  latex?: string;
  solution: string[];
  difficulty: 1 | 2 | 3 | 4 | 5;
}

function randInt(min: number, max: number, rng: () => number): number {
  return Math.floor(rng() * (max - min + 1)) + min;
}

/** Générateurs validés — aucun modèle probabiliste, pas d'improvisation. */
export const EXERCISE_GENERATORS: Record<
  string,
  (rng: () => number, difficulty: 1 | 2 | 3 | 4 | 5) => GeneratedExercise
> = {
  discriminant: (rng) => {
    const a = randInt(1, 3, rng);
    const x1 = randInt(-4, 4, rng) || 1;
    const x2 = randInt(-4, 4, rng) || 2;
    const b = -a * (x1 + x2);
    const c = a * x1 * x2;
    const delta = b * b - 4 * a * c;
    return {
      prompt: `Quel est le discriminant de ${a === 1 ? '' : `${a}`}x² ${b >= 0 ? '+' : '−'} ${Math.abs(b)}x ${c >= 0 ? '+' : '−'} ${Math.abs(c)} ?`,
      answer: String(delta),
      latex: `\\Delta = (${b})^2 - 4 \\times ${a} \\times (${c})`,
      solution: [
        'On identifie a, b et c dans ax² + bx + c.',
        `Δ = b² − 4ac = (${b})² − 4 × ${a} × (${c})`,
        `Δ = ${delta}`,
      ],
      difficulty: 2,
    };
  },
  roots: (rng) => {
    const a = 1;
    const x1 = randInt(-5, 4, rng);
    const x2 = x1 + randInt(1, 4, rng);
    const b = -a * (x1 + x2);
    const c = a * x1 * x2;
    return {
      prompt: `Résoudre x² ${b >= 0 ? '+' : '−'} ${Math.abs(b)}x ${c >= 0 ? '+' : '−'} ${Math.abs(c)} = 0. Donner la plus grande solution.`,
      answer: String(x2),
      solution: [
        `Δ = (${b})² − 4×1×(${c}) = ${b * b - 4 * c}`,
        'Δ > 0 : deux solutions',
        `x = (${-b} ± √Δ)/2 → ${x1} et ${x2}`,
      ],
      difficulty: 3,
    };
  },
  'arithmetic-term': (rng) => {
    const u0 = randInt(-5, 10, rng);
    const r = randInt(1, 6, rng);
    const n = randInt(3, 12, rng);
    return {
      prompt: `Suite arithmétique u₀ = ${u0}, raison r = ${r}. Combien vaut u${n === 0 ? '₀' : `_${n}`} ?`,
      answer: String(u0 + n * r),
      solution: [`u${n} = u₀ + ${n}×r`, `= ${u0} + ${n}×${r}`, `= ${u0 + n * r}`],
      difficulty: 2,
    };
  },
  'geometric-term': (rng) => {
    const u0 = randInt(1, 4, rng);
    const q = randInt(2, 3, rng);
    const n = randInt(2, 5, rng);
    return {
      prompt: `Suite géométrique u₀ = ${u0}, raison q = ${q}. Combien vaut u${n} ?`,
      answer: String(u0 * q ** n),
      solution: [`u${n} = u₀ × q^${n}`, `= ${u0} × ${q}^${n}`, `= ${u0 * q ** n}`],
      difficulty: 2,
    };
  },
  percentage: (rng) => {
    const base = randInt(20, 200, rng);
    const p = randInt(5, 40, rng);
    const exact = Math.round(base * p) / 100;
    return {
      prompt: `Combien vaut ${p} % de ${base} ?`,
      answer: String(exact),
      solution: [`${p} % de ${base} = ${base} × ${p}/100`, `= ${exact}`],
      difficulty: 1,
    };
  },
  'linear-equation': (rng) => {
    const a = randInt(2, 9, rng);
    const x = randInt(-6, 9, rng);
    const b = randInt(-10, 10, rng);
    const c = a * x + b;
    return {
      prompt: `Résoudre ${a}x ${b >= 0 ? '+' : '−'} ${Math.abs(b)} = ${c}. Donner x.`,
      answer: String(x),
      solution: [`${a}x = ${c - b}`, `x = ${x}`],
      difficulty: 2,
    };
  },
  'python-loop-count': (rng) => {
    const n = randInt(3, 10, rng);
    return {
      prompt: `Combien de fois s’exécute la boucle : for i in range(0, ${n}) ?`,
      answer: String(n),
      solution: [`range(0, ${n}) parcourt 0, 1, …, ${n - 1}.`, `Soit ${n} itérations.`],
      difficulty: 1,
    };
  },
};

export function generateExercise(
  generatorId: string,
  difficulty: 1 | 2 | 3 | 4 | 5 = 2,
  seed = Math.random(),
): GeneratedExercise | null {
  const generator = EXERCISE_GENERATORS[generatorId];
  if (!generator) return null;
  // PRNG déterministe (mulberry32) pour des exercices reproductibles.
  let t = seed * 0xffffffff;
  const rng = () => {
    t += 0x6d2b79f5;
    let x = t;
    x = Math.imul(x ^ (x >>> 15), x | 1);
    x ^= x + Math.imul(x ^ (x >>> 7), x | 61);
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
  };
  return generator(rng, difficulty);
}

/* --------------------------- Recherche approximative ---------------------- */

export function fuzzyScore(query: string, text: string): number {
  if (!query) return 0;
  const q = query.toLowerCase();
  const t = text.toLowerCase();
  if (t === q) return 1000;
  if (t.startsWith(q)) return 700;
  if (t.includes(q)) return 450;
  // correspondance ondulée (sous-séquence)
  let qi = 0;
  let matches = 0;
  for (let i = 0; i < t.length && qi < q.length; i++) {
    if (t[i] === q[qi]) {
      qi += 1;
      matches += 1;
    }
  }
  if (qi === q.length) return 120 + Math.round((matches / t.length) * 60);
  // tolérance aux fautes de frappe (distance de Levenshtein sur mot clé)
  const dist = levenshtein(q, t.slice(0, Math.max(q.length + 2, 12)));
  if (dist <= Math.max(1, Math.floor(q.length / 4))) return 80 - dist * 8;
  return 0;
}

export function levenshtein(a: string, b: string): number {
  if (a === b) return 0;
  const m = a.length;
  const n = b.length;
  if (!m) return n;
  if (!n) return m;
  let prev = Array.from({ length: n + 1 }, (_, i) => i);
  for (let i = 1; i <= m; i++) {
    const cur = [i];
    for (let j = 1; j <= n; j++) {
      cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    }
    prev = cur;
  }
  return prev[n];
}

/** Résumé extractif local (fréquence de phrases) — pas de modèle, pas de réseau. */
export function summarizeText(text: string, maxSentences = 4): string[] {
  const sentences = text
    .replace(/\s+/g, ' ')
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 24);
  if (sentences.length <= maxSentences) return sentences;
  const freq = new Map<string, number>();
  for (const word of text.toLowerCase().match(/[a-zà-ÿœ]{4,}/g) ?? []) {
    freq.set(word, (freq.get(word) ?? 0) + 1);
  }
  const scored = sentences.map((s, i) => {
    const words: string[] = s.toLowerCase().match(/[a-zà-ÿœ]{4,}/g) ?? [];
    const score = words.reduce((acc, w) => acc + (freq.get(w) ?? 0), 0) / Math.sqrt(words.length || 1);
    return { s, i, score };
  });
  return scored
    .sort((a, b) => b.score - a.score)
    .slice(0, maxSentences)
    .sort((a, b) => a.i - b.i)
    .map((x) => x.s);
}

/* --------------------------- Analyse d'un texte oral --------------------- */

export interface SpeechAnalysis {
  wordCount: number;
  wordsPerMinute: number;
  repeatedStarts: { phrase: string; count: number }[];
  fillers: { word: string; count: number }[];
  longestSentenceWords: number;
  notes: string[];
}

const FILLERS = ['euh', 'heu', 'hum', 'bah', 'ben', 'voilà', 'en fait', 'du coup', 'genre', 'quoi'];

export function analyzeSpeech(transcript: string, durationMs: number): SpeechAnalysis {
  const words = transcript.split(/\s+/).filter(Boolean);
  const minutes = Math.max(durationMs / 60000, 0.05);
  const lower = transcript.toLowerCase();
  const fillers = FILLERS.map((f) => ({
    word: f,
    count: (lower.match(new RegExp(`\\b${f}\\b`, 'g')) ?? []).length,
  })).filter((f) => f.count > 0);
  // répétitions de débuts de phrase
  const starts = new Map<string, number>();
  for (const sentence of transcript.split(/[.!?;]/)) {
    const s = sentence.trim();
    if (!s) continue;
    const key = s.split(/\s+/).slice(0, 2).join(' ').toLowerCase();
    if (key.length < 4) continue;
    starts.set(key, (starts.get(key) ?? 0) + 1);
  }
  const repeatedStarts = Array.from(starts.entries())
    .filter(([, c]) => c >= 3)
    .map(([phrase, count]) => ({ phrase, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 5);
  const sentences = transcript.split(/[.!?]/).map((s) => s.trim()).filter(Boolean);
  const longestSentenceWords = Math.max(
    0,
    ...sentences.map((s) => s.split(/\s+/).filter(Boolean).length),
  );
  const notes: string[] = [];
  const wpm = Math.round(words.length / minutes);
  if (wpm > 200) notes.push('Débit rapide : pensez à ménager des pauses.');
  else if (wpm < 110) notes.push('Débit lent : vous pouvez gagner en fluidité.');
  else notes.push('Débit dans une zone confortable (~110–160 mots/min).');
  if (fillers.length) notes.push('Des hésitations détectées : un indicateur, pas un jugement.');
  return { wordCount: words.length, wordsPerMinute: wpm, repeatedStarts, fillers, longestSentenceWords, notes };
}

export { computeMastery, labelFromScore, isForgotten };
