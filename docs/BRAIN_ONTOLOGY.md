# Ontologie en service

| Nœud | Identité | Provenance |
| --- | --- | --- |
| Matière | `subject:<id>` | Catalogue STUDYX |
| Chapitre | `lesson:<id>` | Cours STUDYX et même clé que le moteur Mastery |
| Notion de cours | `knowledge:<matière>:<empreinte>` | Titre et définition du catalogue |
| Notion personnelle | Identifiant Arena | Profil STUDYX |

Le graphe distingue quatre relations d’appartenance, d’application, de lien personnel et de prérequis. Une relation d’application qualifie un usage commun en cours. Les documents et activités apparaissent comme ressources contextuelles. Les exemples, cartes, exercices, scores et ressources ne sont pas comptés comme notions.

Une définition identique dans plusieurs chapitres d’une même matière conserve ses différents rattachements. Des définitions différentes sous un nom commun restent séparées.
