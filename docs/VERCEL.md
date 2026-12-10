# Vercel Services

Configuration confirmée : app public à / ; backend public à /api/pronote et /api/pronote/(.*), avant le catch-all. Aucun binding : le frontend Vite statique appelle les routes relatives depuis le navigateur, aucun service ne fait un appel serveur vers un autre service. Le préfixe PRONOTE est conservé.

Le point d’entrée backend/vercel_app.py impose un compte STUDYX, des cookies HTTPS et des domaines exacts. VERCEL_URL et VERCEL_PROJECT_PRODUCTION_URL sont détectés. Ajouter les domaines personnalisés dans STUDYX_PUBLIC_ORIGINS, origines HTTPS séparées par des virgules. Configurer côté backend VITE_SUPABASE_URL et VITE_SUPABASE_PUBLISHABLE_KEY (valeurs publiques) pour vérifier les comptes si le fichier frontend project.json n’est pas inclus dans le service Python. Ne pas fournir de clé service-role.

Limitation : sessions et limites de requêtes en mémoire par instance. Le Trousseau Mac est réservé au service local ; le service Vercel ne mémorise pas durablement la liaison PRONOTE. Une connexion peut disparaître lors d’un changement d’instance. Un coffre serveur chiffré durable et une gestion partagée des sessions restent nécessaires avant de promettre une synchronisation persistante en ligne. Le service Mac conserve son fonctionnement actuel. Google Drive Sync reste désactivé.

Tests : pytest dans backend, npm run build, puis vercel dev --local. Les tests Python ne prouvent pas le fonctionnement sur Vercel. Vérifier les autorisations PRONOTE avant publication effective. Aucun déploiement réel n’a été effectué par l’ajout de cette configuration.

Documentation : https://vercel.com/docs/services (Beta).
