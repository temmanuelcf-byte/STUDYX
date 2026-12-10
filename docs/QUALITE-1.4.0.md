# STUDYX 1.4.0 — première passe de la checklist de 100 points

## Changements réellement réalisés

- Comptes : verrou de soumission synchrone, normalisation NFC/trim/minuscules des e-mails, validation du prénom en Unicode, mot de passe conservé tel que saisi, message hors connexion immédiat.
- Sauvegardes : contrôle de la structure et des clés dangereuses, rejet des versions incompatibles et des pièces jointes invalides/dupliquées avant restauration ; messages JSON génériques sans reprendre le texte du fichier.
- Imports Intelligence : vérification des signatures PDF, PNG, JPEG, WebP et ZIP/DOCX avant le traitement existant. Il ne s’agit pas d’un antivirus ou d’une validation complète des archives.
- Accessibilité : contraste du texte d’installation, du sommaire actif et du numéro de chapitre renforcé ; noms accessibles et cible du bouton cahier corrigés.
- Publication : version visible 1.4.0, commande verify:local, contrôles de ports avant démarrage des serveurs de test, workflow CI manuel préparé et procédure de retour arrière écrite.

## Résultats

49 tests unitaires réussis. 27 contrôles fonctionnels sur navigateur réussis : 12 contrats de comptes à réponses HTTP interceptées, 3 refus d’imports invalides, 6 documents/cartes/PDF et 6 PWA/hors connexion. Aucune erreur JavaScript relevée dans ces parcours. Aucun compte réel créé, supprimé ou modifié ; aucun e-mail réel envoyé par les tests.

Six pages de production analysées avec axe-core (tags WCAG 2 A/AA et 2.1 A/AA) : accueil public, inscription, tableau de bord, préparation de contrôle, cahier d’erreurs et lecteur math-01. Aucune violation automatique détectée après corrections. Les résultats incomplets restent à examiner manuellement ; ces essais ne certifient pas toute l’application. Les autres thèmes, états et pages restent à auditer.

Documentation officielle de l’outil : https://github.com/dequelabs/axe-core/blob/develop/doc/API.md

## Ce qui n’est pas déclaré terminé

Consulter CHECKLIST-100-POINTS.md : les 100 demandes sont inventoriées, sans cocher ce qui n’a pas de preuve suffisante. La reprise après actualisation immédiate et les conflits entre onglets restent des priorités ; les commentaires trompeurs de garantie de reprise ont été retirés du stockage actuel. Validation exhaustive de tous les types de sauvegarde et imports, CSP/isolation du code, audit des sessions et du serveur distant, Firefox/Safari physiques, HEIC, mesures de performance et tests de charge restent à poursuivre.

Le workflow GitHub n’a pas été lancé. Il est manuel et ne déploie rien. Aucun service payant activé ; axe-core est une dépendance libre de développement, non utilisée par les pages de production. Les limites des services en ligne existants restent inchangées.

Pour valider localement ou revenir à une archive précédente : VALIDATION-ET-RETOUR-ARRIERE.md.
