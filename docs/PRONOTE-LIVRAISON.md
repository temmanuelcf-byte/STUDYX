# PRONOTE dans STUDYX

Connecteur local gratuit, lecture seule. Menu PRONOTE ou Paramètres > Configurer PRONOTE.

Démarrage : dans backend, exécuter `./run.sh` (installe les dépendances libres au premier démarrage). Dans le dossier du site, exécuter `npm install`, puis `npm run dev -- --port 5174`. Python 3.11+ recommandé. Ne partage jamais ton QR ou son code dans une conversation.

Tests : 82 tests Node, 23 tests Python, build production, contrôles existants de livraison, six parcours navigateur ICS/cache/suppression et responsive Chrome simulé. Pas de test sur iPhone physique ni Safari réel. Démonstration distante vérifiée ; accès QR réel au lycée à valider par l’utilisateur.

Le ZIP Netlify contient uniquement le frontend. Netlify ne lance pas ce backend Python. L’import ICS fonctionne sans backend. Le connecteur ne doit pas être rendu public tel quel : voir PRONOTE-AUTORISATIONS.md et backend/README.md.

Le planning manuel Q1/Q2 reste indépendant du calendrier daté importé. Le cache scolaire entre dans les exports de sauvegarde : les garder privés. Aucun secret PRONOTE dans IndexedDB. La déconnexion ferme la session en mémoire ; effacer les imports préserve les données manuelles.
