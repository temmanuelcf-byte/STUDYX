# Recherche et favoris — checklist avant travaux

- [x] Rechercher cours, notes et titres des documents sans service distant.
- [x] Distinguer les types et ouvrir les ressources correspondantes.
- [x] Regrouper les favoris existants.
- [x] Vérifier clavier, mobile, compilation et données préservées.
- [x] Préparer une archive vérifiée.

## Vérifications

- Compilation TypeScript/Vite et service worker réussis.
- 44/44 tests unitaires réussis.
- 4/4 contrôles de la recherche et des favoris sur la compilation de production réussis.
- 7/7 contrôles de régression du confort de lecture réussis.
- 6/6 contrôles PWA et hors connexion réussis.
- Aucune erreur JavaScript relevée dans ces parcours.

## Périmètre et limites

La recherche utilise le texte des cours, les notes de lecture et les titres des livres et documents présents dans l’espace local. Les contenus des PDF et les dessins des cahiers ne sont pas indexés. Les documents de l’assistant qui n’ont pas de fiche de bibliothèque ouvrent la liste des sources, ce qui est indiqué dans le résultat.

Les favoris regroupent les cours, cartes et livres reconnus. Les anciennes données ne sont pas supprimées. Retirer un favori ne supprime pas la ressource.

Les tests mobiles sont simulés sur Chrome ordinateur. Aucun appareil physique ni clavier virtuel réel testé. Aucun service distant, abonnement ou dépendance supplémentaire nécessaire à ces ajouts.
