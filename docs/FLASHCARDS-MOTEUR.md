# Flashcards STUDYX — moteur de révision FSRS-6

Document technique du moteur de mémorisation du module **Mémoire**
(`/#/memoire`). Sources de vérité du code :

- `src/arena/core/srs/fsrs.mjs` — algorithme FSRS-6 pur (JSDoc, sans dépendance) ;
- `src/arena/core/srs/scheduler.mjs` — file du jour, statistiques, prévisions ;
- `src/arena/core/srs/types.ts` — types TypeScript partagés ;
- `tests/fsrs.test.mjs`, `tests/srs-scheduler.test.mjs`, `tests/fixtures/fsrs-vectors.json`.

## Pourquoi FSRS-6

FSRS (Free Spaced Repetition Scheduler) est l'algorithme ouvert de référence
actuel, intégré à Anki. STUDYX implémente **FSRS-6.0** : 21 poids + facteur de
décroissance, rétention visée **0,90**, intervalle maximal 36 500 jours.

La référence d'implémentation est `ts-fsrs@5.4.2` (MIT) : ses 20 vecteurs de
référence ont été extraits dans `tests/fixtures/fsrs-vectors.json` et notre
moteur les reproduit **à l'identique** (test « FSRS : le moteur reproduit les
20 vecteurs de référence »). Aucune dépendance npm n'est ajoutée : le moteur est
livré en pur JavaScript dans le dépôt.

### Paramètres (`DEFAULT_PARAMS`, `fsrs.mjs`)

| Paramètre | Valeur | Rôle |
|---|---|---|
| `w` (21 poids) | `FSRS6_DEFAULT_W` | poids appris (tirés de ts-fsrs `default_w`) |
| `requestRetention` | `0.90` | rétention visée |
| `maxInterval` | `36500` | plafond d'intervalle (jours) |
| `enableShortTerm` | `true` | mémoire à court terme (étapes d'apprentissage) |
| `learningSteps` | `[1, 10]` minutes | étapes neuves (Again → 1 min, Good → 10 min) |
| `relearningSteps` | `[10]` minute | étape en réapprentissage |
| `fuzz` | désactivé | intervalles déterministes (reproductibilité) |

`computeDecayFactor` calcule `factor = exp(ln(requestRetention)/decay) − 1`
(le « − 1 » est indispensable : il garantit `R(0) = requestRetention`).

## États et transitions

États (`CARD_STATE`) : `new` → `learning` → `review` → (oubli) → `relearning`
→ `review`.

Notes : `1` Again (oubli), `2` Hard, `3` Good, `4` Easy (`RATING`).

Stratégie d'étapes (vérifiée par les vecteurs de référence) :

- carte en `relearning` ou `review` → une seule étape `[10 min]` ; sinon `[1, 10]` min ;
- Again → étape 0 (1 min ou 10 min), Hard → moyenne des deux étapes,
  Good → étape suivante, Easy → **graduation immédiate** en `review` ;
- une étape < 1 440 min garde l'état courant avec `scheduledDays = 0` (affichage
  « 0 jour ») ; une étape ≥ 1 440 min (i.e. graduation) passe en `review` ;
- un Again en état `review` incrémente `lapses` ;
- nouvel intervalle : `clamp(round(S × IM), 1, maxInterval)` où
  `IM = (requestRetention ^ (1/decay)) − 1` converti depuis
  `intervalModifier` (rétention 0,90).

Formules principales :

- réactivité `R = (1 + factor × t / S)^(−decay)` avec `decay = −0.5` ;
- `S₀(g)`, `D₀(g)` à la première note (voir `initStability` / `initDifficulty`) ;
- `D` borné à [1, 10] (`nextDifficulty`, décroissance exponentielle vers 5) ;
- `S_recall`, `S_forget`, `S_shortterm` (`nextRecallStability`,
  `nextForgetStability`, `nextShortTermStability`).

## API `fsrs.mjs`

```js
import {
  RATING, CARD_STATE, DEFAULT_PARAMS,
  reviewMemory,        // (memory, now, grade, params) → { memory, log } — log = état AVANT révision
  previewRatings,      // { 1..4: { memory, log } } pour les 4 boutons
  getRetrievability,   // (memory, now, params) → 0..1
  retrievability,      // (stability, elapsedDays, params) → 0..1
  serializeMemory, deserializeMemory,   // ↔ JSON (SrsMemoryRecord)
  createMemory, cloneMemory,
} from '…/srs/fsrs.mjs';
```

`log` contient : `at`, `rating`, `state`, `elapsedDays`, `scheduledDays`,
`stability`, `difficulty`, `retrievability` — c'est la **capture d'état avant**
la note, ce qui rend le journal d'historique inaltérable.

## API `scheduler.mjs` (couche carte STUDYX)

| Fonction | Rôle |
|---|---|
| `memoryOfCard(card, now)` | mémoire FSRS de la carte ; **migration douce SM-2** : carte sans `srs` mais `intervalDays > 0` et `reps > 0` → état `review` avec `stability = intervalDays`, `difficulty = 5` (aucun progrès perdu) |
| `applyReview(card, grade, now, params)` | → `{ card, log, before, next }` ; écrit `due`, `intervalDays`, `reps`, `lapses`, `srs` sur la carte |
| `previewCard(memory, now)` | délais des 4 boutons `{ 1..4: { due, scheduledDays, state, delayMs } }` (croissants) |
| `buildQueue(cards, opts)` | file du jour (voir ci-dessous) |
| `dueCounts(cards, now)` | `{ new, learning, review, total, suspended, ahead }` |
| `historySummary(logs, now)` | synthèse d'historique (voir ci-dessous) |
| `forecastDue(cards, {days})` | échéances par jour local (14 jours par défaut, aujourd'hui inclus) |
| `difficultyReport(cards, opts)` | leeches / fragiles / mûres (voir ci-dessous) |
| `formatDelay(from, to)` | délai relatif en français (« dans 10 min », « demain ») |
| `cardRetrievability(card, now)` | réactivité estimée à l'instant T |
| `localDayKey` / `startOfLocalDay` / `endOfLocalDay` | jours **Pacific/Tahiti** (identité STUDYX) |

### File du jour (`buildQueue`)

- Ordre : **apprentissage/réapprentissage** (par échéance) → **révisions dues**
  (plus anciennes d'abord, plafond `maxReviews` = 400) → **nouvelles** (plus
  anciennes d'abord, quota `newPerDay` = 20/jour Tahiti, décompté via les
  journaux de la journée) ;
- cartes `suspended` exclues (`includeSuspended` pour les diagnostics) ;
- retourne `items`, `counts` (`learning`, `review`, `new`, `newTaken`,
  `newCapped`, `reviewCapped`, `suspended`, `total`) et `estimatedMinutes`
  (~6 s/révision, 10 s/apprentissage, 15 s/neuve).

### Historique (`historySummary`)

`retention` = réussites (`rating ≥ 3`) / notes **uniquement en état `review`**
(null sans échantillon) : une note sur une carte neuve n'est pas un succès de
mémoire. Aussi : `byRating`, `byState`, `lapses`, `avgIntervalDays`,
`mature` (intervalles ≥ 21 j), `distinctDays`, `streakDays` (une session
d'hier compte tant que rien n'est fait aujourd'hui), `firstAt`/`lastAt`.

### Difficultés (`difficultyReport`)

- **Leech** : `lapses ≥ 3` (seuil `lapseThreshold`) → « à reformuler ou suspendre » ;
- **Fragile** : `stability < 2 j` alors que `difficulty ≥ 7` → « révisions rapprochées » ;
- **Mûre** : `scheduledDays ≥ 21` (contre-exemple sain) ;
- moyennes `avgDifficulty` (1–10) et `avgStabilityDays` sur cartes vues.

## Persistance et flux

```
note (1–4)
  → srsService.reviewCardFsrs(cardId, grade, { source, latencyMs })
      1. validation de la note (RangeError sinon)
      2. applyReview → flashcards.put (carte mise à jour)
      3. cardReviews.put (journal append-only, une ligne par note)
      4. emit('flashcard:reviewed', { cardId, grade, deckId, intervalDays, state })
      5. ponts Mastery (si card.conceptId) et Mistakes (si card.mistakeId)
  → flashcardService.reviewCard (ancienne signature conservée, délègue au moteur)
```

Table `cardReviews` (voir `database/db.ts`) : `id, cardId, deckId, at, rating,
state, elapsedDays, scheduledDays, stability, difficulty, retrievability,
intervalDays, dueAfter, source`.

Mémoire sérialisée sur la carte (`Flashcard.srs`, `SrsMemoryRecord`) :
`state, stability, difficulty, elapsedDays, scheduledDays, learningStep, reps,
lapses, lastReview`.

## Tests

```sh
npm test   # toute la suite (voir aussi tests/flashcards-content.test.mjs et
           # tests/srs-service.test.mjs — intégration avec le vrai stockage)
```

Couverture :

1. 20 vecteurs de référence ts-fsrs (FSRS-6.0) — mémoire et logs ;
2. aperçu des 4 notes identique à la référence (neuve et en révision) ;
3. propriétés mathématiques (ractivité décroissante, intervalles croissants
   avec la stabilité, bornes) ;
4. initialisation `S₀`/`D₀` documentée ;
5. déterminisme et indépendance des paramètres par défaut ;
6. cas limites (notes/états invalides) ;
7. un oubli réduit la stabilité et incrémente `lapses` ;
8. planificateur : première note → échéance 10 min, journal complet ;
9. revue → intervalle en jours, oubli → réapprentissage ;
10. file du jour : ordre, quotas, suspensions ;
11. compteurs d'échéances cohérents avec la file ;
12. historique : rétention sur cartes apprises, lapses, série de jours ;
13. prévision par jour local, aujourd'hui inclus ;
14. difficultés : leechs, fragiles, mûres ;
15. affichage français des délais ;
16. migration SM-2 (intervalle → stabilité) ;
17. aperçu : délais croissants pour 1 → 4.

`tests/srs-service.test.mjs` (8 tests) exerce ensuite la couche complète en
Node avec IndexedDB simulé : import idempotent des 100 cartes, quota de
nouvelles cartes, revue → carte + journal `cardReviews` + événement
`flashcard:reviewed`, notes invalides refusées, historique/prévision/
difficultés, aperçu croissant, ponts Brain + Mastery (tentative `fc:<id>`,
recalcul du score), carte créée depuis une erreur → `Mistakes` mis à jour,
suspension et remise à zéro.

## Modifier le moteur

- **Rétention / intervalles** : `DEFAULT_PARAMS` (`requestRetention`,
  `maxInterval`) — revoir les tests de vecteurs si les poids changent.
- **Étapes d'apprentissage** : `learningSteps` / `relearningSteps` (minutes).
- **Nouvelle note ou état** : toucher à `fsrs.mjs` exige de re-générer les
  vecteurs de référence avec `/tmp` équivalent : installer `ts-fsrs@5.4.2`,
  générer des séquences `delta_t` croissants, et comparer ; ne jamais modifier
  le fixture à la main pour « faire passer » un test.
- **Quotas** : `newPerDay` / `maxReviews` dans `srsService.getReviewQueue`.

## Limites connues

- Pas de fuzz (intervalles stables, un peu plus réguliers qu'Anki) ;
- pas d'optimisation des poids sur les données de l'élève (poids standards) ;
- la rétention affichée est une estimation issue des notes, pas une mesure
  cognitive ;
- l'ancien planificateur SM-2 de `src/legacy/core/srs.js` (cartes de notes,
  PWA de révision) reste intact et non migré : il s'agit d'un autre produit.
