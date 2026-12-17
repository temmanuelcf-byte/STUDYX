# Contributions Arena à STUDYX V2

Les six agents travaillent hors du dépôt. Chaque ZIP est renseigné dans ce tableau à sa réception. Les trois branches GitHub ci-dessous sont intégrées sur la branche locale `arena-integration`.

| Agent | Cible annoncée | Clé de contribution | Point d’intégration prévu | État |
|---|---|---|---|---|
| 1 | 30 laboratoires | `lab` | `features/Science` et liaison depuis les séances | En cours chez l’agent |
| 2 | 1 000 cartes | `mind-map` | Catalogue existant, lecteur de cartes et liens Brain | En cours chez l’agent |
| 3 | 1 000 exercices | `exercise` | Banque de questions, corrigés, saisie des tentatives | En cours chez l’agent |
| 4 | Notes et Apple Pencil | `notes` | Cahiers, IndexedDB de l’espace courant et blobs | En cours chez l’agent |
| 5 | Calcul, graphes et géométrie | `math` | `arena/modules/math`, Math.js et JSXGraph | En cours chez l’agent |
| 6 | 100 séances | `session` | Lecteur de séance, références aux exercices et laboratoires | Intégré localement depuis GitHub |

Le projet hôte avance sur navigation, tokens et modèle commun. Les objectifs annoncés ne comptent que les objets acceptés après revue. Un lot partiel peut être validé sans attendre le quota final.

## Contrat V1

Fournir un `manifest.json` compatible avec [arena-contract.ts](../src/integration/arena-contract.ts), les sources éventuelles et une note de vérification. Un manifeste contient une seule famille. Les identifiants utilisent `arena:<famille>:<slug-stable>`. Les liens vers un cours utilisent le vrai `lessonId` du catalogue et le `subjectId` qui lui correspond. Pour les preuves d’apprentissage, utiliser `lesson:<lessonId>` ou faire valider le rapprochement avec une notion Arena existante. Les fichiers de composants sont déclarés dans `components` avec un chemin relatif au lot et une extension `.tsx`. Le projet décide ensuite du composant importé, de ses props et de sa route.

Exemple de livraison d’un exercice sans dépendance :

```json
{
  "formatVersion": 1,
  "lotId": "exercices-vecteurs-01",
  "contribution": "exercise",
  "dependencies": [],
  "components": [],
  "entries": [
    {
      "kind": "exercise",
      "id": "arena:exercise:exemple-calcul",
      "title": "Somme",
      "subjectId": "math",
      "lessonId": "math-01",
      "conceptIds": ["lesson:math-01"],
      "format": "calcul",
      "prompt": "Calculer 3 + 7.",
      "answer": "10",
      "solution": ["On ajoute sept unités à trois unités."],
      "hints": [],
      "difficulty": 1
    }
  ]
}
```

Le contrat décrit du contenu statique. Le stockage de notes et de progression passe par des ports injectés par STUDYX. Les tentatives et résultats sont centralisés dans les services existants. Une séance sauvegarde sa position et référence les tentatives. Elle ne stocke pas une seconde copie des preuves de Mastery. Les intégrations créent des adaptateurs vers les types existants selon la famille et traitent le passage d’un ancien format comme une migration versionnée.

## Réception et validation

1. **Réception.** Noter le lot, la date, l’agent, l’empreinte SHA‑256 du ZIP et le nombre annoncé. Lister les entrées avant extraction. Vérifier les tailles, les chemins absolus ou sortant du dossier, les liens, les doublons de noms et les archives imbriquées. Extraire seulement dans un dossier de revue sous `incoming/<lot>/`.
2. **Contrôle statique.** Depuis la racine, lancer `npm run arena:check-deliveries -- incoming/<lot>/manifest.json`. Passer plusieurs chemins lors d’un contrôle croisé. La commande lit les manifestes, vérifie les types essentiels, les collisions d’ID, la correspondance cours/matière, les chemins de composants et les références séance/exercice/lab déclarées. Une référence vers un autre lot requiert son manifeste dans le contrôle. Ce résultat ne vaut pas validation du code.
3. **Sécurité et dépendances.** Lire source, imports, configurations et licences avant tout lancement. Examiner les appels réseau, l’HTML non nettoyé, les permissions, le stockage, l’exécution dynamique et les scripts d’installation. Examiner les dépendances et leurs versions transitives dans un environnement isolé sans secrets ni données scolaires. Aucun fournisseur payant obligatoire. Vérifier l’usage hors ligne, l’origine des médias et la compatibilité des licences.
4. **Déduplication.** Vérifier les identifiants et les alertes sur les titres ou énoncés. Comparer les cartes par chapitre, branches, exemples et niveau. Comparer les exercices par méthode, paramètres, structure et réponse, en conservant le sens des signes mathématiques. Comparer les séances par objectifs, chemin des étapes et durée. Pour le code, comparer avec les modules déjà en place, identifier le composant qui reste la référence et éviter les routeurs ou bases concurrents. Un doublon sémantique ou un remplacement d’ID exige une revue humaine.
5. **Revue pédagogique et technique.** Contrôler les sources, unités et cas limites des labos. Recalculer les exercices et les sorties Math. Vérifier les liens et sources des cartes. Pour Notes, contrôler pression, entrée tactile simultanée, clavier, annulation et restauration, puis réaliser un essai sur iPad réel. Pour les séances, vérifier les ressources, la reprise, et le rapprochement des tentatives. Exécuter les tests ciblés du projet sur des données de test.
6. **Promotion.** Créer une branche de revue par lot, intégrer seulement les fichiers approuvés dans `src/`, conserver la licence et consigner le rapprochement des identifiants. Protéger les anciennes sauvegardes par un test de lecture, réexport et restauration en cas de changement de stockage. La publication Sites vient après la revue de la version intégrée.

## Journal des réceptions

| Lot | Agent | Empreinte ZIP | Reçus / retenus | Écarts et tests | Commit |
|---|---|---|---|---|---|
| Séances de seconde | 6 | Branche GitHub | 100 / 100 | Dix séances indiquées comme relues dans la livraison | `3b59c68` |
| Mémoire (hors des six lots annoncés) | — | Branche GitHub | 100 / 100 | FSRS, historique ajouté aux espaces existants | `7cc3bc8` |
| Studio visuel (hors des six lots annoncés) | — | Branche GitHub | 1 module / 1 | Stockage dans la sauvegarde STUDYX, route distincte | `f54d5d9` |

États à renseigner : reçu, en revue, corrections demandées, accepté, intégré.
