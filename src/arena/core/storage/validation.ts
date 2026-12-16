/** Validation stricte des données importées — jamais de code exécuté. */
import type { ExportBundle } from '../types';

export interface ValidationResult {
  ok: boolean;
  error?: string;
  warnings: string[];
}

const ALLOWED_TABLES = new Set([
  'subjects', 'chapters', 'concepts', 'conceptLinks', 'attempts', 'mistakes', 'mastery',
  'reviewSessions', 'flashcards', 'cardReviews', 'decks', 'projects', 'timeline', 'oralSessions',
  'vocabLists', 'langProgress', 'maps', 'historyEvents', 'historyPeriods', 'customTimelines',
  'codeProjects', 'timetable', 'homework', 'assessments', 'goals', 'prefs', 'searchIndex',
]);

const FORBIDDEN_KEYS = ['__proto__', 'constructor', 'prototype'];

function hasForbiddenKeys(value: unknown, depth = 0): boolean {
  if (depth > 12 || value === null || typeof value !== 'object') return false;
  if (Array.isArray(value)) return value.some((v) => hasForbiddenKeys(v, depth + 1));
  for (const key of Object.keys(value as Record<string, unknown>)) {
    if (FORBIDDEN_KEYS.includes(key)) return true;
    if (hasForbiddenKeys((value as Record<string, unknown>)[key], depth + 1)) return true;
  }
  return false;
}

export function validateBundle(raw: unknown): ValidationResult {
  const warnings: string[] = [];
  if (!raw || typeof raw !== 'object') return { ok: false, error: 'Fichier illisible : objet JSON attendu.', warnings };
  if (hasForbiddenKeys(raw)) return { ok: false, error: 'Contenu rejeté : clés interdites détectées.', warnings };
  const bundle = raw as Partial<ExportBundle>;
  if (bundle.format !== 'studyx-extension') {
    return { ok: false, error: 'Format non reconnu : ce fichier n’est pas un export STUDYX.', warnings };
  }
  if (typeof bundle.version !== 'number' || bundle.version < 1) {
    return { ok: false, error: 'Version d’export invalide.', warnings };
  }
  if (!bundle.data || typeof bundle.data !== 'object') {
    return { ok: false, error: 'Aucune donnée à importer.', warnings };
  }
  const empty = Object.entries(bundle.data).every(([, v]) => !Array.isArray(v) || v.length === 0);
  if (empty) warnings.push('Le fichier ne contient aucune donnée exploitable.');
  for (const key of Object.keys(bundle.data)) {
    if (!ALLOWED_TABLES.has(key)) warnings.push(`Table inconnue ignorée : ${key}`);
    const rows = (bundle.data as Record<string, unknown>)[key];
    if (rows !== undefined && !Array.isArray(rows)) {
      return { ok: false, error: `Structure invalide pour « ${key} » : tableau attendu.`, warnings };
    }
    if (Array.isArray(rows)) {
      for (const row of rows) {
        if (row && typeof row === 'object' && typeof (row as { id?: unknown }).id !== 'string') {
          if (key !== 'mastery') {
            warnings.push(`Entrée sans identifiant ignorée dans ${key}.`);
          }
        }
      }
    }
  }
  if (typeof bundle.version === 'number' && bundle.version > 99) {
    warnings.push('Version d’export inconnue : import au mieux, vérifiez vos données après.');
  }
  return { ok: true, warnings };
}
