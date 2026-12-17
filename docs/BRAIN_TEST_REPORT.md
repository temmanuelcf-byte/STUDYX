# Vérification Brain Universe

| Contrôle | Couverture |
| --- | --- |
| `npm test` | 222 tests réussis, dont quatre tests nouveaux sur le catalogue, les références, les doublons, les cycles, le focus et la disposition. |
| TypeScript strict sur `engine.ts` | Vérification réussie. La configuration TypeScript générale de STUDYX continue à s’appliquer au reste du projet. |
| `npm run build` | Compilation des types, build Vite et inventaire PWA réussis. |
| `tests/brain-universe-browser.mjs` | Scénario Chromium réussi avec WebGL logiciel. Sélection 3D d’une matière, rotation, zoom, vue 2D, recherche, focus, filtres, ajout d’une notion et d’une relation, restauration, export, repli après perte de contexte et réouverture hors ligne. |

Les premiers essais de navigateur ont conduit à expliciter les libellés accessibles des sélecteurs. Aucun test physique d’appareil Apple n’a été réalisé.
