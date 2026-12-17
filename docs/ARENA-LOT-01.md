# STUDYX V2 — Lot intégré 01

Cette branche s’appuie sur le commit STUDYX `2d5c185`. Elle ajoute des contenus aux interfaces de STUDYX et réutilise le stockage de l’espace actif. Aucun script de migration de données n’est nécessaire.

| Écran | Utilisation |
| --- | --- |
| `/#/laboratoires/maths` | Cinq expériences avec paramètres, visualisations, corrections et export CSV. Accès depuis la rubrique Laboratoires et l’atelier d’exercices. |
| `/#/entrainement?lesson=math-09` | Début du lot de 50 exercices répartis sur quatre chapitres. Les réponses et les indices consultés sont conservés dans le parcours existant. |
| `/#/cartes` | 50 nouvelles cartes réparties entre mathématiques, physique-chimie, français, histoire-géographie, SNT, SES et EMC. Les 256 cartes d’origine restent accessibles. |
| `/#/sessions/SX2-MATH-01` | Séance de vecteurs issue de la bibliothèque existante de 100 séances. |
| `/#/memoire` | Paquet existant de 100 flashcards et révisions FSRS. |

Chaque nouvelle carte contient trois branches originales et un lien vers son cours. La recherche et les fiches de chapitre dans Brain affichent ces ressources à partir du catalogue partagé. La granularité de Mastery demeure celle du chapitre pour ces exercices.

## Contrôles

- `npm test` a exécuté 212 tests avec succès, y compris les décomptes, les liens de catalogue et la correction des nouvelles questions.
- `npm run build` a réussi. Le build conserve ses avertissements sur le découpage des modules et le parseur tiers JSXGraph déjà présent.
- Le scénario `tests/arena-lot-01-browser.mjs` a vérifié sur Chromium les cinq laboratoires en largeur mobile, le clavier, l’export CSV, la réponse et les indices restaurés, l’ouverture d’une carte et le rechargement du laboratoire sans réseau.
- Les neuf scénarios navigateur de l’atelier existant ont réussi.
- Les tests sur appareils Apple et une revue éditoriale externe restent à réaliser. Le contrôle automatique des cartes recherche les collisions d’identifiant et de titre. Une revue de proximité pédagogique reste utile si un nouveau lot propose d’autres cartes sur les mêmes chapitres.
- La suite de livraison générale a réussi les contrôles PWA, validation locale et accessibilité. Le contrôle d’inscription en serveur de développement échoue avec une erreur d’initialisation React reproduite sur le commit de base, après avoir permis à Vite d’écrire son cache sur Linux.
