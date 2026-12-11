# Bibliothèque : tri et classement local

- Tri par dernière lecture, ajout récent, titre (ordre français et numérique) ou progression. Le choix du tri est conservé dans les préférences.
- Filtre hiérarchique de dossier/chapitre : un dossier parent inclut ses sous-dossiers. Option Sans dossier, recherche sur le classement et remise à zéro des filtres.
- Dossier visible dans chaque fiche. Pour un document personnel ou un manuel externe, « Classer ce document » permet de modifier titre, matière et dossier local.
- Le classement ne déplace aucun fichier externe et conserve notes, annotations, favoris et progression. La matière de la source documentaire associée est mise à jour si elle existe.
- STUDYX Sync reste désactivé et absent de la navigation.

Validation : tests unitaires de classement/tri sans mutation et parcours navigateur sur données synthétiques (tri, dossier parent, modification, rechargement, recherche accentuée, données de lecture conservées). Quatre largeurs vérifiées : 1440, 1024, 820 et 390 px. Aucune requête Sync émise. La compatibilité sur iPad physique n’a pas été testée dans cette étape.
