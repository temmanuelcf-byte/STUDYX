/**
 * Helper Node : permet à `node --test` d'importer les modules TypeScript du
 * dépôt (imports sans extension, répertoires avec index.ts, JSON sans
 * attribut d'import). Enregistré par `package.json` via `--import`.
 *
 * La stripping des types est native de Node ≥ 22.18 ; ici on ne règle que
 * la résolution des spécificateurs écrits pour Vite.
 */
import { registerHooks } from 'node:module';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const PROJECT_SOURCE = new URL('../../src/', import.meta.url).href;

const TS_EXTENSIONS = ['.ts', '.tsx', '.mjs', '.js', '.json'];

function isRelative(specifier) {
  return specifier.startsWith('./') || specifier.startsWith('../');
}

registerHooks({
  resolve(specifier, context, nextResolve) {
    // Essai du spécificateur tel quel (comportement Node par défaut).
    try {
      return nextResolve(specifier, context);
    } catch (error) {
      if (!isRelative(specifier) || TS_EXTENSIONS.some((ext) => specifier.endsWith(ext))) {
        throw error;
      }
      // Import sans extension : on tente .ts puis /index.ts.
      for (const suffix of ['.ts', '.tsx', '/index.ts']) {
        try {
          return nextResolve(`${specifier}${suffix}`, context);
        } catch {
          /* candidat suivant */
        }
      }
      throw error;
    }
  },

  load(url, context, nextLoad) {
    // Les imports JSON sont écrits sans attribut `with { type: 'json' }`
    // (syntaxe Vite) : on les convertit en module ES.
    if (url.startsWith(PROJECT_SOURCE) && url.endsWith('.json') && !context.importAttributes?.type) {
      const source = readFileSync(fileURLToPath(url), 'utf8');
      return { format: 'module', source: `export default ${source};`, shortCircuit: true };
    }
    return nextLoad(url, context);
  },
});
