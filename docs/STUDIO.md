# STUDYX Studio

Éditeur visuel de contenus pédagogiques : huit types de documents, canvas d’édition
avec calques, aimantation, formes, images, formules KaTeX, glisser-déposer,
annuler/rétablir, sauvegarde locale et exports PNG, SVG et PDF. Le module est
autonome (aucune API payante, aucun compte) et s’intègre au shell existant sans
toucher aux données des autres modules.

- Route : `/studio-visuel` (galerie) et `/studio-visuel/<id>` (éditeur)
- Ancien éditeur texte : `/studio-texte` (le « Studio » historique, sections et Markdown)
- Code du module : [`src/studio/`](../src/studio/) — API publique : [`src/studio/index.ts`](../src/studio/index.ts)
- Tests : [`tests/studio.test.mjs`](../tests/studio.test.mjs) (22 tests)

## Entrées dans l’application

| Endroit | Comportement |
| --- | --- |
| Palette de commandes (`⌘K`) | « Studio visuel » → `/studio-visuel`, « Documents texte & code » → `/studio-texte` |
| Hub des outils | Carte « Studio visuel » et carte « Documents texte & code » |
| Catalogue des modules | « StudyX Studio » (visuel) et « StudyX Studio texte » |
| Scanner | « Ouvrir dans Studio » → ancien Studio (`/studio-texte`), données conservées |
| Bibliothèque (assistant) | « Ouvrir dans Studio » → ancien Studio |

Le nouveau Studio et l’ancien sont deux modules distincts : les documents par
sections existants ne sont pas convertis.

## Les neuf types de documents

| Type | Page | Format | Contenu des modèles |
| --- | --- | --- | --- |
| Fiche de révision | 1 | 794×1123 px (A4 à 96 dpi) | Bandeau violet, titre, questions/réponses en colonnes, pied |
| Infographie | 1 | 900×1200 px | Titre, texte d’amorce, trois cartes numérotées, quatre barres étiquetées, légende |
| Schéma scientifique | 1 | 1000×700 px | Titre, blocs reliés (rectangle, ellipse, hexagone), formule centrale, légende |
| Carte mentale | 1 | 1100×750 px | Thème central, quatre branches étiquetées reliées par des liens courbes, indices |
| Présentation | 3 | 1280×720 px | Trois diapositives : titre, contenu en deux colonnes, conclusion |
| Frise chronologique | 1 | 1400×700 px | Titre, axe fléché, six jalons datés alternés |
| Support d’exposé | 1 | 1100×750 px | Plan numéroté, encadrés Introduction/Conclusion, remarque |
| Quiz interactif | 1 | 900×1050 px | Question, trois réponses cliquables (éditées dans les propriétés) |
| Document vierge | 1 | 1000×750 px | Page vide, fond `#EDF3EB` |

Chaque document est créé avec un nom horodaté, un fond, un accent et des
éléments dans les bornes de la page (vérifié par les tests).

## Interface

### Galerie (`/studio-visuel`)

Grille de cartes générées depuis IndexedDB : miniature SVG de la première page,
nom, nombre de pages, format et date. Actions par carte : ouvrir, renommer
(clic sur le crayon), dupliquer, exporter PNG, supprimer (confirmation dans la
barre du bas). Nouveau document : bouton « + Nouveau » et sélecteur de type.
Modèles personnalisés : enregistrement depuis l’éditeur (icône disque du panneau
Modèles) et insertion depuis la galerie.

### Éditeur (`/studio-visuel/<id>`)

Plein écran (portal sur `document.body` pour échapper aux transformations
d’animation du shell).

- **Barre supérieure** : retour à la galerie, nom éditable, bouton sauvegarde
  (état : sauvegardé / sauvegarde… / erreur), annuler/rétablir, grille,
  aimantation, zoom (− / valeur / + / Ajuster), boutons SVG, PNG, PDF, JSON,
  menu « Aperçu », bouton « Plus » (ajouter une page, renommer, dupliquer,
  exporter le JSON) et fermeture.
- **Panneau gauche** : onglets Éléments (huit outils + glisser vers le canvas),
  Modèles (neuf modèles + compositions + sauvegarde du modèle courant).
- **Panneau droit** : onglets Propriétés (selon l’élément sélectionné),
  Calques (ordre, visibilité, verrou, renommage, sélection), Pages.
- **Barre inférieure** : pastilles de pages (ajout, renommage, duplication,
  suppression), curseur d’épaisseur du stylet, compteur d’éléments, zone
  d’aide contextuelle.

### Aperçu

Masque toute la chrome d’édition : les textes se sélectionnent et les quiz se
répondent au clic (✓ vert, ✕ rouge, retombées). `Échap` quitte l’aperçu.

## Outils et interactions

| Geste | Action |
| --- | --- |
| Clic | Sélection (Maj/Ctrl/⌘ pour cumuler) |
| Glisser | Déplacement avec aimantation (bords, centres, marge 6 px) et guides |
| Double-clic | Éditer le texte d’un bloc ou d’une forme |
| Glisser une poignée | Redimensionnement (Maj = proportions) |
| Glisser le cercle au-dessus | Rotation (Maj = pas de 15°) |
| Clic glissé dans le vide | Sélection rectangulaire (Maj = ajouter) |
| Molette | Défilement ; `Ctrl`/`⌘` + molette ou pincement : zoom (8 % – 400 %) |
| Espace + glisser, molette, main | Déplacer la vue |
| Glisser un fichier image sur le canvas | Import (≤ 4 Mo, PNG/JPEG/WebP) ; collage `⌘V` également |
| Outil texte + clic | Créer un paragraphe puis écrire directement |
| Outil pinceau | Tracé libre au doigt/stylus, épaisseur selon la pression |
| Outil gomme | Clic sur un élément pour l’effacer |
| Outil lien | Deux clics sur deux éléments : connecteur courbe ou droit avec flèche |
| Outil lien sur un connecteur | Sélection pour changer son type et sa flèche dans Propriétés |

### Raccourcis clavier

`V` sélection · `P` pinceau · `E` gomme · `T` texte · `C` lien · `H` main ·
`⌘/Ctrl+Z` annuler · `⇧⌘/Ctrl+Z` ou `⌘/Ctrl+Y` rétablir · `⌘/Ctrl+D` dupliquer ·
`⌘/Ctrl+A` tout sélectionner · `⌘/Ctrl +/−/0` zoom · flèches déplacer
(Maj = 10 px) · `Suppr` effacer · `Échap` quitter édition/aperçu/sélection.

## Éléments

| Type | Propriétés éditables |
| --- | --- |
| Texte | Contenu, police, taille, graisse, italique, alignement, interligne, couleur, largeur/hauteur, rotation, opacité, verrouillage |
| Forme | Rectangle, ellipse, hexagone, triangle, étoile, nuage, étoile sciée ; remplissage, contour, épaisseur, rayon, étiquette (taille/graisse/couleur) |
| Image | Fichier ou collage ; largeur, hauteur, rotation, opacité, verrouillage |
| Lien | Deux éléments, tracé droit ou courbe, épaisseur, couleur, flèches aux deux bouts |
| Formule | Source KaTeX (aperçu temps réel), taille, couleur ; rendu partagé à l’écran et à l’export |
| Tracé | Généré au pinceau (points, pression), couleur et épaisseur |
| Quiz | Question, réponses, couleur du fond et du texte, bordure, taille de police, réponse correcte ou « sans clé » |

## Pages, calques, modèles

- **Pages** : plusieurs pages par document, ajout/duplication/suppression,
  renommage, miniature. La suppression reste possible sur la dernière page.
- **Calques** : liste du haut vers le bas avec visibilité, verrouillage et
  renommage ; le tri se fait par le panneau (ordre de la liste = ordre de
  dessin inversé dans le SVG d’export).
- **Modèles** : les neuf types servent de base ; « Enregistrer comme modèle »
  copie le document courant dans les modèles locaux (insertion à la position
  centrale du canvas).
- **Compositions** : éléments prêts à glisser (blocs de texte, formes, carte,
  schéma, chronologie, quiz) — glisser depuis le panneau ou cliquer pour insérer
  au centre.

## Historique

Pile d’annulation de 60 entrées par document. Chaque mutation typée pousse une
copie ; les actions en cours de geste (déplacement, redimensionnement,
rotation, tracé) ne valident qu’à la fin du geste. Frappe au clavier fusionnée
dans une même entrée pendant 1,2 s. L’historique vit en mémoire : il n’est pas
persisté entre deux ouvertures.

## Sauvegarde

- Base `studyx-studio` (IndexedDB) : magasin `documents`, `metas`, `templates`.
- Autosauvegarde 900 ms après la dernière modification, plus au changement de
  document et à la fermeture de l’onglet (avantunload).
- Dégradation automatique : IndexedDB → `localStorage` (3 Mo) → mémoire
  (non persisté, le badge indique l’état).
- Les documents du Studio texte (ancien module) restent dans leur base
  existante : aucune migration.

## Exports

| Format | Détail |
| --- | --- |
| PNG | Premier plan : SVG construit → image → toile (scale max 4) ; multi-pages assemblées en PDF |
| SVG | `buildPageSvg` : fond, éléments en z-order, texte/quiz/formules en `foreignObject`, styles KaTeX inlinés, `viewBox` au format page |
| PDF | pdf-lib : une page A4 par feuille, 1 px = 0,75 pt, téléchargement `<nom>-pages.pdf` |
| JSON | Document complet (sauvegarde/échange) |

Les polices KaTeX (woff2/woff/ttf) sont converties en data-URI au moment de
l’export : les SVG et PDF sont autonomes, et les formules s’impriment hors
ligne. En mode aperçu dans l’éditeur, la feuille KaTeX de l’application sert de
source (prerender avant capture).

## Identité 01B

| Rôle | Couleur |
| --- | --- |
| Violet profond | `#43129A` |
| Violet clair | `#792EF0` |
| Cyan profond | `#08B0D1` |
| Cyan clair | `#32C4E0` |
| Fond clair (page par défaut) | `#EDF3EB` |
| Fond sombre (chrome de l’éditeur) | `#15121D` |

Thème clair : clic sur le titre du bandeau (fond `#EDF3EB`, texte `#15121D`).
Les couleurs 01B ne sont utilisées que par `src/studio/studio.css` et les
valeurs par défaut des éléments — le reste de l’application garde ses tokens.

## iPad et Apple Pencil

- Pointer events uniques (souris, doigt, stylet) avec `setPointerCapture`,
  `touch-action: none` sur le canevas : aucun zoom parasite de Safari.
- Pression du stylet : variation de l’épaisseur du tracé (le clic reste à 0,5).
- Pincement à deux doigts pour zoomer, déplacement d’une doigt en aperçu.
- Cibles tactiles ≥ 44 px en `pointer: coarse`, texte à 15 px minimum
  (anti-zoom iOS), zones de sécurité `env(safe-area-inset-*)`.
- Double-tap sur un texte ou une forme pour éditer ; le texte sélectionné se
  remplace à la frappe.

## API du module

```ts
import {
  StudioApp,            // <StudioApp docId={id | null} />
  useStudio,            // store zustand (état + actions)
  createDocument, DOC_TYPES, SNIPPETS, PAGE_SIZE,
  makeElement, boundsOf, alignOffsets, snapMove, resizeBox,
  buildPageSvg, svgDataUrl, sanitizeDoc,
  createStudioStorage,  // persistance dégradable
  buildPdf,             // assemblage PDF (pdf-lib)
  renderLatex,          // KaTeX
} from './studio';
```

Le cœur (`model.ts`, `exportSvg.ts`, `latex.ts`, `history.ts`, `db.ts`,
`templates.ts`) est en TypeScript pur, sans React ni DOM : testable sous Node.

## Fichiers

| Fichier | Rôle |
| --- | --- |
| `types.ts` | Modèle de données (9 types d’éléments, document, pages, modèles) |
| `model.ts` | Fabrique d’éléments, géométrie, alignements, aimantation, quiz, styles partagés |
| `templates.ts` | Neuf modèles, compositions, libellés |
| `history.ts` | Pile annuler/rétablir avec fusion |
| `latex.ts` | KaTeX → HTML autonome (`renderLatex`) |
| `renderHtml.ts` | Fragments HTML partagés écran/export (texte, étiquette, formule, quiz) |
| `exportSvg.ts` | Construction SVG, data-URL, assainissement des liens |
| `exportImage.ts` | Rasterisation PNG, enregistrement fichier, assemblage PDF |
| `katexCss.ts` | Conversion des polices KaTeX en data-URI pour l’export |
| `db.ts` | IndexedDB `studyx-studio` avec replis localStorage/mémoire |
| `store.ts` | État global (zustand), mutations typées, autosauvegarde |
| `Canvas.tsx` | Gestes pointer, aimantation, pincement, tracés, quiz en aperçu |
| `ElementView.tsx` | Rendu des neuf types (DOM ou SVG) |
| `Editor.tsx` | Coquille de l’éditeur (barres, panneaux, raccourcis de chrome) |
| `LeftPanel.tsx` / `PropertiesPanel.tsx` / `LayersPanel.tsx` / `PagePanel.tsx` | Panneaux |
| `Gallery.tsx` | Galerie des documents |
| `StudioApp.tsx` | Bascule galerie/éditeur |
| `dnd.ts` | Glisser-déposer depuis les panneaux et les fichiers |
| `index.ts` | API publique |
| `studio.css` | Styles (identité 01B, composants, responsive) |

## Tests

`npm test` exécute `tests/studio.test.mjs` avec le test runner natif de Node
(les sources `.ts` sont importées avec Node 22 « type stripping ») :

- création des neuf documents, bornes des pages, liens valides, unicités ;
- compositions (snippets) et liens internes ;
- géométrie (boîtes englobantes, rotation, intersections, arêtes) ;
- alignements, répartition, aimantation, redimensionnement ;
- connexions (points, courbe, boîte, flèches) ;
- quiz : corrections et fragments HTML ;
- export SVG : structure, échappements, invisibilité, assainissement ;
- fragments partagés et échappement XML ;
- KaTeX : formule valide et erreur sans exception ;
- historique : bornage, rétablissement, fusion ;
- persistance mémoire : documents, métadonnées, modèles, clones isolés ;
- PDF : `%PDF`, `%%EOF`, deux pages, rejet d’une liste vide.

Aucune API réseau n’est appelée ; les tests tournent hors navigateur.

## Limites connues

- L’historique n’est pas persisté (rechargement = pile vide).
- Les documents Studio et Studio texte ne sont pas interconvertis.
- L’aperçu quiz est en mémoire (les réponses ne sont pas enregistrées).
- La rasterisation PNG s’appuie sur le navigateur (hors navigateur, seul le
  SVG direct est disponible).
- Safari rend parfois les miniatures `foreignObject` plus lentement : la
  galerie affiche alors le nom en attendant.
