# Avancement Nexus

Audit initial sur la base de la branche Infinity. REACT, routes de l’application, fournisseurs PRONOTE, composants de recherche et données scolaires ont été réutilisés. Aucun package supplémentaire.

Fichiers créés dans `src/nexus/` pour le Shell, les pages, les préférences, le modèle, le registre et les styles. `src/app/main.tsx` branche le Shell sur le routeur existant. `tests/nexus.test.mjs` et `tests/nexus-browser.mjs` vérifient les principaux parcours.

## Vérifications

Le build de production et 232 tests unitaires ont réussi. Le scénario Chromium a vérifié la création et la restauration des espaces, les onglets, la recherche, les apparences, le Dock et l’ouverture de modules hors connexion. Le scénario Atlas et Space a également réussi. La vérification globale de livraison a rencontré le chemin Chromium macOS codé en dur dans le test PWA sur l’environnement Linux. Les tests navigateur sont exécutés séparément avec Chromium Linux.

## Suite

Étendre les contrats d’état aux éditeurs, ajouter l’organisation avancée des espaces et comparer la mise en page à la maquette quand elle est disponible. Les fonctions restantes figurent dans `NEXUS_KNOWN_LIMITATIONS.md`.
