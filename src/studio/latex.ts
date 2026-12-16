/** Rendu KaTeX des formules, partagé par l’écran et les exports.
 * La feuille de style est importée par l’enveloppe du Studio (composant),
 * pas ici : ce module reste importable sous Node pour les tests. */

import katex from 'katex';

export function renderLatex(source: string, display = true): string {
  const src = (source || '').trim();
  if (!src) return '';
  try {
    return katex.renderToString(src, {
      displayMode: display,
      throwOnError: true,
      trust: false,
      strict: false,
      maxExpand: 500,
      output: 'htmlAndMathml',
    });
  } catch {
    return `<span class="sx-latex-error">${escapeXml(src)}</span>`;
  }
}

export function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}
