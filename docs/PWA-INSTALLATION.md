# STUDYX — PWA

Le bouton « Installer STUDYX » est disponible dans la barre supérieure et dans Paramètres → Hors connexion. Il transmet la demande native lorsque le navigateur la propose ; sinon il affiche les instructions. Sur iPhone/iPad, ouvrir le site dans Safari, puis Partager → Sur l’écran d’accueil. Le site doit être servi en HTTPS (ou sur localhost pour les tests).

Après une première ouverture, Paramètres → Hors connexion permet de préparer les modules souhaités. Les modules non préparés peuvent encore demander Internet. Les PDF importés restent dans IndexedDB sur cet appareil ; les liens de manuels, les comptes, la sauvegarde distante et les téléchargements de modèles demandent une connexion. Exporter les données avant d’effacer celles du navigateur.

Le cache utilise une liste des fichiers de la compilation. Il ignore les API, les requêtes authentifiées, les URL avec paramètres, les requêtes partielles et les autres domaines. La version dépend du contenu des ressources. L’ancienne version reste active jusqu’à l’acceptation de la mise à jour existante dans l’application.

Déploiement : déposer le contenu de dist, ou le ZIP Netlify fourni, sur Netlify. Conserver la même adresse pour préserver l’origine des données locales. Une ouverture d’index.html directement depuis le disque n’installe pas une PWA.

Références officielles : https://web.dev/learn/pwa/installation et https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps/How_to/Trigger_install_prompt

## Vérifications du 4 décembre

- 6/6 tests PWA sur Chrome ordinateur réussis, sans pageerror : manifeste/icônes, contrôle par service worker, préparation de tous les modules, cours et notes hors connexion, exercices et réponses hors connexion, sauvegarde/restauration par fichier.
- 2/2 tests ciblés du générateur et des exclusions de cache réussis.
- Interface d’installation vérifiée avec événements simulés : aide, Échap, annulation, état installé. Installation système réelle et appareils physiques non testés.
- Correction vérifiée : les réponses statiques du serveur avec Vary ne bloquent plus la lecture hors connexion.
