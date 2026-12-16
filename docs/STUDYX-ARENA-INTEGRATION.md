# Douze espaces intégrés à STUDYX

Source active : `/Users/Thibault/Library/Caches/STUDYX/working`. Lancement conservé avec `School/Ouvrir STUDYX.command`, port 5177. STUDYX Sync demeure arrêté et absent de l’interface.

## Provenance et choix

Les 17 ZIP ont été inventoriés dans `ARENA-ARCHIVES-INVENTORY.json`, puis extraits séparément dans le cache `STUDYX/integration-sources`. `studyx-extension/studyx-extension/src` est la source retenue pour ses douze modules React réunis et ses services typés. `studyx-student-operating-system` constitue une variante regroupée. Les autres archives sont des variantes spécialisées, majoritairement Next/PostgreSQL : leur infrastructure indépendante n’a pas été ajoutée à STUDYX.

Le code des modules, des primitives, des moteurs pédagogiques et des services a été réutilisé dans `src/arena`. Les enveloppes d’application, navigation, authentification, manifestes et bases indépendantes ont été exclus. La palette déjà présente réutilise les définitions de commandes fournies ; une seconde palette globale n’est pas montée.

Sauvegarde du code avant intégration : `School/backups/studyx-before-12-modules-20261209-182644.zip`. Ce ZIP ne contient pas les données du navigateur. Avant installation/migration, une copie des données texte est conservée sous `blob:arena-before-v2` dans la base privée active. Les PDF/audio préexistants ne sont pas copiés ni modifiés par cette migration additive.

## Architecture commune

- Même routeur HashRouter, même menu, même compte et même base IndexedDB privée (`studyx` ou `studyx-account-…`). Aucune base `studyx-extension` séparée.
- Les tables complémentaires résident dans `state.studentOS.tables`, version de domaine 2. Les migrations ajoutent les références manquantes et conservent les lignes existantes. La version physique IndexedDB existante reste inchangée.
- Façade de requêtes compatible avec les services fournis : lectures clonées, file d’écritures, sauvegarde attendue et retour à l’état précédent en cas d’échec. Une table obtenue dans un ancien espace refuse d’écrire après changement de compte.
- Les devoirs et évaluations lisent/écrivent directement `state.events`. Le planning provient de `state.timetable`. Les erreurs des nouveaux exercices sont aussi disponibles dans le cahier existant ; leurs tentatives alimentent le suivi historique commun sans réimportation en double. Les tâches de projet portent des identifiants stables dans le même agenda ; leur validation depuis l’agenda est reflétée dans Projects.
- Les tentatives passent par `attemptService` : maîtrise, erreur éventuelle, index et chronologie. Les réponses réellement enregistrées des exercices et diagnostics existants sont reprises par identifiants stables. Aucun résultat d’élève fictif n’est importé.
- Les références pédagogiques fournies sont distinguées des cours existants par les chapitres « Complément ». Certaines dépassent le programme strict de seconde. Les cours STUDYX sont reliés à Brain avec ouverture du cours et des exercices.
- Les données binaires restent dans les pièces jointes du stockage existant ; les lignes conservent des références. Les suppressions d’audio retirent les octets correspondants. L’export complet existant inclut ces fichiers.
- Recherche universelle existante étendue aux notions, projets, erreurs et commandes. Les réglages de thème et le profil restent ceux de STUDYX.
- Horaires et dates : Pacific/Tahiti. Q1/Q2 : période configurée dans STUDYX, aucune déduction à partir de la parité ISO.

## Accès

| Module | Adresse locale |
|---|---|
| Brain | `/#/brain` |
| Mastery | `/#/mastery` |
| Mistakes | `/#/mistakes` |
| Oral | `/#/oral` |
| Briefing | `/#/briefing` |
| Projects | `/#/projects` |
| Command | `/#/command` et recherche Cmd/Ctrl+K |
| Timeline | `/#/timeline` |
| Math | `/#/math` |
| Languages | `/#/languages` |
| Atlas géographique | `/#/atlas-monde` |
| Code | `/#/code` |
| Mémoire | `/#/memoire` |

Le treisième espace, **Mémoire**, ajoute les révisions espacées avec le moteur FSRS-6 écrit dans le dépôt : file du jour, difficultés, historique des réponses, prévision des échéances et 100 cartes de seconde en JSON validé, avec ponts vers Mastery, Brain et Mistakes. Contrats et procédures : `docs/CODEX-CLOUD.md`, `docs/FLASHCARDS-FORMAT.md` et `docs/FLASHCARDS-MOTEUR.md`.

`/#/atlas` conserve l’ancien Knowledge Map. Les anciennes routes et fonctions restent accessibles. Le tableau de bord comprend une synthèse de maîtrise, erreurs et projets ; « Tous mes espaces » référence les douze outils.

## Design et performances

Les styles utilitaires des sources sont compilés en CSS local et limités à `.arena-scope`. Les couleurs utilisent les variables du design system existant. Les fenêtres partagées utilisent un portail dans cette zone ; la recherche garde sa fenêtre actuelle. Les pages et les panneaux de graphique/géométrie sont chargés à la demande. Les tracés chinois et contours géographiques sont locaux. Aucun téléchargement de modèle IA n’est déclenché par l’ouverture des modules.

`npm run arena:css` reconstruit le CSS. `npm run build` le reconstruit aussi, vérifie TypeScript, produit le site et actualise la PWA. Tailwind est un outil de compilation sans abonnement, pas un service externe à l’exécution.

## Limites explicites

- Aucun nouveau service d’IA n’a été simulé. Les recommandations, classements et générateurs des modules sont des règles et modèles d’exercices locaux. Les assistants IA et Whisper existants restent disponibles dans leurs espaces actuels.
- La reconnaissance vocale Web Speech d’Oral peut utiliser un service du navigateur : mention affichée avant activation. L’enregistrement simple reste local. Le microphone et la synthèse vocale dépendent de l’appareil.
- Python télécharge Pyodide depuis le CDN public uniquement sur action explicite. Son premier chargement nécessite Internet ; sa disponibilité hors connexion dépend du cache du navigateur. L’arrêt d’une boucle infinie est imposé par un délai dans le navigateur, en dehors du worker. Un worker classique hébergé par une iframe d’origine opaque bloque l’accès à la base privée de STUDYX ; ce blocage est testé. Les valeurs pour `input()` se préparent avant l’exécution, une par ligne.
- Les documents personnels et les données scolaires ne sont jamais publiés. Les modules locaux sont utilisables hors connexion une fois leurs ressources mises en cache par la PWA. Les sites externes et PRONOTE gardent leurs besoins réseau habituels.
- Les scores de maîtrise sont des estimations pédagogiques, pas des notes PRONOTE. Les exercices de rédaction/oral ne sont pas notés par une IA fictive.
- Les formats iPhone/iPad/Mac sont vérifiés par tailles de viewport dans Chromium. Cela ne remplace pas un essai sur Safari et sur matériel Apple réel, notamment pour microphone, Pencil, WebGL et installation.

## Vérification reproductible

- `npm test` : tests unitaires existants.
- `npm run build` : TypeScript, production et PWA.
- `node tests/arena-integration-browser.mjs` : stockage, chaîne intermodules, sauvegarde/restauration, changement d’espace, audio et douze routes.
- `node tests/arena-ui-browser.mjs` : interactions et quatre largeurs (390, 768, 1024, 1440).
- `node tests/arena-python-browser.mjs` : Python réel et arrêt d’une boucle infinie ; Internet et téléchargement explicite du runtime dans le contexte de test.
- `STUDYX_TEST_URL=http://127.0.0.1:5177 node tests/exercises-browser.mjs` : non-régression des exercices existants.
- `node tests/timetable-interactive-browser.mjs` : planning et notes personnelles avec données PRONOTE synthétiques.
- `node tests/library-organize-browser.mjs` : classement, sauvegarde, recherche et affichage de la bibliothèque.

Les tests utilisent des navigateurs isolés et des données synthétiques ; ils ne lisent pas le compte PRONOTE réel ni les documents personnels.

## Données et licences embarquées

Contours Natural Earth : domaine public, provenance dans le GeoJSON. Tracés Make Me a Hanzi/Hanzi Writer : licence Arphic PL conservée dans `public/hanzi/ARPHICPL.TXT`. Les bibliothèques npm sont gratuites et leurs licences demeurent dans les paquets installés. Les archives fournies restent intactes dans Téléchargements.

## Retour arrière

Arrêter le serveur local. Conserver d’abord un export complet dans STUDYX. Restaurer le code de la sauvegarde ZIP dans un dossier séparé et relancer depuis ce dossier. Les nouvelles données sont un ajout à l’état existant ; un ancien frontend peut les ignorer. Pour restaurer les données, utiliser l’import de sauvegarde existant, qui vérifie le fichier et écrit en une transaction. Ne pas effacer IndexedDB manuellement.

Validation complémentaire : `node tests/arena-accessibility-browser.mjs` vérifie six pages dans les deux thèmes (axe-core). `node tests/arena-offline-browser.mjs` vérifie le rechargement de sept espaces en production hors connexion, après mise en cache, sur un serveur de prévisualisation au port 5181.
