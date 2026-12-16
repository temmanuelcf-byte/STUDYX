# STUDYX Sessions — seconde générale

## 1. Ce que livre le module

STUDYX Sessions ajoute une bibliothèque de **100 séances déclaratives originales** pour la seconde générale : **10 matières × 10 séances**. Chaque séance est un fichier JSON autonome, lisible sans réseau, qui contient :

- objectifs, prérequis et compétences ;
- blocs de cours, définitions, formules et exemples corrigés ;
- schémas (cartes de notions, frises, cycles, couches, tableaux, repères gradués, plans vectoriels) ;
- laboratoire interactif : atelier vectoriel ou reconstitution de méthode ;
- exercices progressifs avec indices et correction détaillée ;
- quiz à choix unique ;
- flashcards ;
- barème, bandes de score, recommandations et séances suivantes ;
- intégrations Brain / Mastery / Mistakes / Flashcards / Timeline.

La séance 01 de chaque matière est marquée `validee` : elle a été relue manuellement. Les 90 autres sont `complete` et validées automatiquement par le contrat de données.

| Matière | Identifiant | Séances |
| --- | --- | --- |
| Mathématiques | `math` | `SX2-MATH-01` … `-10` |
| Français | `fr` | `SX2-FR-01` … `-10` |
| Physique-chimie | `pc` | `SX2-PC-01` … `-10` |
| SVT | `svt` | `SX2-SVT-01` … `-10` |
| Histoire-géographie | `hg` | `SX2-HG-01` … `-10` |
| EMC | `emc` | `SX2-EMC-01` … `-10` |
| Anglais | `en` | `SX2-EN-01` … `-10` |
| Chinois | `zh` | `SX2-ZH-01` … `-10` |
| SNT | `snt` | `SX2-SNT-01` … `-10` |
| SES | `ses` | `SX2-SES-01` … `-10` |

Volume actuel : **409 exercices**, **404 questions de quiz**, **390 flashcards**, **100 laboratoires interactifs** (1 vectoriel + 99 de méthode). Aucune source externe n’est citée : les contenus sont rédigés pour le module. Les seules URL présentes sont des exemples réservés (`example.org`) utilisés en SNT pour expliquer l’anatomie d’une adresse.

## 2. Arborescence

```text
content/sessions/sources/<matière>.mjs     seeds éditoriaux (10 par matière)
scripts/build-sessions.mjs                 génère les JSON + l’index
src/sessions/types.ts                      contrat TypeScript
src/sessions/session.schema.json           schéma JSON
src/sessions/validate.mjs                  validateur partagé build / tests
src/sessions/engine.mjs                    moteur pur : modes, score, bilan, labo
src/sessions/connector.ts                  pont vers le noyau Arena
src/sessions/data/SX2-*.json               100 séances générées
src/sessions/data/index.json               index de la bibliothèque
src/arena/modules/sessions/
  SessionsPage.tsx                         bibliothèque + détail
  SessionRunner.tsx                        moteur de séance et bilan
  SessionContent.tsx                       fiche de cours
  SessionDiagrams.tsx                      rendu des 7 schémas
  VectorLab.tsx                            laboratoire vectoriel interactif
  MethodLab.tsx                            laboratoire « remettre la méthode dans l’ordre »
  sessions.css                             styles scopés `.sx-scope`
tests/sessions.test.mjs                    contrat, moteur, laboratoire, bilan
```

Les fichiers de `src/sessions/data/` sont **générés**. Toute correction éditoriale se fait dans `content/sessions/sources/`, puis :

```bash
node scripts/build-sessions.mjs          # régénère JSON + index
node scripts/build-sessions.mjs --check  # vérifie sans écrire
```

## 3. Contrat d’une séance

Une séance respecte `SESSION_SCHEMA_VERSION = '1.0.0'` et le niveau `seconde-generale`. Les identifiants suivent `^SX2-[A-Z]{2,4}-[0-9]{2}$`.

### Champs principaux

| Champ | Contenu |
| --- | --- |
| `id`, `slug`, `title`, `status` | identité et état éditorial (`validee` / `complete`) |
| `subject`, `chapter`, `order`, `durationLabel` | rattachement et place dans la progression |
| `objectives` | ≥ 3 objectifs, chacun avec un niveau taxonomique |
| `prerequisites` | ≥ 2 prérequis avec notion Brain et rappel |
| `competencies` | ≥ 2 compétences `C1…C5` |
| `course` | ≥ 2 blocs `paragraph`, `bullets`, `steps` ou `callout` |
| `definitions` | ≥ 3 définitions |
| `formulas` | ≥ 2 formules avec expression lisible et LaTeX |
| `examples` | ≥ 2 exemples corrigés, ≥ 2 étapes |
| `diagrams` | ≥ 1 schéma avec texte alternatif |
| `labs` | 1 à 2 laboratoires interactifs |
| `exercises` | ≥ 4 exercices, indices, correction, difficulté 1–5 |
| `quiz` | ≥ 4 questions, 2 à 5 choix |
| `flashcards` | cartes ajoutées au deck de la matière |
| `assessment` | barème 0–100 contigu et 3 bandes de score |
| `revision` | recommandations et `nextSessionIds` |

### Schémas disponibles

`concept-map`, `timeline`, `cycle`, `layers`, `axes`, `vector-plane`, `table`.
Chaque schéma possède `title`, `caption` et `alt` ; le rendu SVG utilise systématiquement cet `alt`.

### Laboratoires interactifs

Chaque séance possède au moins un laboratoire. Deux mécaniques sont livrées.

**`vectors-two-points`** (séance `SX2-MATH-01`) : l’élève déplace A et B dans un repère orthonormé, au pointeur ou au clavier. Le laboratoire évalue cinq contrôles réels :

- `ab-equals` : coordonnées du vecteur AB ;
- `norm-equals` : longueur AB ;
- `collinear` : A, O et B alignés ;
- `perpendicular` : OA et OB orthogonaux ;
- `area-equals` : aire du parallélogramme O-A-(A+B)-B.

**`method-order`** (les 99 autres séances) : l’élève reconstitue l’ordre de l’énoncé, des étapes et de la conclusion du premier exemple corrigé. Les boutons Monter / Descendre sont utilisables au clavier, la vérification indique le nombre d’étapes déjà bien placées et la progression est remontée au bilan (`Labo n/N`).

Si le seed laisse `labs: []`, `scripts/build-sessions.mjs` ajoute automatiquement ce laboratoire de méthode à partir du premier exemple. Un seed peut fournir son propre laboratoire `vectors-two-points` ou `method-order` ; le validateur exige au moins un laboratoire par séance.

## 4. Les quatre formats

| Mode | Durée | Exercices | Quiz | Particularité |
| --- | --- | --- | --- | --- |
| Express | 8 min | 2 | 3 | l’essentiel |
| Standard | 28 min | 4 | 4 | parcours par défaut |
| Approfondi | 52 min | tous | tous | laboratoire(x) et révisions |
| Adaptatif | 10–55 min | ajusté | ajusté | sélection par difficulté |

Les quantités proviennent du document de séance (`modes.<mode>`) et sont appliquées par `plannedExercises` / `plannedQuiz`.

En mode adaptatif, `nextAdaptiveItem` choisit l’item restant le plus proche d’une difficulté cible : la cible monte après une réussite et redescend après une erreur. `adaptiveShouldStop` arrête le parcours après 8 items, 4 erreurs ou 55 minutes.

## 5. Score et bilan

Chaque réponse produit un `SessionAttemptResult` :

```ts
{
  itemId, itemKind, competencyId, conceptId,
  correct, given, hintsUsed, durationMs, difficulty
}
```

`buildReport` calcule :

- le score global (pourcentage d’items réussis) ;
- la bande de score et son conseil ;
- le bilan par compétence, avec les compétences non évaluées explicitement distinguées ;
- les recommandations correspondant à la bande ;
- les prochaines séances ;
- la durée et le nombre d’indices.

Le score est immédiat et ne dépend pas du réseau. Le bilan reste consultable après la séance ; « Recommencer » remet la séance à zéro sans effacer les preuves déjà enregistrées dans le noyau.

## 6. Intégration au noyau STUDYX

`src/sessions/connector.ts` assure le pont, sans dupliquer la logique de Mastery ou de Mistakes.

### Brain

`ensureSessionGraph(session)` crée de façon idempotente :

- la matière si elle manque (PC, SVT, EMC et SES ne sont pas dans le catalogue Arena initial) ;
- le chapitre ;
- les notions `c_*` manquantes, avec leurs prérequis et un lien vers la séance.

Les notions existantes ne sont jamais écrasées.

### Flashcards

`ensureSessionFlashcards(session)` ajoute les cartes au deck de la matière, avec déduplication sur `front::back`. Les cartes portent les tags `sessions` et l’identifiant de séance.

### Mastery et Mistakes

Chaque validation appelle `recordAttempt` avec `source: 'sessions'` et `sessionId`. Mastery et Mistakes restent les seuls responsables de leurs écritures. Les indices sont transmis (`hintsUsed`) et la difficulté de l’item est conservée.

### Timeline

`logSessionFinished` ajoute une entrée unique :

```text
module: sessions
kind:   seance
titre:  Séance terminée — <titre>
détail: <score> % · <correct>/<total> · mode <mode>
```

Le module apparaît aussi dans la navigation, la command palette et les libellés de Timeline.

## 7. Interface

Routes :

- `#/sessions` : bibliothèque, hero, filtres par matière, recherche, badges « validée » ;
- `#/sessions/:sessionId` : fiche de cours, choix du format, séance, bilan.

Points d’attention :

- styles scopés sous `.sx-scope`, compatibles clair/sombre ;
- préférence `prefers-reduced-motion` respectée ;
- repère vectoriel utilisable au clavier (flèches) et au pointeur ;
- textes alternatifs sur tous les schémas ;
- aucune requête réseau pour lire une séance : les JSON sont chargés à la demande par `import.meta.glob`.

## 8. Vérifications

```bash
node scripts/build-sessions.mjs --check   # 100 séances conformes
npm test                                  # contrat + moteur + reste de STUDYX
npm run build                             # tsc --noEmit + vite build + service worker
```

État mesuré :

- build des 100 séances : OK ;
- `--check` : OK (100 séances, 10 validées) ;
- `npm test` : **151/151** ;
- `npm run build` : OK ;
- rendu serveur des 100 fiches complet (2 060 SVG, 0 avertissement KaTeX), bibliothèque (100 cartes), parcours interactif React + jsdom : démarrage Standard, réponse correcte, correction, bilan à 100 %, recommencer, laboratoire de méthode ;
- `npm run test:release` : les contrôles navigateur nécessitent Google Chrome (chemin macOS ou `CHROME_PATH`). Ils ne peuvent pas s’exécuter dans un conteneur Linux sans navigateur ; les tests Node, le build et le rendu jsdom restent verts.

### Couverture de `tests/sessions.test.mjs`

- index : 100 séances, 10 matières, 10 prioritaires ;
- validation intégrale de chaque fichier ;
- unicité des identifiants, slugs et enchaînements dans la même matière ;
- exigences renforcées de la séance 1 (vecteurs, laboratoire, 6 exercices) ;
- normalisation et égalité des réponses ;
- modes, durées et barème ;
- bilan par compétence et recommandations ;
- les cinq contrôles du laboratoire vectoriel, y compris leurs cas faux ;
- l’évaluation du laboratoire de méthode, cas correct, inversé et vide ;
- choix adaptatif ;
- tri de la bibliothèque.

## 9. Limites assumées

- Les 90 séances non prioritaires sont validées par le contrat, pas par une relecture humaine séance par séance.
- Le laboratoire vectoriel n’existe que dans `SX2-MATH-01` ; les 99 autres séances utilisent le laboratoire de méthode, volontairement générique et dérivé de leur exemple corrigé.
- Le module ne cite aucune source externe : il n’y a donc ni bibliographie ni vérification de tierces parties.
- Les contrôles navigateur de livraison ne sont pas exécutables sans Chrome installé.

## 10. Ajouter une séance

1. Ajouter le seed dans `content/sessions/sources/<matière>.mjs`.
2. Respecter les minimums du validateur et les identifiants `SX2-<MAT>-NN`.
3. Vérifier les URLs : aucune source non vérifiée, aucun lien mort.
4. Lancer `node scripts/build-sessions.mjs`.
5. Lancer `node scripts/build-sessions.mjs --check` et `npm test`.
6. Passer la séance en `status: 'validee'` après relecture humaine, puis reconstruire.
