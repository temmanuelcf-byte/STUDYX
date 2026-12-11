# LIMITATIONS.md — ce que STUDYX ne fait pas

Document volontairement franc. Tout ce qui figure ici est une limite **assumée et affichée dans
l'interface**, jamais une fonctionnalité simulée. Quand une fonction ne peut pas fonctionner, l'écran
le dit et propose une alternative locale.

---

## 1. Limites de conception (choix, pas oublis)

| Limite | Pourquoi | Ce qui existe à la place |
|---|---|---|
| **Pas de synchronisation entre appareils**, aucun cloud, aucune collaboration temps réel | Aucun compte, aucun serveur, aucune donnée scolaire envoyée : c'est la condition du local-first promis | Export/import JSON complet, adaptateur vers une base locale existante, attribution locale des tâches en groupe |
| **Aucun compte, aucun profil en ligne** | Gratuité totale et confidentialité | Profil strictement local (prénom, classe) modifiable dans `/settings` |
| **Pas de partage de lien vers un projet** | Exigerait un serveur | Export JSON du projet Code, export de la base entière |
| **Pas de flux RSS / actualités / ressources en ligne** | Service distant + dépendance réseau | Saisie locale des ressources (URL) attachées aux notions |

## 2. Limites techniques réelles

### 12 · Code — exécution Python

- Pyodide est **téléchargé depuis un CDN au premier clic sur « Exécuter »** (environ 10 Mo, une seule
  fois, mis en cache par le navigateur). Sans réseau, l'éditeur et les projets fonctionnent, mais
  l'exécution Python est indisponible : l'interface l'indique.
- Le code s'exécute dans un **Web Worker**, sans accès aux fichiers de l'appareil, aux identifiants,
  au réseau ni au terminal. Le système de fichiers est **en mémoire** et disparaît avec le worker.
- **Limite d'exécution de 5 s : c'est un délai logique**, pas une préemption matérielle. Une boucle
  Python purement synchrone ne peut pas être interrompue par un `setTimeout` ; le bouton **Arrêter**
  termine le worker (`terminate()`), ce qui est la seule interruption fiable. Aucune limite mémoire
  n'est imposée : elle n'est pas revendiquée dans l'interface.
- Seul Python est exécuté. Le JavaScript collé dans l'éditeur **n'est pas exécuté** (pas de second
  moteur) ; l'aperçu HTML/JS tourne dans une `iframe` `sandbox="allow-scripts"` isolée de la page.

### 04 · Oral — enregistrement et transcription

- L'enregistrement exige `MediaRecorder` **et** l'autorisation du micro. Sur un navigateur qui refuse
  (iframe sans permission, navigateur ancien), le bouton est désactivé avec explication.
- La **transcription dépend du navigateur** (Web Speech API). Quand elle est absente, aucune
  transcription n'est affichée — et surtout **aucune transcription n'est inventée**.
- L'« analyse du débit » est **indicative** : elle repose sur la durée mesurée et, si disponible, sur
  la transcription. Elle ne mesure pas la qualité de l'argumentation.
- **Aucune analyse de l'apparence, aucune prétendue détection d'émotion.**
- Les enregistrements restent dans IndexedDB, sont **exclus de l'export par défaut** et peuvent être
  supprimés définitivement (confirmation obligatoire).

### 10 · Languages — audio et chinois

- La **synthèse vocale** utilise les voix installées sur l'appareil. Sur un appareil sans voix
  chinoise, l'écoute du mandarin est approximative (l'interface l'indique).
- Seuls les **52 caractères** fournis dans `public/hanzi/data/` disposent de tracés animés. Les autres
  affichent un message explicite ; aucune donnée n'est téléchargée à la volée.
- La correction de dictée est **textuelle** : elle ne note pas la prononciation.

### 11 · Atlas — géographie et histoire

- La carte utilise **uniquement** le fond local Natural Earth 1:110 m : résolution grossière, l'atlas
  n'est pas un outil cartographique professionnel.
- Le mode « relief » est une **stylisation illustrative**, pas un modèle d'élévation.
- **Aucune frontière historique n'est dessinée.** Les frises historiques ne contiennent que des
  événements et des périodes datés de façon vérifiable ; les cas contestés ne sont pas tranchés.
- Le quiz de localisation se limite à des **capitales stables** ; aucun classement « meilleur élève ».

### 09 · Math

- Les calculs passent par math.js ou un parseur maison ; **`eval` n'est jamais utilisé**.
- Les graphiques sont tracés sur une fenêtre finie : une fonction très oscillante ou à asymptote peut
  être mal rendue (échantillonnage).
- La géométrie est euclidienne plane. La 3D sert à visualiser des solides ; ce n'est pas un moteur de
  CAO, et les volumes affichés sont ceux des formules classiques.

### 01 · Brain

- La disposition de la carte est **calculée par colonnes de prérequis**, pas par un algorithme de
  force : au-delà de quelques centaines de notions, la carte devient dense. Le défilement et le
  `fitView` restent utilisables.
- Les notions ne sont **jamais importées d'un programme officiel** : elles proviennent des données
  locales de l'utilisateur ou du jeu de démonstration explicitement marqué comme fictif.

### 02 · Mastery · 03 · Mistakes

- Les scores sont **des indicateurs pédagogiques explicables**, pas des notes officielles. Une notion
  jamais pratiquée affiche « non évalué », jamais `0`.
- Aucune prédiction de note au bac n'est produite : ce serait une statistique inventée.
- La répétition espacée suit des intervalles fixes et lisibles `[1, 2, 4, 7, 14, 30]` jours ; ce n'est
  pas un algorithme adaptatif de type SM-2.

### 05 · Briefing · 06 · Projects · 08 · Timeline

- L'emploi du temps est saisi manuellement (aucune connexion à un ENT, aucun emploi du temps importé
  automatiquement). L'alternance A/B est un choix simple semaine paire/impaire configurable.
- Les modèles de projet sont des **squelettes de méthode** (exposé, dossier, révision…), pas des
  contenus de cours prêts à rendre.
- La Timeline n'affiche que ce qui a été réellement enregistré : **aucun historique antérieur à
  l'installation n'est fabriqué**.

### 07 · Command

- Recherche **locale et exacte sur les données saisies** (avec tolérance aux accents et aux fautes) :
  pas d'index sémantique, pas d'IA, donc pas de réponse à une question en langage naturel.

## 3. Limites d'environnement

- **Données limitées à l'appareil et au navigateur** : effacer les données du site efface STUDYX.
  L'export JSON est la seule sauvegarde — l'écran `/settings` rappelle la date du dernier export.
- **Quota de stockage** du navigateur (souvent quelques centaines de Mo) : l'audio est le premier
  poste consommateur ; l'utilisation et le quota sont affichés dans `/settings`.
- **Mode privé** : IndexedDB peut être vidé à la fermeture ; le service worker peut être indisponible.
- **`file://`** : l'application doit être servie en HTTP(S) (service worker, modules ES). Le build
  dans `dist/` sert à cela.
- **Navigation privée / iOS** : l'installation PWA n'est proposée que par Safari via « Sur l'écran
  d'accueil » ; aucune installation automatique n'est forcée.
- **Safari et IndexedDB** : la première ouverture peut demander quelques centaines de millisecondes de
  plus ; aucune donnée n'est perdue, mais un rechargement immédiat pendant l'amorçage peut répéter le
  jeu de démonstration (le seed est idempotent par identifiant).

## 4. Ce qui n'est volontairement pas inclus

- Publicité, analytics, télémétrie, cookies de suivi.
- Compte obligatoire, abonnement, clé API, service cloud.
- « STUDYX Sync » : **ne pas réintroduire** (contraire à la promesse local-first).
- Modèles d'IA obligatoires : aucune fonctionnalité essentielle n'en dépend.

## 5. Signaler une limite

Si une fonctionnalité annoncée ne se comporte pas comme décrit ici, c'est un bug, pas une limite :
ouvrir une issue avec les étapes de reproduction, le navigateur et la version. Les tests
(`npx vitest run`) et la QA navigateur (`.arena/*.mjs`) doivent rester verts.
