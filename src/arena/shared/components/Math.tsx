import katex from 'katex';
// La feuille de style est indispensable : sans elle, `renderToString` produit du
// HTML non stylé (vlist en display:inline, pas de police mathématique, traits étirés).
import 'katex/dist/katex.min.css';
import { useMemo } from 'react';

/** Rendu LaTeX via KaTeX — aucune exécution de code arbitraire. */
export function Tex({ children, display = false, className }: { children: string; display?: boolean; className?: string }) {
  const html = useMemo(() => {
    try {
      return katex.renderToString(children, {
        throwOnError: false,
        displayMode: display,
        output: 'html',
        trust: false,
      });
    } catch {
      return children;
    }
  }, [children, display]);
  // `block` : formule centrée sur sa propre ligne, avec défilement horizontal
  // interne si elle dépasse (jamais d'élargissement de la carte parente).
  if (display) {
    return (
      <div
        className={`w-full max-w-full overflow-x-auto ${className ?? ''}`}
        dangerouslySetInnerHTML={{ __html: html }}
      />
    );
  }
  return (
    <span
      className={`inline-block max-w-full overflow-x-auto align-middle ${className ?? ''}`}
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}
