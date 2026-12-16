# Flashcards STUDYX — format JSON v1, validation et déduplication

Contrat officiel des paquets de cartes du module **Mémoire** (`/#/memoire`).
Source de vérité du code : `src/arena/core/srs/format.mjs`. Schéma machine :
`docs/schemas/flashcards-v1.schema.json` (synchro avec le validateur, testé par
`tests/flashcards-content.test.mjs`).

## Périmètre

- Livré aujourd'hui : **100 cartes vérifiées** dans 12 paquets
  (`src/arena/content/flashcards/*.json` + `manifest.json`).
- Objectif de production : **2 000 cartes** de seconde générale (France),
  toutes matières, contenu 100 % original STUDYX, par paquets thématiques
  ajoutés progressivement (voir « Étendre vers 2 000 cartes »).

## Structure d'un paquet

```json
{
  "format": "studyx-flashcards",
  "version": 1,
  "pack": "mathematiques",
  "title": "Mathématiques — Seconde",
  "subject": "math",
  "language": "fr",
  "source": "Programme officiel de seconde (travaux STUDYX)",
  "cards": [ /* … */ ]
}
```

| Champ | Règle |
|---|---|
| `format` | `studyx-flashcards` (exact) |
| `version` | `1` (exact) |
| `pack` | kebab-case (`[a-z0-9-]`), unique dans le manifeste |
| `title` | non vide |
| `subject` | matière de `SUBJECTS` (voir ci-dessous) |
| `language` | BCP-47 court (`fr`, `en`, `es`, `zh`) — informatif |
| `source` | provenance pédagogique, obligatoire dans la pratique (testée) |
| `cards` | tableau non vide |

Matières (`SUBJECTS` de `format.mjs`) : `fr`, `math`, `pc`, `svt`, `hg`, `emc`,
`ang`, `esp`, `zh`, `es`, `snt`, `hlp`.

## Structure d'une carte

```json
{
  "id": "math-003-thales",
  "type": "math",
  "subject": "math",
  "difficulty": 3,
  "front": "Triangle ABC, D sur (AB), E sur (AC), avec (DE) // (BC). Que vaut $\\frac{AD}{AB}$ ?",
  "back": "$\\frac{AD}{AB}=\\frac{AE}{AC}$ : deux droites parallèles coupent les trois côtés en segments proportionnels.",
  "latex": "\\frac{AD}{AB}=\\frac{DC}{BC}",
  "tags": ["géométrie", "thalès", "seconde"],
  "extra": "Rappel : le théorème s'écrit uniquement avec des longueurs de segments alignés."
}
```

Champs communs :

| Champ | Règle |
|---|---|
| `id` | kebab-case, ≤ 80 car., **unique à l'échelle de tous les paquets** |
| `type` | `text` \| `cloze` \| `math` \| `visual` \| `vocab` \| `hanzi` |
| `subject` | matière de `SUBJECTS` (avertissement si ≠ celle du paquet) |
| `front` / `back` | non vides ; recto ≤ 2 000 car., verso ≤ 4 000 car. |
| `difficulty` | entier 1–5 (optionnel mais recommandé ; ≥ 4 niveaux distincts exigés sur le corpus) |
| `tags` | ≤ 8 chaînes de ≤ 40 car. ; **au moins 1 tag par carte** (testé) |
| `extra` | note complémentaire ≤ 4 000 car. (optionnelle) |

### Règles par type

| Type | Obligations supplémentaires |
|---|---|
| `text` | aucune (recto/verso suffisent) |
| `cloze` | ≥ 1 trou `[[réponse]]` au recto, aucun trou vide, **aucun `[[` au verso** |
| `math` | formule `$…$` au recto ou au verso, ou champ `latex` (dollars appariés) |
| `visual` | champ `svg` : SVG inline **sûr** — pas de `<script>`, pas d'événement inline `on…=`, pas de `<foreignObject>` |
| `vocab` | verso = traduction non vide (anglais ici) |
| `hanzi` | recto contient des caractères CJK ; champ `pinyin` **obligatoire**, lettres latines + tons uniquement (aucun chiffre, aucun CJK) |

## Validation

```js
import { validateCard, validatePack, validatePacks, packStats } from '…/srs/format.mjs';

validateCard(card);            // → errors: string[]
validatePack(pack);            // → { ok, errors, warnings, stats }
validatePacks([packA, packB]); // contrôle croisé : ids + empreintes uniques partout
```

- `validatePacks` fait foi avant import : `srsService.importBuiltinPacks`
  l'exécute sur **tous** les paquets et refuse l'import en cas d'erreur.
- `tests/flashcards-content.test.mjs` rejoue ces contrôles + les planchers de
  couverture (types, matières, diversité, provenance) + la synchro du schéma.

## Empreinte et déduplication

`fingerprint(card)` normalise puis hache (FNV-1a × 2, 64 bits, hexadécimal) :

```
matter = subject | type | front | back
normalisation : NFKC → espaces réduits → minuscules
```

- Deux cartes au même recto/verso (casse/espaces différents) ont la même
  empreinte → rejetées par `validatePacks` et détectées par `dedupeCards`.
- `dedupeCards(cards)` → `{ unique, duplicates }` conserve la première
  occurrence (outil pour l'import externe / montée en charge).
- L'empreinte est stockée sur la ligne IndexedDB (`Flashcard.fingerprint`)
  pour contrôle ultérieur côté base.

## Manifeste

`src/arena/content/flashcards/manifest.json` :

```json
{
  "format": "studyx-flashcards-manifest",
  "version": 1,
  "identity": "STUDYX 01B",
  "target": "Seconde générale (France) — toutes matières",
  "policy": "… 100 cartes vérifiées livrées, puis extension vers 2 000 …",
  "engine": "FSRS-6 (voir docs/FLASHCARDS-MOTEUR.md)",
  "total": 100,
  "packs": [ { "pack": "francais", "file": "francais.json", "subject": "fr", "cards": 10 }, … ]
}
```

Le test « manifeste cohérent » vérifie que chaque entrée correspond au fichier
réel et que `total` est exact.

## Planchers de couverture (corpus des 100)

Exigés par `tests/flashcards-content.test.mjs` — à conserver lors des
extensions (les planchers portent sur le corpus total) :

- types : `text ≥ 30`, `cloze ≥ 10`, `math ≥ 8`, `visual ≥ 5`, `vocab ≥ 8`,
  `hanzi ≥ 8` ;
- matières : chaque matière ≥ 4 cartes, et ≥ 8 pour les 8 matières principales
  du corpus initial ;
- ≥ 4 niveaux de difficulté distincts, ≥ 1 tag par carte, `source` présent.

## Étendre vers 2 000 cartes

1. Créer un paquet JSON supplémentaire dans `src/arena/content/flashcards/`
   (nom kebab-case cohérent avec le sujet, ex. `math-statistiques.json`).
2. Préfixes d'`id` par pack : `math-…`, `pc-…`, `svt-…`, `hg-…`, `emc-…`,
   `ang-…`, `esp-…`, `zh-…`, `es-…`, `snt-…`, `hlp-…`, `fr-…` — toujours
   uniques globalement (le validateur croisé bloque tout conflit).
3. Enregistrer le paquet dans `manifest.json` (`packs[]`, `total` mis à jour)
   **et** dans `CARD_PACKS` de `content/flashcards/index.ts` (import statique).
4. `npm test` : la validation croisée + les planchers doivent rester verts.
5. Aucune migration nécessaire : `importBuiltinPacks` est idempotent, les
   nouvelles cartes sont importées au prochain appel (les identifiants stables
   évitent tout doublon).

Règles éditoriales (non négociables, imposées par la charte STUDYX 01B) :

- contenu **original** ; pas de citation attribuée invérifiable ;
- programme officiel de seconde uniquement (au-delà = champ `extra` explicite) ;
- pas de droit d'auteur repris ; SVG dessinés à la main ;
- tout texte en français (sauf cartes de langues) ; pinyin sans ton mal appliqué
  = rejeté par le validateur.

## Champs hors format (stockage)

Le format ne contient que le contenu. L'état d'apprentissage vit dans
IndexedDB : `Flashcard.srs` (mémoire FSRS sérialisée), `due`, `intervalDays`,
`reps`, `lapses`, `packId`, `origin`, `cardType`, `fingerprint` — voir
`src/arena/core/types.ts` et `docs/FLASHCARDS-MOTEUR.md`.
