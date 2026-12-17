# Modules

| Domaine | Entrées existantes | Source principale |
|---|---|---|
| Workspace | Accueil, matières, devoirs, agenda, projets, bibliothèque | `reference`, `school`, `arena/modules/projects`, `library` |
| Intelligence | `/brain`, `/ia`, `/mastery`, `/mistakes` | Arena et moteur déterministe historique |
| Apprentissage | `/cours`, `/qcm`, `/exam`, `/flashcards`, `/cartes`, `/preparer` | Banque de quiz, lecteur, planificateur et laboratoires |
| Outils | `/math`, `/scanner`, `/studio`, `/arcade`, `/focus`, `/cahiers` | Arena Math, modules et fonctionnalités React |
| Personnel | `/timeline`, `/statistiques`, `/objectifs`, `/parametres` | Données locales, agrégats et préférences |
| Commandes | Cmd/Ctrl+K, `/recherche`, `/command` | `SearchPalette`, index local et commandes Arena |
| Intégrations | `/pronote`, import ICS, authentification, exports | Worker Sites, connecteur Python et adaptateurs locaux |

Audit de contenu via `npm run audit:content` sur la composition réellement utilisée, cartes générées incluses. 140 chapitres ont une carte. 256 cartes, 1 426 branches et 3 866 nœuds. 951 notions, 66 formules, 1 146 flashcards et 10 253 questions. 42 exercices interactifs couvrent 11 chapitres. Le script ne signale aucun problème structurel. Il ne valide ni la qualité pédagogique ni l’unicité sémantique de toutes les cartes.

Avant le premier lot de cartes, indexer par ID, sujet, chapitre et titre normalisé, puis comparer les branches pour détecter les variantes proches. Associer les liens au catalogue existant. Examiner le lot avant intégration. Le quota de 1 000 concerne des ajouts distincts.

Vérification complémentaire sur la liste composée. Aucun identifiant dupliqué, aucun titre identique après normalisation et aucun ensemble strictement identique de branches. 251 cartes sont référencées par les cours, 5 sont transversales ou restent à relier et 56 cartes de repli utilisent les notions des cours. Deux boucles de repli de `getMaps()` font le même travail. Les retirer ou les fusionner nécessite de préserver les identifiants `map-*` et les liens historiques.
