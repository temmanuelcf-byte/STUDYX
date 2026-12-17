# Rapport de tests

## Référence avant modifications

- `npm test` : 140 tests exécutés et réussis.
- `npm run audit:content` : aucun problème structurel détecté.
- Artefacts de la publication 01B : entrée JS d’environ 1,3 Mio, CSS d’environ 297 Kio et fichiers WebLLM de 5,3 Mio chacun. Ces tailles disque ne décrivent ni le trafic initial réel ni le temps d’interaction.

## Premier lot des fondations

| Vérification exécutée | Résultat |
|---|---|
| `npm test` | 140/140 après le lot |
| `npm run build:sites` | TypeScript, Vite et empaquetage PWA/Worker réussis |
| `npm run test:database` | 9/9 sur PGlite local, dont isolation des comptes et révision périmée |
| `tests/design-system-browser.mjs` | Bouton, champ invalide, dialogue, Échap, retour du focus, Cmd/Ctrl+K, axe et contrôle de débordement à 390, 820 et 1 440 px |
| `tests/responsive-browser.mjs` | 30 routes à 390 px, aucune erreur de page |
| `tests/accessibility-browser.mjs` | 6 routes, aucune violation axe sur les contrôles exécutés après correction |

Les tests navigateur utilisent Chromium Linux sur le build local. Ils ne constituent pas une certification WCAG et ne remplacent pas Safari, VoiceOver ou un essai sur iPad/iPhone. Les parcours PRONOTE avec données scolaires et les suites navigateur complètes ne font pas partie de cette exécution. Aucun déploiement V2 n’a été effectué.

### Mesure des artefacts

| Artefact | 01B (kB / gzip) | Premier lot V2 (kB / gzip) |
|---|---:|---:|
| Entrée JavaScript | 1 298,90 / 431,63 | 1 302,27 / 432,84 |
| CSS principal | 303,98 / 58,08 | 308,21 / 58,96 |
| Inter variable Latin | — | 48,37 kB WOFF2 |

Mesures issues des logs Vite. Le chunk WebLLM reste à 5 530,52 kB et déclenche l’avertissement de taille. Le temps de chargement côté appareil, la latence et la mémoire restent à mesurer lors des lots de performance.

## Lot parallèle Arena et navigation

- `npm test` : 142 tests réussis, dont deux tests de livraison couvrant les six formats, les références croisées, les collisions, les chemins hors dossier et les liens symboliques.
- `npm run build:sites` : compilation et empaquetage réussis. L’avertissement de taille WebLLM subsiste.
- `tests/workspace-navigation-browser.mjs` : catégories, préférence IndexedDB après rechargement, reprise des anciennes préférences, rail à 1 000 px et menu mobile à 390 px, testés sur Chromium.
- `tests/accessibility-browser.mjs` : six routes contrôlées, aucune violation axe sur les contrôles exécutés.
- Les livraisons Arena ont été simulées avec des données de test. La validation scientifique, les essais Apple Pencil et la revue des sources réelles sont à faire à réception. Aucun déploiement.

## Intégration de Sessions, Mémoire et Studio

- Installation des dépendances figées avec `npm ci --ignore-scripts`. Seul ajout de dépendance, fake-indexeddb pour les tests.
- `npm test` : 209 réussis. Vérifications du catalogue de séances, des 100 flashcards, du moteur FSRS, de l’isolation des documents Studio et de leur présence dans l’export.
- `npm run build:sites` : réussi. Le budget WebLLM reste à traiter.
- `tests/arena-joined-browser.mjs` : ouverture des trois modules, séance Vecteurs, chargement des 100 flashcards, création d’une fiche dans Studio visuel et ouverture de cette fiche après rechargement. Studio texte reste accessible.
- Aucun test de reprise d’une séance en cours ni d’import PRONOTE avec un compte réel.
