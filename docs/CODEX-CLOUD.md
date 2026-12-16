# STUDYX × Codex Cloud — intégration du moteur de mémorisation (Mémoire / FSRS)

Document d'intégration destiné à **Codex Cloud** (et à tout agent externe) :
il suffit de ce fichier pour comprendre, faire évoluer et valider le module
Mémoire sans re-découvrir le dépôt. Contenus associés :

- `docs/FLASHCARDS-FORMAT.md` — format JSON v1 des paquets, validation, déduplication, montée vers 2 000 cartes ;
- `docs/FLASHCARDS-MOTEUR.md` — algorithme FSRS-6, planificateur, statistiques, tests ;
- `docs/schemas/flashcards-v1.schema.json` — schéma machine du format.

Branche de travail : `arena/e9ab127d-studyx` (base `main`).

## 1. Ce qui est livré

| Livrable | Où |
|---|---|
| Moteur FSRS-6 pur, sans dépendance, validé vs `ts-fsrs@5.4.2` | `src/arena/core/srs/fsrs.mjs` |
| File du jour, stats, prévisions, rapport de difficultés | `src/arena/core/srs/scheduler.mjs` |
| Format JSON v1, validateur, empreinte/dédup, SVG sûr | `src/arena/core/srs/format.mjs` |
| Types TS (`SrsMemoryRecord`, `CardReviewLog`, …) | `src/arena/core/srs/types.ts` |
| Ports Mastery / Brain / Mistakes + `setBridge()` | `src/arena/core/srs/adapters.ts` |
| Service (import, file, revue, historique, prévision, difficulté) | `src/arena/core/services/srsService.ts` |
| 100 cartes vérifiées, 12 paquets + manifeste | `src/arena/content/flashcards/` |
| Composants React autonomes + page `/memoire` | `src/arena/modules/flashcards/` |
| Tests (7 + 10 + 8 + 8) et vecteurs de référence | `tests/fsrs.test.mjs`, `tests/srs-scheduler.test.mjs`, `tests/flashcards-content.test.mjs`, `tests/srs-service.test.mjs`, `tests/fixtures/fsrs-vectors.json` |
| Route + palette de commandes | `core/registry.ts` (module `13`), `Arena.tsx`, `main.tsx` |

État au moment de l'écriture : `npm test` = **173 tests verts**,
`npm run build` vert (CSS + TypeScript + Vite + service worker),
`npm run audit:content` sans problème.

`npm test` lance `node --experimental-transform-types --import
./tests/helpers/register-ts.mjs --test tests/*.test.mjs` : le helper résout
les imports TypeScript sans extension (syntaxe Vite) et convertit les JSON
importés sans attribut ; `fake-indexeddb` (devDependency) simule IndexedDB
pour le test d'intégration `tests/srs-service.test.mjs` qui exerce le vrai
stockage (import → file → revue → ponts → historique).

## 2. Orientation rapide

```sh
npm ci                    # voir §7 pour les pièges d'installation
npm test                  # node --test tests/*.test.mjs
npm run build             # arena:css → tsc --noEmit → vite build → sw
npm run dev               # serveur de développement Vite
npm run audit:content     # audit des contenus pédagogiques
```

Arborescence pertinente :

```
src/arena/
  core/
    srs/            # cœur pur (.mjs) + types + ports — AUCUN import UI, AUCUN import service
    services/       # srsService.ts (orchestration IndexedDB), flashcardService.ts (ancienne API)
    database/       # tables Dexie (flashcards, cardReviews, decks, concepts…)
    events/bus.ts   # 'flashcard:reviewed'
    registry.ts     # module « 13 » → /memoire
  content/flashcards/  # paquets JSON statiques + manifest + loader index.ts
  modules/flashcards/  # UI : MemoirePage (seul fichier qui importe les services)
src/legacy/core/srs.js  # SM-2 historique — NE PAS MODIFIER (tests note-cards/revision-pwa)
docs/                  # la présente documentation
tests/                 # node --test (moteur, planificateur, contenu, + suite existante)
```

Règle d'architecture : le cœur `core/srs/*.mjs` est **pur** (pas d'IndexedDB,
pas de React, pas de `Date.now()` caché — l'instant est toujours un paramètre).
Toute sortie vers l'application passe par `services/srsService.ts` ou par les
ports de `core/srs/adapters.ts`.

## 3. Interfaces vers Mastery, Brain et Mistakes

`core/srs/adapters.ts` définit le contrat (voir l'en-tête du fichier) :

| Port | Interface | Implémentation par défaut |
|---|---|---|
| **Mastery** | `MasteryPort.syncFromReview({ card, log, correct })` | `recordManualAttempt` (`attemptService`) avec `exerciseId: 'fc:<id>'` — alimente le score explicable de la notion si `card.conceptId` est défini |
| **Brain** | `BrainPort.attachCard / detachCard / cardsForConcept` | ressources `type: 'flashcard'` sur `concepts` + événement `concept:updated` (idempotent) |
| **Mistakes** | `MistakesPort.reviewFromCard({ mistakeId, correct, log })` | `reviewMistake(id, correct ? 'reussi' : 'echoue', « Flashcard n/4 … »)` si `card.mistakeId` est défini |

Flux sortant (depuis `reviewCardFsrs`) :

1. carte mise à jour + journal `cardReviews` écrit ;
2. `emit('flashcard:reviewed', { cardId, grade, deckId, intervalDays, state })`
   (champs `intervalDays?`/`state?` ajoutés au bus) ;
3. si `card.conceptId` → pont Mastery ; si `card.mistakeId` → pont Mistakes.

Flux entrant (depuis les autres modules) :

- `flashcardService.createCardFromMistake(mistake)` crée une carte liée
  (`origin: 'erreur'`, `mistakeId` renseigné) → la boucle se referme à la
  première revue ;
- `srsService.attachCardToConcept(cardId, conceptId)` / `detachCardFromConcept`
  / `cardsForConcept(conceptId)` gèrent le lien Brain ;
- remplacement total/partiel d'un pont : `setBridge({ mastery: … })` (tests,
  variantes, intégrations tierces) — le moteur n'est jamais touché.

Chaque port est **idempotent** : réévaluer ne crée jamais de doublon.

## 4. Persistance et événements

- Table `cardReviews` (append-only) : `id, cardId, deckId, at, rating, state,
  elapsedDays, scheduledDays, stability, difficulty, retrievability,
  intervalDays, dueAfter, source` — liste dans `TABLE_NAMES`/`ALLOWED_TABLES`
  de `database/db.ts` + `storage/validation.ts` ;
- état sur la ligne carte : `Flashcard.srs` (`SrsMemoryRecord` sérialisé) +
  `due`, `intervalDays`, `reps`, `lapses`, `cardType`, `fingerprint`, `packId`,
  `origin` (`pack` | `utilisateur` | `erreur` | `note`) ;
- jour en **Pacific/Tahiti** (`ids.ts` : `dayKey`/`startOfDay`,
  `scheduler.mjs` : `localDayKey`) — les quotas de nouvelles cartes et les
  séries comptent sur ce fuseau ;
- import des paquets : `importBuiltinPacks({ force? })` — idempotent
  (identifiants stables), `force` remet à zéro (progrès perdus).

## 5. Interface utilisateur

- Route `/#/memoire`, module `13` (icône `Repeat`, groupe Intelligence) —
  `registry.ts` + lazy `Arena.tsx` + regex/palette `main.tsx` ;
- page `MemoirePage.tsx` : onglets **Réviser / Paquets / Suivi** ; seul fichier
  (avec `useSrsSession.ts`) qui importe les services — les autres composants
  sont **props-only** (`CardRenderer`, `RatingBar`, `ReviewPlayer`,
  `ForecastChart`, `HistoryPanel`, `index.ts`) ;
- clavier : `Espace`/`Entrée` retourne, `1–4` note, `Esc` termine ;
- styles : `modules/flashcards/memoire.css` (classes `srs-*`, jetons du design
  system, cibles tactiles ≥ 44 px pour iPad) ; les utilitaires Tailwind sont
  générés depuis `@source './modules'` (`npm run arena:css`) ;
- tout est embarqué : aucun appel réseau, fonctionne hors connexion une fois la
  PWA installée (les paquets sont dans le bundle de `srsService`) ;
- identité **STUDYX 01B** : français intégral, `BrandMark`, tokens
  `--primary #4576c2` / `--ink #1a2230`, pas de nouveau service externe.

`LanguagesPage.tsx` (onglet Langues) continue d'utiliser
`flashcardService.reviewCard` / `dueCards` / `deckStats` — l'ancienne signature
est conservée et délègue désormais au moteur FSRS.

## 6. Faire évoluer le contenu (vers 2 000 cartes)

Procédure détaillée dans `docs/FLASHCARDS-FORMAT.md` (§ « Étendre vers
2 000 cartes »). Résumé :

1. écrire un paquet JSON conforme (`format: studyx-flashcards`, `version: 1`) ;
2. l'ajouter à `manifest.json` **et** à `CARD_PACKS` (`content/flashcards/index.ts`) ;
3. `npm test` (validation croisée + planchers de couverture) ;
4. rien d'autre : `importBuiltinPacks` importe les nouvelles cartes au
   prochain lancement, sans migration.

Périmètre éditorial : seconde générale (France), toutes matières, contenu
original, source explicite par carte, aucun droit d'auteur repris.

## 7. Pièges connus (lire avant d'installer/corriger)

- **`npx tsc --noEmit` ne fonctionne pas** : `npx` installe le paquet fausse
  nommé `tsc`. Utiliser `npm run build` ou `./node_modules/.bin/tsc --noEmit`.
- **Node ≥ 22.15** est requis pour les tests (`module.registerHooks`) et
  ≥ 22.18 pour le stripping natif des types ; un Node plus ancien échoue au
  lancement de `npm test`, pas à la compilation.
- **`npm ci` peut échouer** sur le postinstall `onnxruntime-node` (téléchargement
  NuGet bloqué dans les environnements sans accès complet) : utiliser
  `npm ci --ignore-scripts` — esbuild/vite fonctionnent quand même (binaires
  livrés via `@esbuild/*`).
- **Pas de navigateur Playwright** dans certains environnements : les tests
  navigateur (`test:release`) nécessitent `npx playwright install chromium`.
  La suite `npm test` (node --test) est la référence sans navigateur.
- **Ne jamais toucher à `src/legacy/core/srs.js`** : les tests
  `note-cards` / `revision-pwa` affirment des sorties SM-2 (« Dans 1 jour »).
- **Ne pas casser les listes de routes fixes** des tests navigateur si vous
  ajoutez une route (elles vérifient le contenu des menus).
- Le CSS des modules est scanné par Tailwind (`arena.input.css` →
  `@source './modules'`) : une classe `srs-*` **maison** doit être écrite dans
  `memoire.css`, pas inventée dans le JSX.

## 8. Définition de « terminé » pour une tâche Mémoire

- [ ] `npm test` vert (suites FSRS, planificateur, contenu et service
      d'intégration incluses) ;
- [ ] `npm run build` vert (tsc sans erreur + build Vite + PWA) ;
- [ ] `npm run audit:content` sans problème si du contenu a bougé ;
- [ ] tout texte d'interface en français, jetons 01B, pas de dépendance npm
      ajoutée sans accord explicite ;
- [ ] documentation mise à jour (`FLASHCARDS-*`, `CODEX-CLOUD.md`) si un
      contrat a changé ;
- [ ] la page reste utilisable hors connexion et sur viewport iPad
      (targets tactiles ≥ 44 px, pas de dépendance réseau).

## 9. Roadmap

1. ✅ Moteur FSRS-6 + tests de référence ;
2. ✅ Format v1, validateur, déduplication, schéma JSON ;
3. ✅ 100 cartes / 12 paquets vérifiés ;
4. ✅ Service, ponts Mastery/Brain/Mistakes, persistance, événements ;
5. ✅ UI `/memoire` (Réviser, Paquets, Suivi), clavier, styles ;
6. ▢ Production progressive 100 → 2 000 cartes (paquets thématiques, voir
   `FLASHCARDS-FORMAT.md`) ;
7. ▢ Ponts optionnels : liens Brain depuis l'UI de la carte, export/import de
   paquets utilisateurs, statistiques avancées par matière ;
8. ▢ Tests navigateur dédiés à `/memoire` (file, note, aperçu) dans la suite
   Playwright existante.
