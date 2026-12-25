# Révisions du jour dans Nexus

L’accueil de l’espace STUDYX propose une séance de révision et la reprend au même endroit après rechargement. Les archives, le tableau de bord détaillé, les anciens widgets et le catalogue d’applications restent accessibles depuis Nexus. L’identité 01B, la barre latérale, le Dock et l’horizon terrestre existants servent de référence visuelle.

## Programme

- Quatre formats de 15, 30, 45 et 60 minutes, plus une durée de 5 à 90 minutes. La durée est une estimation de la charge, sans chronomètre imposé.
- Le plan classe les séances de seconde déjà au catalogue selon les échéances des sept prochains jours, le planning actif, les erreurs à vérifier, les notions fragiles et les activités récentes. Une sélection manuelle de matières restreint le catalogue. Le moteur réserve du temps à la mini-évaluation et privilégie des questions différentes déjà disponibles quand une erreur doit être vérifiée.
- Une journée chargée recommande un format court. Les vacances proviennent de l’agenda ou de la préférence Learn existante. Les jours de repos sont facultatifs. Les semaines Q1 et Q2 suivent le réglage manuel ou le calendrier importé existant.
- Le rappel, les cartes, l’entraînement et l’évaluation utilisent les questions et corrections existantes. L’entraînement rend la correction disponible après validation, uniquement à la demande. Les réponses de la mini-évaluation sont expliquées dans le bilan. Les questions rédactionnelles requérant une correction humaine restent dans les modules existants.
- La difficulté s’ajuste en réordonnant les exercices disponibles, dans les limites du budget et de la réserve d’exercices.

## Données

Le journal versionné vit dans `studentOS.tables.dailyLearning`, dans le même espace IndexedDB privé que les autres données STUDYX. L’ajout de la table est paresseux. Aucune conversion des anciens profils n’est requise. L’activité, la réponse validée et le curseur sont persistés. Le texte en cours de saisie et le temps avant validation sont liés à la vue courante. L’historique quotidien conserve les 365 derniers bilans. Les archives de sauvegarde existantes incluent ce journal.

Les tentatives durables sont transmises à Mastery, Mistakes, Brain et Timeline par les services Arena existants. Un identifiant stable déduplique chaque transfert. Quand un exercice différent permet de retester une erreur, la tentative sans indice alimente la vérification espacée. Les notes autoattribuées sur les flashcards quotidiennes mettent à jour FSRS et la rétention estimée. Les réponses évaluées alimentent séparément Mastery. Les données de démonstration du planning sont exclues.

Le lien **Importer un cours** ouvre l’entrée documentaire de Fusion. Les cartes explicitement validées rejoignent la file FSRS et gardent leur provenance. Les actions existantes de génération de notes et de quiz et de validation de concepts Brain restent disponibles. La planification quotidienne ne transforme pas encore les quiz et notes Fusion en exercices ou séances planifiés.

## Hors ligne et appareils

Le service worker ajoute le premier chapitre de chaque matière au cache essentiel. Les chapitres supplémentaires restent disponibles dans le téléchargement hors connexion. Les activités d’une séance sauvegardée sont conservées dans le profil. Le moteur ne nécessite aucun modèle IA, serveur de calcul ou abonnement.

La couverture initiale est celle des dix disciplines du catalogue Sessions. Histoire et géographie sont regroupées dans la même discipline, comme dans le catalogue. La première version ne crée pas de nouveaux contenus.

## Vérification

Les résultats et commandes exécutées figurent dans `NEXUS_DAILY_TEST_REPORT.md`.
