# Vérification de l’intégration Arena — 9 décembre 2026

Tous les navigateurs de test utilisent des espaces isolés et des données synthétiques. Aucun compte scolaire réel ni document privé n’est utilisé.

| Contrôle | Résultat |
|---|---|
| Tests unitaires existants | 138 réussis, aucun échec |
| TypeScript et compilation de production | Réussis ; PWA reconstruite |
| Validation de livraison complète | PWA, restauration, accessibilité des anciennes pages et contrats des comptes réussis ; aucun compte distant utilisé |
| Douze pages Arena | Ouverture et navigation vérifiées |
| Chaîne Math → erreur → maîtrise → recherche/chronologie | Vérifiée avec résultat réellement enregistré |
| Interopérabilité avec le cahier d’erreurs et le suivi existants | Vérifiée ; absence de doublons lors du rejeu |
| Sauvegarde, restauration et isolation | Vérifiées, y compris audio, échec de sauvegarde et refus d’écriture depuis un ancien espace |
| Devoirs et projets | Agenda commun et identifiants de tâches sans doublons |
| Boutons principaux | Calcul, graphique, exercice de langue, création de projet, plan oral, quiz Atlas et commande universelle vérifiés |
| Responsive | 390, 768, 1024 et 1440 px, onze pages, aucun débordement horizontal |
| Accessibilité Arena | Six pages, thèmes clair/sombre, aucune violation automatique détectée par axe-core |
| Production hors connexion | Sept espaces rechargés après mise en cache |
| Python réel | Calcul, entrées préparées, erreur détectée, interruption d’une boucle infinie |
| Isolation du code Python | Origine opaque ; accès à IndexedDB privé refusé pendant le test |
| Exercices SNT en production | Assertions valides/invalides ; faux marqueur de réussite refusé |
| Éditeur de code et 3D | Contenu conservé après rechargement ; solide 3D rendu |
| Bibliothèque existante | Classement et dossiers persistants, notes et progression conservées |
| Exercices existants | Parcours de correction et persistance réussis |
| Planning existant | Fiches au clic/clavier, notes persistantes et dix formats/thèmes vérifiés |

La vérification automatisée ne remplace pas un test sur Safari et sur appareils Apple physiques. Microphone, reconnaissance vocale, Apple Pencil et installation réelle iOS ne sont pas certifiés par ces essais. Le runtime Python requiert Internet au premier chargement explicite ; sa disponibilité ultérieure dépend du cache du navigateur. Les modèles IA existants restent optionnels et ne sont pas téléchargés automatiquement.

Le build signale certains fichiers volumineux (moteurs existants et outils chargés à la demande). Cette alerte n’a pas été masquée par une augmentation du seuil. La publication publique et les conditions de fonctionnement du backend PRONOTE restent distinctes de cette validation locale.
