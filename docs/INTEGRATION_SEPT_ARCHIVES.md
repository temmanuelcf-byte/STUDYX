# Rapport d’intégration des sept archives

Base STUDYX : `19337c4` (Nexus 2). Branche locale `integration/sept-archives`, dans un worktree distinct. Le projet de production et le checkout existant ont été conservés. Les archives ont été inventoriées avant extraction, puis les builds Vite ou Next ont été isolés par projet. Les installations ont utilisé les fichiers de verrouillage disponibles et `--ignore-scripts`. AUBE n’avait aucun verrouillage, donc un premier `package-lock.json` a été généré.

| Ordre | Archive et architecture | Résultat et incompatibilités |
| --- | --- | --- |
| 1 | Navigation, React 19/Vite/Tailwind 4 et démo à routes hash | Nexus 2 conserve son routeur, ses cinq destinations, ses réglages et ses données. Adaptation de l’effacement d’historique à la boîte Récents, avec confirmation, conservation des épingles et restauration du focus. Le catalogue factice, la police Manrope et le logo du prototype sont restés dans l’archive. |
| 2 | Apple Pencil, moteur Pointer Events/Canvas, IndexedDB et démonstrateur React | Professor conserve son SVG, ses outils, le format des traits, leur stockage et l’export PDF. Le stylo Pencil utilise maintenant la pression lissée et gère une mesure nulle au relâchement. L’épaisseur reste uniforme pour chaque trait dans le format existant. Le moteur de rejet de paume, la pagination et le magasin IndexedDB de la démo nécessitent une adaptation plus large. |
| 3 | Brain, moteur Three.js direct 0.187 avec un jeu de données de démo | Brain Universe conserve sa scène React Three Fiber, les notions de STUDYX et les versions de Three déjà résolues par son lockfile. La recherche ajoute un repli à une faute sur les mots du titre quand la recherche existante est vide. Aucun graphe de démo importé ni migration de données. |
| 4 | AUBE, passerelle Next 16, Zod 3, Scriptable et adaptateurs HTTPS | Livré comme service indépendant avec un schéma JSON documenté. Le fuseau Tahiti est accepté et le service démarre sans PostgreSQL quand la base facultative est absente. La sonde conserve le contrôle de base lorsqu’elle est configurée. Le calendrier des vacances A/B/C reste métropolitain. Les adaptateurs privés, les jetons et le widget natif restent à configurer et à vérifier. |
| 5 | FINANCEX, six modules React/Tailwind de leçons, laboratoires et quiz | Intégrés sous `/#/finance`, avec défi final. Navigation Nexus, feuille CSS circonscrite et progression IndexedDB du profil STUDYX. Aucun compte de trading, flux de marché ou transfert de notes. Les couleurs sémantiques des laboratoires restent propres aux graphiques. |
| 6 | JARVIS, guide React pour les Raccourcis Apple | Guide autonome et checklist locale renforcée contre un stockage absent ou malformé. Quatre parcours de configuration manuelle. ChatGPT est facultatif. Aucun raccourci natif installé, aucun agenda lu et aucune commande exécutée sur des appareils Apple. |
| 7 | TYPEX, application React/Vite, PWA, Dexie, Zustand, Zod et Recharts | Projet autonome. Sa base `typex` et son service worker restent isolés de STUDYX. Les tests Playwright acceptent le Chromium système. Le déploiement éventuel doit avoir son propre domaine ou origine, le service worker de TYPEX ayant une portée racine. |

## Risques et suites

- Compatibilité physique iPad, Apple Pencil, Siri et Scriptable à vérifier. Les tests Chromium utilisent des événements synthétiques ou des mocks lorsqu’ils portent sur ces API.
- Les données d’AUBE en mode réel nécessitent des adaptateurs HTTPS privés, des données strictement nécessaires et un accord explicite avant tout transfert. Les tests s’exécutent en démo ou en accès anonyme, sans profil scolaire réel.
- Aucun fichier de licence global n’a été identifié dans les sept ZIP. Conserver la provenance des éléments fournis et clarifier les droits sur les médias et jeux de données avant redistribution publique. Les dépendances restent couvertes par leurs propres licences.
- Les fichiers de jetons, les fichiers de profil, les captures de test et les répertoires de build ne sont pas inclus dans les livraisons des projets autonomes.
- Aucune mise en production ni mise à jour du site Vercel pendant cette intégration. La branche est locale pour éviter le déclenchement d’un déploiement automatique.

## Reproduction locale

- STUDYX : `npm ci`, `npm test`, `npm run build`, puis `npm run preview -- --port 5187`. Depuis le second terminal, `CHROME_PATH=/usr/bin/chromium node tests/archive-integration-browser.mjs`.
- AUBE : `npm ci`, `npm run typecheck`, `npm run build`, puis `npm run start`. Exemples : `/api/v1/aube?tz=Pacific%2FTahiti` et `/api/health`.
- JARVIS : `npm ci`, `npm run build`, puis `npm run preview`.
- TYPEX : `npm ci`, `npm run build`, `npx vitest run`. Démarrer `npm run preview -- --port 4173` avant `CHROME_PATH=/usr/bin/chromium npx playwright test`.

## Résultats de l’audit des sources

Navigation 5 tests, Pencil 113, Brain 46 et TYPEX 304. Les six applications Vite fournies ont produit un build. La passerelle AUBE a passé la vérification TypeScript, puis son build a réussi après avoir rendu la base facultative pour le démarrage.

## Résultats de l’intégration

| Projet | Vérifications exécutées | Résultat |
| --- | --- | --- |
| STUDYX | Build et suite `npm test` | 241 tests réussis, dont pression, recherche et calcul financier. |
| STUDYX | Chromium | Nexus 2, scénario d’intégration des archives, Professor (deux scénarios), Brain Universe, Atlas et Space. Réussis. Le scénario Professor V3 a réussi seul après un délai dépassé lors d’une exécution simultanée. |
| AUBE | Build, TypeScript et API locale | Santé sans PostgreSQL, démo Tahiti, rejet des paramètres invalides et refus du mode réel sans jeton. |
| JARVIS | Build et Chromium | Reprise après une valeur locale malformée, ouverture et fermeture du guide, conservation de la checklist après rechargement. |
| TYPEX | Build, Vitest et Playwright | 304 tests unitaires et 5 parcours Chromium réussis, dont reprise hors connexion et restauration d’une sauvegarde. |

Les tests de navigation réutilisent Chromium sous Linux. Les essais WebKit et iPad natifs sont hors des vérifications exécutées. Le pack noyau Finance, chargé à l’ouverture du module, représente environ 147 kB de JavaScript et 50 kB de CSS avant gzip selon Vite. Le build STUDYX signale encore des chunks partagés volumineux et l’avertissement antérieur sur JessieCode dans JSXGraph.
