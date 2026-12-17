# Vérification des ateliers Infinity

| Contrôle | Couverture |
| --- | --- |
| `npm test` | 228 tests réussis, dont six nouveaux sur les échelles et les unités, les 118 éléments, l’aire d’un triangle, le modèle logistique, l’énergie du ressort et les bornes de Flow. |
| TypeScript strict sur `engine.ts` et `units.ts` | Vérification réussie des deux moteurs, en complément de la compilation globale de STUDYX. |
| `npm run build` | Compilation des types, build Vite et inventaire PWA réussis. |
| `tests/advanced-modules-browser.mjs` | Traversée des neuf ateliers sur Chromium en largeur 390 px, WebGL logiciel, perte de contexte et vue 2D Anatomy, choix d’un élément, sauvegarde Dimension, simulations, CSV, programme Flow, import et lecture d’un PDF et réouverture hors ligne. |

Le contrôle axe-core WCAG A/AA sur les zones Infinity, Quantum et Flow à 390 px ne signale plus d’écart automatisé. Le premier passage a permis de corriger les noms accessibles des cases du tableau périodique.

Les tests de géométrie et de physique vérifient les formules et non la précision d’une expérience réelle. Les essais physiques sur Mac, iPhone, iPad et Apple Pencil restent à réaliser.
