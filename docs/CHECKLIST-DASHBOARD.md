# Tableau de bord — checklist avant travaux

- [x] Examiner l’accueil sur ordinateur et mobile.
- [x] Mettre la reprise de cours et les échéances en premier.
- [x] Donner des accès directs aux cours, à la bibliothèque et à l’emploi du temps.
- [x] Améliorer cartes, titres, espacements et états de focus.
- [x] Permettre le déplacement et la largeur des widgets au clavier et au tactile.
- [x] Vérifier sauvegarde des choix et réinitialisation de la disposition.
- [x] Tester, compiler, préparer l’archive et consigner les limites.

## Résultats

- Compilation TypeScript/Vite et génération du service worker réussies.
- 34/34 tests unitaires réussis.
- 8/8 contrôles du tableau de bord sur la compilation de production : raccourcis, clavier, réorganisation, largeur/visibilité conservées, réinitialisation, restauration des sections masquées, tailles 390/820/1440, thème clair et zoom CSS à 200 %, données d’essai isolées.
- 8/8 contrôles de régression de l’interface bibliothèque réussis.
- 6/6 contrôles PWA et hors connexion réussis.
- Aucune erreur JavaScript relevée dans ces trois parcours.

## Limites

Ces tailles d’écran sont simulées sur Chrome ordinateur. Aucun appareil physique ni installation système réelle n’a été testé. Le zoom est un test CSS à 200 %, pas une vérification exhaustive des outils de grossissement. L’audit de toutes les anciennes pages reste distinct.
