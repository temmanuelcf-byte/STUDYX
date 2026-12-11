# Utiliser la version intégrée

Sur ce Mac, ouvrir STUDYX avec le lanceur habituel : `School/Ouvrir STUDYX.command`. Les douze outils figurent dans « Tous mes espaces ». La version active est dans `~/Library/Caches/STUDYX/working`.

Le ZIP « projet » contient le code et la documentation, sans identifiants privés, sans données du navigateur et sans dépendances installées. Après extraction dans un dossier local : installer Node 22.13 ou plus récent, exécuter `npm ci`, puis `npm run dev -- --port 5177`. Les comptes en ligne nécessitent les réglages habituels du projet ; la configuration d’exemple ne contient aucun secret. Le backend PRONOTE se configure séparément selon `backend/README.md`. Ne pas lancer le service STUDYX Sync.

Le ZIP « Netlify » contient uniquement le frontend compilé. Son extraction fournit `index.html` à la racine. Aucun déploiement public n’a été effectué. Le backend PRONOTE local n’est pas hébergé par ce ZIP ; sa publication nécessite sa propre configuration et les autorisations décrites dans la documentation existante.

Les PDF, les cours personnels, les enregistrements et les sauvegardes locales restent dans la base privée du navigateur : utiliser « Sauvegardes » → export complet avant de changer d’appareil. Les ZIP du projet ne contiennent pas ces données privées.
