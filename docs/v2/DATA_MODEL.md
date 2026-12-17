# Modèle de données

Le store historique utilise IndexedDB avec une base invitée puis une base par identifiant de compte. Les pièces volumineuses sont des blobs référencés par clé. Les exports complets incluent les pièces jointes. Le format de sauvegarde courant est le schéma 4. Arena utilise `studentOS.tables` dans le même état, avec une version logique 2 dans l’espace installé. Les sauvegardes distantes Supabase ont une politique d’accès par utilisateur.

| Entités V2 | Source et relation actuelles |
|---|---|
| UserProfile, UserPreferences, Goal | Profil et préférences du store. Objectifs historiques et objectifs Arena à rapprocher |
| Subject, Chapter, Lesson | Catalogue `LESSONS` et `SUBJECTS`. Correspondances Arena dans `seedData.ts`. ID du cours conservé |
| Concept, Competency, MindMap | Concepts et liens dans Arena. Notions et cartes historiques conservées par ID. Compétence à normaliser explicitement |
| Document, Note | Bibliothèque, cahiers, Studio, sources IA. Blob référencé, corbeille dans les paramètres. Préserver les annotations à la restauration |
| Task, Project, ScheduleEvent, Assessment | Agenda et projets avec pont par identifiants. Notes officielles séparées des essais et scores pédagogiques |
| Exercise, Question, Attempt, Mistake | Banques historiques et Arena. Rapprochement par le pont de réponses et les identifiants de source |
| MasteryRecord, MasteryEvidence, ReviewRecord, Flashcard | Scores dérivés des tentatives et révisions. SRS historique et Arena encore distincts. Aucune valeur par défaut pour une preuve absente |
| Session, SessionStep, SessionResult | Séances Arena et sessions de quiz existent. Schéma de progression pédagogique partagé à définir |
| ActivityEvent | Timeline Arena et historique de navigation historique. Identifier la source pour rapprocher les entrées |

Le lot initial n’effectue aucune migration de données. Le lot Workspace réutilisera les anciennes clés de préférence. Pour les lots ultérieurs, ajouter une version explicite au sous-ensemble modifié, valider la restauration avant mutation et vérifier les références de blobs avant tout nettoyage. Les anciennes archives gardent leurs identifiants et leurs valeurs.

## Contributions Arena

`src/integration/arena-contract.ts` définit le schéma versionné des livraisons. Une référence curriculum relie le contenu à la matière et au cours existants, puis aux notions Arena. Les notes manuscrites disposent d’un port de stockage et d’un format d’encre versionné. Les étapes de séance référencent les ressources et les points de reprise référencent les tentatives. Ni le port ni les types n’introduisent de nouvelle base. La conversion vers les enregistrements applicatifs se fait après revue du lot, par l’adaptateur du module concerné.
