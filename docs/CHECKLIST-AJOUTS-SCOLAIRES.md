# Ajouts scolaires gratuits — checklist avant développement

- [x] Relier les devoirs et contrôles aux chapitres existants.
- [x] Proposer un planning avant un contrôle, avec jours et durées ajustables.
- [x] Conserver les séances existantes lors d’un nouvel ajout.
- [x] Compléter le carnet existant avec les erreurs d’exercices, réflexions et difficultés personnelles.
- [x] Conserver les cours, l’agenda, les résultats et les sauvegardes.
- [x] Vérifier les limites du planning, les parcours navigateur, le mobile et le hors connexion.
- [x] Compiler et préparer une livraison vérifiée sans dépendance ou API payante supplémentaire.

## Résultats vérifiés

- 42/42 tests unitaires réussis, dont les limites de capacité, les dates impossibles, les jours disponibles et la conservation des séances déjà modifiées.
- 9/9 contrôles des nouveaux parcours sur la compilation de production réussis : contrôle relié à un cours, proposition et ajout sans doublon, séances ajustées conservées, erreurs d’exercices et difficultés personnelles, réflexion et état retravaillé, export/restauration, affichage 390/820/1440 et nouveaux modules hors connexion après préparation.
- 9/9 contrôles des exercices existants réussis.
- 6/6 contrôles PWA et hors connexion réussis.
- Aucune erreur JavaScript relevée dans ces parcours.
- Compilation TypeScript/Vite et service worker générés avec succès.
- Aucune dépendance ajoutée ; aucun abonnement ou appel d’API payante nécessaire à ces nouveaux outils.

## Limites

Les propositions répartissent des séances par date, sans heure imposée, jusqu’à la veille du contrôle. Le budget concerne la proposition courante : il ne réserve pas automatiquement des créneaux entre tous les autres événements. Si tout ne tient pas, le nombre de séances non placées est indiqué. Les séances déjà ajoutées ne sont ni déplacées ni effacées lors d’une nouvelle proposition.

Les données restent dans l’espace local du profil et sont incluses dans les sauvegardes exportées. La sauvegarde distante existante reste volontaire. Les offres d’hébergement et de compte en ligne gardent leurs limites habituelles ; aucun forfait payant n’a été activé.

Tests sur Chrome ordinateur, avec tailles mobile/tablette simulées. Aucun appareil physique ni installation système réelle testé dans cette passe.
