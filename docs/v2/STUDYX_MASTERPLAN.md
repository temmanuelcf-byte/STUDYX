# STUDYX V2 — Learn without limits

## Périmètre et méthode

La référence de départ est le commit `b36e3df` du dépôt qui alimente Sites. Le checkout GitHub local contient déjà des modifications distinctes. Travailler dans le checkout Sites permet de partir de la version utilisée au quotidien. Priorité aux modules actifs et à la compatibilité des sauvegardes. Une phase se clôt après compilation et vérification de ses critères. Les mesures sur appareils réels sont distinctes des mesures dans Chromium.

## État constaté

| Domaine | Base réutilisable | Écart V2 |
|---|---|---|
| 01B et design | Logos clair, sombre et violet, icônes PWA, variables de marque, composants Arena | Tokens dispersés entre couches CSS. Galerie, primitives partagées et monochrome manquants |
| Navigation et accueil | Menu repliable, clavier, widgets personnalisables, bilan, devoirs et reprise des cours | Catalogue et dispatch entremêlés. Commandes et menus suivent des listes distinctes |
| Matières et ressources | 14 matières, 140 cours, identifiants de chapitres, lecteur, bibliothèque et scanner OCR | Liaison homogène de chaque ressource au chapitre. Matières personnalisées à étudier |
| Planning et travail | Q1/Q2, agenda, calendrier importé, devoirs, projets, planning de révision | Vues et filtrage unifiés, exceptions, export ICS et adaptateur Calendar à vérifier |
| Brain, Mastery, Mistakes | Graphe, tentatives, modèles de maîtrise, réconciliation des réponses et erreurs | Inspecter la qualité des prérequis, les preuves manquantes, l’assistance et la cohérence des écritures |
| Sessions et contrôle | Parcours, exercices, quiz, examen chronométré, banques de questions | Format de séance versionné, reprise durable, bilan par compétence et séance Vecteurs complète |
| Math, laboratoires, flashcards | Math.js, JSXGraph, KaTeX, panneau Vecteurs, laboratoires et répétition espacée | Étendre les simulations par cas d’usage vérifiables. Évaluer FSRS sur les données existantes |
| Assistant et création | Recherche documentaire, moteur déterministe, modèle local optionnel, studio, arcade | Contrat de fournisseurs, progression guidée et suivi des usages hors ligne |
| Oral | Module audio retiré à la demande précédente | Construire d’abord préparation écrite, plan, chronomètre et jury guidé. Confirmer le retour de l’audio et de la transcription avant activation |
| Organisation | Briefing, objectifs, chronomètre, rappels, timeline et notes | Actions transversales, règles de conservation et reprise contextualisée |
| Intégrations | Proxy PRONOTE déployé, ICS, authentification et sauvegardes Supabase | Import PRONOTE réel non vérifié. Évaluer Calendar et GoodNotes via les mécanismes officiels |
| Performances et qualité | Vite, chargement différé, PWA, tests Node et Playwright | Taille du code initial, graphes volumineux, iPhone/iPad réels et WCAG 2.2 AA à vérifier |

## Plan de migration

| Phase | Fichiers et dépendances à vérifier | Critère de sortie |
|---|---|---|
| 0. Audit | `package.json`, `src/app`, `src/arena/core`, `src/legacy`, `src/pronote`, `backend`, `supabase`, `tests` | Inventaire, limites et point de départ chiffrés |
| 1. Fondations | `src/branding`, `src/design`, `src/app`, `src/search` | Catalogue typé, galerie utilisable, tokens communs et compatibilité des routes et préférences |
| 2. Workspace | `src/reference`, `src/school`, `src/arena/modules/projects`, `src/library` | Navigation responsive et tâches cohérentes entre vues, calendrier et briefing |
| 3. Intelligence | `src/arena/core/services`, `src/arena/modules/{brain,mastery,mistakes}` | Parcours de preuve traçable, score inconnu sans preuve et aucune tentative dupliquée |
| 4. Apprentissage | `src/learning`, `src/modules/Exam.tsx`, `src/arena/modules/math`, KaTeX | Séance Vecteurs complète, reprise après rechargement, résultats reliés aux preuves existantes |
| 5. Outils | `src/features`, `src/library`, `src/modules/Scanner.tsx` | Outils utilisables avec clavier et tactile. Formules, fichiers et préparation orale vérifiés |
| 6. Organisation | `src/arena/modules/{briefing,command,timeline}`, `src/search` | Journal et recherche convergents. Reprise d’une tâche depuis le mode concentration |
| 7. Contenus | `src/legacy/data`, `src/learning`, `scripts/content-audit.mjs` | Lots de cartes distinctes, reliées par identifiants et vérifiées avant ajout |
| 8. Intégrations | `src/pronote`, `worker`, `backend`, `supabase` | État réel par intégration, import/export vérifiés et validation d’un compte autorisé pour PRONOTE |
| 9. Stabilisation | `tests`, `scripts`, PWA, builds | Budgets, régressions, clavier, contraste, hors ligne et validation sur Mac, iPad et iPhone |

Pour chaque lot, conserver les identifiants et routes utilisés par les sauvegardes. Introduire les nouvelles propriétés comme champs facultatifs. Exécuter un import ancien et un aller-retour export/restauration dès qu’un format change. Les routes historiques restent joignables. Aucun raccordement de STUDYX Sync.

## Documentation de référence

- [Architecture](ARCHITECTURE.md)
- [Design system](DESIGN_SYSTEM.md)
- [Modèle de données](DATA_MODEL.md)
- [Modules et contenus](MODULES.md)
- [Suivi d’implémentation](IMPLEMENTATION_PROGRESS.md)
- [Rapport de tests](TEST_REPORT.md)
