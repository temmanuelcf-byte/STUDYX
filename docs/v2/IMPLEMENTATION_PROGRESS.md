# Suivi d’implémentation

## Phase 0 — Audit initial livré

Inventaire des sources, dépendances, routes, stockage, tests et contenus. Point de départ établi sur le commit 01B qui alimente Sites. Le rapport recense 256 cartes, leurs liens à des cours et les doublons structurels. La validation pédagogique s’effectue par lot avant l’ajout de nouvelles cartes.

## Phase 1 — Premier lot livré en local

- Identité 01B complétée avec Inter local, logo monochrome et slogan. Contraste de la date sélectionnée et libellé accessible du logo corrigés.
- Galerie interactive dans les paramètres et la recherche. Primitives communes de formulaire, action et retour d’état. La coque les utilise pour le chargement et l’erreur.
- Catalogue typé pour la barre latérale et les résultats de navigation de la recherche. Les chemins et groupes visibles conservent leurs identifiants.
- Créés : `docs/v2`, `src/design`, `src/app/navigation.ts`, les fichiers Inter/OFL, le logo monochrome et le scénario navigateur de la galerie.
- Modifiés : documentation d’entrée, titre HTML, coque React, barre de recherche, paramètres et styles 01B.
- Les sept documents sont liés depuis le plan et le README. Les vérifications, écarts et mesures sont dans [TEST_REPORT.md](TEST_REPORT.md).
- Le premier passage d’axe a détecté deux défauts dans la coque 01B. Le second passage les confirme corrigés. Les gros fichiers WebLLM restent à optimiser.

## Suite

Achever les fondations en convergeant avec les primitives Arena et en documentant les couches CSS restantes. Puis appliquer les cinq catégories de navigation et leurs vues adaptées à chaque écran, avec un test de migration des préférences. La séance Vecteurs démarre en phase 4 en réutilisant KaTeX, le panneau Vecteurs et le service de tentatives. Préparation écrite de l’oral possible sur les modules existants. Le retour des fonctions vocales retirées précédemment reste à clarifier avant activation.

## Lot parallèle — Contrats Arena et navigation Workspace

- Six formats de livraison versionnés, espace de réception hors build et contrôle statique sans import de code tiers. Voir [ARENA_AGENTS.md](../ARENA_AGENTS.md).
- Cinq catégories à identifiants stables, raccourcis mobiles Accueil, Planning, Devoirs et Réviser. Les états de repli V2 initialisent leur lecture depuis les anciennes préférences et s’enregistrent séparément lors d’un changement. Les favoris et chemins historiques sont préservés.
- Les composants et contenus reçus seront adaptés aux services existants. Aucun lot Arena n’est intégré à ce stade.

## Intégration des trois branches GitHub

- Sessions est accessible dans Apprentissage. Les 100 séances s’appuient sur les services de tentatives de STUDYX. La reprise d’une séance en cours après fermeture reste à implémenter.
- Mémoire ajoute FSRS et 100 flashcards. Les anciens paquets restent accessibles. La table d’historique est créée dans les espaces existants lors de l’initialisation.
- Studio visuel est accessible dans Outils. La route /studio reste celle du studio texte. Les documents visuels sont conservés dans le même espace et la même sauvegarde que les autres données STUDYX. Les images JSON importées sont limitées aux formats raster intégrés et les SVG des flashcards sont affichés comme images.
- Compilation et essai de navigation/rechargement en Chromium exécutés. Aucune mise en production ni mise à jour de la branche GitHub main.
