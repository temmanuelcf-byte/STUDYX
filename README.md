# STUDYX

**Learn without limits.**

[Plan V2](docs/v2/STUDYX_MASTERPLAN.md) · [Avancement](docs/v2/IMPLEMENTATION_PROGRESS.md) · [Tests](docs/v2/TEST_REPORT.md)

Application scolaire SPA/PWA, en français, sans serveur applicatif ni clé API obligatoire. Cette livraison fusionne les moteurs locaux et les contenus des projets fournis, avec une interface React/Vite inspirée de FINANCEX.

## Bibliothèque de cours et de livres · 1.3.0

La rubrique Bibliothèque rassemble les cours existants et les manuels dans une étagère interactive, avec recherche, favoris, grille/liste et reprise de lecture. Les PDF personnels autorisés sont lus avec PDF.js et conservés localement, avec signets, notes, surlignages, cahiers et exports. Le manuel SVT Bordas 2019 dispose de liens officiels ; ses pages sous licence ne sont pas incluses. MathLVL est relié à la bibliothèque et aux cours de maths, avec ses chapitres de seconde, ses fiches PDF externes et un suivi manuel.

Consulter [le guide de la bibliothèque](docs/BIBLIOTHEQUE.md), [la direction visuelle](docs/DESIGN-BIBLIOTHEQUE.md) et [le rapport de vérification](docs/VERIFICATION-1.3.0.md). L’assistant exige un vrai modèle local compatible chargé par l’utilisateur ; aucune réponse générée n’est simulée.

## Lecteur de livres · 1.3.1

Le lecteur des cours reprend une mise en page de livre : papier clair ou sombre, largeur confortable, titre éditorial, sommaire repliable avec repère de section, outils regroupés dans une barre fixe, cahier de notes et navigation vers les chapitres voisins. Le bouton MathLVL ouvre les ressources associées sans encombrer le début du cours. Le mode lecture masque les éléments de navigation de l’application. Les données existantes et les contenus sont conservés.

Voir [la vérification du lecteur](docs/VERIFICATION-1.3.1.md). Le rapport 1.3.0 décrit les contrôles de la bibliothèque et des fonctions inchangées.

## Mémoire · révisions espacées (FSRS) · 1.4.0

Le module Mémoire (`/#/memoire`) applique l’algorithme **FSRS-6** (rétention visée 90 %) à des flashcards de seconde générale : file du jour avec quotas, gestion des difficultés (leechs, cartes fragiles), historique des réponses complet, prévision des échéances et ponts vers Mastery, Brain et Mistakes. Le moteur est écrit dans le dépôt, sans dépendance externe, et validé sur les vecteurs de référence de `ts-fsrs` (MIT).

La livraison initiale contient **100 cartes vérifiées** dans 12 paquets (texte, texte à trous, mathématiques, visuel, vocabulaire anglais, chinois avec pinyin), au format JSON validé et dédupliqué, puis se développe progressivement vers 2 000 cartes. L’interface est utilisable hors connexion, au doigt sur iPad, avec retour de carte au clavier (Espace, 1–4, Échap).

Consulter [le format des cartes](docs/FLASHCARDS-FORMAT.md), [le moteur](docs/FLASHCARDS-MOTEUR.md) et [l’intégration Codex Cloud](docs/CODEX-CLOUD.md).

## Démarrer

Node 22.15 ou plus récent (Node 22 LTS conseillé) : les tests chargent les modules TypeScript du dépôt (`node --test` + helper de résolution).

```sh
npm ci
npm run dev
```

Ouvrir l’adresse indiquée par Vite. Ne pas ouvrir `index.html` avec `file://`.

```sh
npm test
npm run audit:content
npm run build
npm run preview
```

`dist/` est la version compilée. Les modèles IA, Python et les langues OCR ne sont pas inclus dans le ZIP : leurs téléchargements restent explicites.

## Publication sur Netlify

### Netlify Drop

1. Décompresser `STUDYX-1.3.1-netlify.zip`.
2. Glisser le dossier contenant directement `index.html`, `assets/`, `sw.js` et le manifeste dans Netlify Drop.
3. Ouvrir l’adresse HTTPS créée. Aucun secret ni variable d’environnement à ajouter.
4. Sur iPad/iPhone : Safari → Partager → Sur l’écran d’accueil.

Le routage utilise le fragment (`/#/cours`), compatible avec l’hébergement statique. `netlify.toml` contient aussi la redirection SPA.

### GitHub et déploiements automatiques

Créer un dépôt GitHub personnel puis, depuis le dossier du projet :

```sh
git init
git add .
git commit -m "Créer STUDYX"
git branch -M main
git remote add origin https://github.com/VOTRE-COMPTE/STUDYX.git
git push -u origin main
```

Dans Netlify : Add new project → Import an existing project → GitHub → choisir le dépôt. Build : `npm run build`. Dossier publié : `dist`. Version Node : 22. Ne pas ajouter `node_modules` au dépôt.

Le forfait gratuit Netlify à crédits inclut 300 crédits mensuels selon la documentation consultée le 29 novembre 2026. Les constructions, déploiements et usages partagent ce budget ; les anciens comptes peuvent avoir une tarification Legacy. Vérifier le tableau de bord du compte. Cette application statique évite les fonctions serveur et requêtes de base de données. Le coût cible est 0 € dans les limites du forfait, pas une garantie de trafic illimité.

Sources : [tarification](https://www.netlify.com/pricing/), [crédits](https://docs.netlify.com/manage/accounts-and-billing/billing/billing-for-credit-based-plans/credit-based-pricing-plans/).

## Accueil public et comptes

La nouvelle arrivée affiche la présentation publique ; `/#/bienvenue` permet de la retrouver. L’espace invité historique est conservé. Les comptes en ligne et leurs sauvegardes privées nécessitent un projet Supabase : suivre `docs/COMPTES.md`. Cette livraison est reliée au projet Supabase STUDYX par son URL et sa clé publique. Les règles privées et les retours locaux sont configurés ; voir `docs/ACTIVATION.md` pour les vérifications du premier compte réel et de sa sauvegarde privée. Avant une publication Netlify, autoriser son adresse HTTPS exacte dans Supabase.

L’atelier `/#/entrainement` regroupe 42 exercices interactifs sur onze chapitres. Les réponses sont conservées dans les sauvegardes.

Le diagnostic `/#/diagnostic` et le parcours `/#/parcours` constituent la première étape d’amélioration scolaire. Voir `docs/EVOLUTIONS.md`.

L’accueil propose aussi un guide de démarrage avec des liens vers les cours, le diagnostic, les exercices et la sauvegarde. Les prochaines améliorations sont suivies dans [la checklist](docs/CHECKLIST-AMELIORATIONS.md).

## Fonctionnement

- Navigation React, recherche universelle `Cmd/Ctrl + K`, menu rétractable `Cmd/Ctrl + B`.
- Dashboard personnalisable, événements et statistiques issus de l’activité locale.
- Cours récupérés et compléments, lecteur, notes, passages conservés, favoris, audio, impression/PDF, quiz et flashcards.
- QCM corrigés, modes adaptatif, erreurs, examen et chronométré ; répétition espacée SM-2.
- Galerie de cartes SVG et éditeur de graphes React Flow ; outils de génération documentaire.
- Intelligence en trois colonnes, import documentaire, recherche avec passages sources, conversations locales, WebLLM optionnel dans un worker.
- Studio de supports, cahiers Canvas, agenda, emploi du temps, import/export ICS, concentration et progression.
- Simulations 2D/3D et jeux locaux. Le détail exact de couverture est dans `docs/LIMITATIONS.md`.
- Outils PDF locaux, atelier JavaScript isolé et Python optionnel via Pyodide.
- Thèmes clair/sombre/automatique, stockage IndexedDB, sauvegarde JSON incluant les fichiers.

## Données et hors connexion

Les données appartiennent au stockage du navigateur pour cette adresse. Un autre navigateur, une autre adresse de site ou un autre appareil ne partage pas ce stockage. **Exporter régulièrement depuis Paramètres → Exporter tout**, puis restaurer le fichier sur l’autre appareil si nécessaire.

L’import accepte les sauvegardes STUDYX au format versionné reconnu ; il ne prétend pas migrer toutes les bases SQL des anciennes versions Next.js. Les ZIP fournis ne contiennent pas les comptes et données de leurs anciens serveurs.

Le Service Worker conserve le socle et les modules visités. Paramètres → Hors connexion permet de télécharger les autres modules. Les poids IA ne sont jamais préchargés. La persistance des modèles dépend de WebLLM et du navigateur. Python et les langues OCR peuvent nécessiter une connexion malgré le cache de l’application.

## Architecture

- `src/app/` : coquille React, navigation et dashboard.
- `src/features/` : lecteur, intelligence, cartes, Studio, modèles, PDF, sciences, arcade et réglages.
- `src/legacy/` : moteurs pédagogiques, stockage et vues récupérées, isolés derrière le pont SPA. Ce code reste maintenu et fait partie du projet ; ce n’est pas une iframe ou un site externe.
- `src/workers/` : inférence WebLLM et Python.
- `src/styles/` : design system et styles des outils hérités.
- `public/` : manifeste, icônes et rapport de contenu.
- `scripts/` : rapport de couverture, préparation du Service Worker.
- `tests/` : vérifications du contenu, moteurs et parcours navigateur.
- `docs/` : audit des archives, rapport de contenu, tests, licences et limitations.

Le détail de l’ancien contenu a été conservé avec des identifiants stables. Les données ne sont pas fusionnées automatiquement en ligne ; le compte permet une sauvegarde et une restauration volontaires après configuration. Aucun abonnement ni achat dans l’application.

## Limites à lire avant usage

Cette version est une application utilisable, mais **ne satisfait pas l’intégralité du cahier des charges Ultimate**. Les cours ne représentent pas 8 à 10 pages chacun ; le volume de 43 000 QCM et l’ensemble des 20 jeux ne sont pas atteints. Aucune validation pédagogique exhaustive par un enseignant ni validation sur un iPad physique n’est revendiquée. Voir `docs/CONTENUS.md`, `docs/TESTS.md` et `docs/LIMITATIONS.md`.

## Tests navigateur reproductibles

Démarrer `npm run dev`, puis dans un autre terminal : `npm run test:browser` et `npm run test:documents`. Pour une autre adresse, définir `STUDYX_TEST_URL`. Chrome est utilisé sur macOS ; définir `CHROME_PATH` pour une autre installation. Pour le mode hors connexion, lancer `npm run build`, puis `npm run preview -- --port 4173` et `npm run test:pwa`. Les tests ouvrent un profil temporaire isolé et ne modifient pas les données de ton navigateur habituel.
