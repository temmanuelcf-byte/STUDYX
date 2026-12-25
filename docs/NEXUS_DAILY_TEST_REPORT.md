# Vérification des révisions quotidiennes

| Vérification | Résultat observé |
| --- | --- |
| `npm test` | 250 réussites. Trois tests couvrent la priorisation, les durées, les cartes suspendues et les exercices de vérification. |
| `npm run build` | Compilation TypeScript, build Vite et service worker généré. L’avertissement de taille d’un bundle existant subsiste. |
| `CHROME_PATH=/usr/bin/chromium node --test tests/daily-learning-browser.mjs` | Parcours invité avec séance, correction à la demande, pause, modification du programme, rechargement hors ligne, bilan, repos, import Fusion, déduplication et mise à jour de la date FSRS. Dock vérifié en tablette. |
| `tests/nexus2.mjs` avec Chromium | Navigation, reprise depuis les widgets, recherche, 85 outils, raccourcis et formats de 320 à 1 180 px vérifiés. |
| `node tests/ai-suite-browser.mjs` | Parcours PDF et DOCX, citations, recherche, quiz, cartes, Brain et modes locaux vérifiés. |
| `tests/pwa.mjs` avec Chromium | Six scénarios réussis, dont installation, mise en cache des modules, consultation et exercice hors ligne, export et restauration. |
| axe-core sur `.daily-learning` | Aucune violation automatique des règles exécutées à 390 et 1 180 px dans Chromium. |

Les formats de test comprennent le téléphone en 390 × 844 et la tablette en 820 × 1 180 et 1 180 × 820. Ces mesures utilisent un navigateur de bureau. WebKit a été téléchargé mais son lancement est bloqué par des bibliothèques système absentes. Le vrai Safari iPadOS, le tactile physique et l’Apple Pencil restent à vérifier.

Le pack essentiel ajoute dix chapitres, soit environ 180 ko non compressés. Les autres chapitres sont chargés à la demande. Le débit d’images et la consommation d’énergie sur iPad n’ont pas été mesurés.
