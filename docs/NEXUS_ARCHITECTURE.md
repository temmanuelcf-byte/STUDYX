# Architecture de Nexus

Le projet existant utilise React 19, TypeScript, Vite et HashRouter. Le serveur statique peut servir une URL du type `/#/nexus/explore`. Les routes publiques, l’authentification, les providers PRONOTE et les rappels restent dans le point d’entrée actuel.

`NexusShell.tsx` fournit la navigation, la barre supérieure, le Dock, le lanceur et les onglets. `NexusPages.tsx` fournit l’accueil, les espaces et les réglages. Le répartiteur existant continue de sélectionner les modules, y compris les écrans historiques. Les modules React lourds restent chargés à la demande.

`prefs.nexus` contient un document versionné dans le store IndexedDB du profil. `readNexus` valide les routes, les valeurs, les listes et les longueurs. La valeur absente déclenche les réglages initiaux. Les données scolaires continuent d’utiliser leurs magasins existants. Une nouvelle version de schéma devra définir explicitement la conversion des préférences en amont de cette validation.
