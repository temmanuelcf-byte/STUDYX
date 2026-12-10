# Révisions personnelles et IA locale

Le dossier est préparé pour un travail dont le chapitre est associé, ou après choix explicite de chapitres dans la préparation du contrôle. Les chapitres simplement suggérés par recherche de mots ne sont pas confirmés automatiquement.

## Trois fonctions distinctes

- Fiche, définitions, flashcards et quiz : assemblage des cours STUDYX, sans prétendre à une génération par IA.
- Complément IA : le moteur WebLLM déjà intégré génère uniquement quand un modèle est chargé. Aucun poids de modèle ni API payante n’est téléchargé ou activé par cette fonction. Un premier téléchargement du modèle nécessite Internet et une compatibilité matérielle/navigateur. L’installation de la PWA ne suffit pas à charger ce modèle.
- Conservation : les dossiers et compléments sont enregistrés dans les paramètres de l’espace IndexedDB du compte ou de l’invité. L’export complet des paramètres les inclut. La fiche peut aussi être exportée en Markdown. Les trois compléments précédents sont conservés dans le dossier.

La fiche garde une copie des sources et des réponses de quiz ; elle reste consultable si le travail est retiré de l’agenda. Le changement de chapitre associé invalide l’ancienne empreinte de sources. Les anciens textes IA sont signalés comme provenant d’une version précédente, jusqu’à nouvelle génération.

## Utilisation

1. Associer un chapitre au devoir, ou choisir les chapitres sur la page de préparation du contrôle.
2. Ouvrir « Mon dossier de révision ».
3. Pour enrichir avec l’IA, ouvrir « Modèles IA », choisir puis charger un modèle adapté. Le complément automatique se lance si l’option du dossier est activée. La génération est sérialisée avec les autres usages du moteur.
4. Pour utiliser les supports sans réseau : dans la version de production installable, cliquer « Préparer hors connexion » en étant connecté. Ce bouton télécharge les ressources de lecture et de révision, pas les poids du modèle.
5. Conserver un export : le navigateur peut supprimer le stockage local. L’autorisation de stockage persistant n’est pas garantie.

Aucune promesse de génération IA sur tous les iPad, iPhone ou Mac. La qualité des petits modèles varie et les compléments doivent être relus. Les réponses IA ne sont pas ajoutées automatiquement à la banque de questions validées.

## Vérifications effectuées

- Tests de création, empreintes de sources, fiches, flashcards, questions et export.
- Navigateur isolé : génération automatique du dossier, absence de faux texte IA lorsque le moteur est absent, persistance, changement de chapitre et quatre tailles d’écran.
- Version de production avec service worker : préparation, rechargement sans réseau, cartes et quiz fonctionnels hors connexion.
- Contrat IA : réponse simulée pour vérifier orchestration, provenance, historique et persistance. Ce test ne valide ni un vrai modèle ni la qualité de génération ni un appareil physique.
- Aucun modèle volumineux téléchargé pendant ces tests.

Commandes : `node tests/revision-kit-browser.mjs` (serveur de développement 5177), `node tests/revision-local-contract-browser.mjs` (contrat simulé), `node tests/revision-pwa-offline.mjs` (production servie sur 5188).

## Accès et diagnostic

La page « Dossiers de révision » regroupe les supports conservés : recherche par travail ou chapitre, filtre des échéances passées et export de fiche. Elle conserve les dossiers même si le travail a disparu de l’agenda. Les événements de l’agenda proposent un lien « Mes révisions » ; une séance planifiée réutilise le dossier de son contrôle source.

L’indicateur de disponibilité sonde les capacités du navigateur sans télécharger de modèle. Il distingue modèle déjà chargé, WebGPU détecté avec modèle restant à valider, et indisponibilité dans le navigateur courant. Lors du test navigateur isolé de cette évolution, WebGPU n’était pas disponible. Cela ne permet pas de conclure à la compatibilité du navigateur réel de l’utilisateur ni de son iPad. Aucun vrai modèle n’a été chargé durant ce contrôle.

La bibliothèque a également été ouverte hors connexion après préparation des ressources dans la version de production. Les tests d’IA avec réponse simulée restent distincts de cette vérification hors ligne.
