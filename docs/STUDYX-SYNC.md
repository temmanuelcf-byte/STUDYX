# STUDYX Sync — guide local et état réel

Source active : `/Users/Thibault/Library/Caches/STUDYX/working`.
Application : http://127.0.0.1:5177/#/sync . Serveur privé : 127.0.0.1:8766, ajouté au lanceur « Ouvrir STUDYX.command ». Le backend PRONOTE sur 8765 reste distinct.

## Configuration Google, depuis le début

1. Ouvrir https://console.cloud.google.com/ avec le compte qui contient GoodNotes.
2. Créer et sélectionner un projet `STUDYX Sync`.
3. API et services → Bibliothèque → Google Drive API → Activer.
4. Google Auth Platform → Premiers pas / Branding : nom `STUDYX Sync`, adresse de contact.
5. Audience : Externe, mode Test, ajouter sa propre adresse dans Utilisateurs tests.
6. Accès aux données : ajouter uniquement `https://www.googleapis.com/auth/drive.readonly`.
7. Clients → Créer un client → Application Web. Ajouter dans **URI de redirection autorisés**, et non dans les origines JavaScript :
   `http://127.0.0.1:8766/api/studyx-sync/oauth/callback`
8. Créer et télécharger le JSON. Ne jamais coller son contenu dans le site, le chat ou le code frontend.
9. Ouvrir `/Users/Thibault/Documents/ChatGPT/School/Configurer Google pour STUDYX.command`, sélectionner ce fichier. Le script vérifie le type Web et l’URI, puis installe une copie privée en mode 0600 dans `~/Library/Application Support/STUDYX Sync/google-oauth-client.json`.
10. Ouvrir STUDYX Sync et cliquer « Connecter Google en lecture seule ». L’autorisation se déroule sur Google, puis revient automatiquement dans STUDYX.

Rester sur le Standard Tier gratuit, sans activer de facturation ni s’inscrire au Scaled Tier. L’application n’active aucun produit payant. Les quotas Google restent applicables et les erreurs de limitation sont gérées. En mode Test, les jetons Google associés aux scopes Drive peuvent expirer et nécessiter une nouvelle autorisation. Les politiques d’un compte scolaire peuvent aussi imposer l’accord de son administrateur ; elles ne sont pas contournées.

## Périmètre et sécurité

- Racine fixée côté serveur : `1NnFlHEOoINNyxFHGW4IQOGGqS2ZRAn-2` (GoodNotes).
- Inventaire réel vérifié par le connecteur Drive : **107 PDF**, répartis dans les matières et sous-dossiers de chapitres/exercices. Aucun fichier ni permission Google modifiés.
- L’accès du connecteur Drive de cette conversation ne fournit pas à l’application ses propres autorisations OAuth. La connexion réelle de l’application attend l’installation du JSON et le consentement Google de l’utilisateur.
- OAuth Web avec PKCE S256, state aléatoire à usage unique, expiration de dix minutes et liaison au cookie local. Refus d’une portée différente de `drive.readonly`.
- Jetons d’accès/renouvellement uniquement dans le trousseau macOS via Security.framework. Test natif d’écriture/lecture/suppression réussi avec une valeur factice, retirée après le test.
- Le secret client reste dans le fichier serveur privé ; il n’est jamais transmis au frontend. Aucune autorisation Google dans IndexedDB, localStorage, les réponses de statut ou les journaux.
- Service lié uniquement à `127.0.0.1`, origine STUDYX 5177 vérifiée, cookie HttpOnly/SameSite=Lax, nonce CSRF pour les opérations POST, séparation des espaces STUDYX et validation des identifiants de fichiers.
- Scope Google à l’échelle de Drive en lecture seule ; le code ne parcourt que la racine configurée. Ne pas prétendre que Google restreint lui-même ce scope à un seul dossier.
- Aucune création, modification, suppression ou publication de fichier distant. « Supprimer les données importées » efface les copies privées du service et de cet espace navigateur, pas les originaux Google.

## Synchronisation

- Parcours récursif paginé `files.list`, y compris les sous-dossiers. Les raccourcis Drive ne sont pas suivis ; aucun n’était nécessaire pour retrouver les 107 PDF vérifiés.
- Détection par identifiant stable, checksum MD5 quand disponible, sinon version/date/taille. Un simple changement de classement ne force pas un téléchargement quand le contenu est identique.
- Limite de 100 Mo par PDF ; téléchargement par blocs dans un fichier temporaire privé, vérification d’en-tête et checksum puis remplacement atomique.
- Parcours incomplet, dossier inaccessible ou erreur réseau : le manifeste précédent reste conservé ; aucune suppression n’est déduite d’un échec de parcours.
- Échec isolé d’un téléchargement : conserver la version antérieure si elle existe et signaler l’erreur pour réessai.
- Un PDF absent du dossier est marqué archivé, sa copie précédente reste disponible. Aucun effacement automatique des annotations.
- Historique et progression : nombre de dossiers, PDF terminés, ajouts, modifications, archives et erreurs. Les requêtes API contenant des autorisations ne sont pas journalisées.
- Vérification automatique toutes les cinq minutes quand le service local fonctionne et que l’option est active. Les espaces enregistrés sont retrouvés au redémarrage. Les imports IndexedDB reprennent quand l’application est ouverte ; les fichiers déjà importés restent lisibles hors réseau.
- La page Sync permet la reconnexion, la synchronisation manuelle, le réessai des imports locaux, la désactivation automatique, la déconnexion et l’effacement des données importées.

## Bibliothèque, IA et révisions

- Copies serveur privées dans `~/Library/Application Support/STUDYX Sync/workspaces/<hash>/files/`, métadonnées atomiques privées et copies navigateur dans IndexedDB.
- Chemin Drive conservé intégralement et filtres de dossier/chapitre dans Sync. Matières identifiées depuis les dossiers ; les PDF de racine sans matière sont « À classer », sans attribuer arbitrairement une matière.
- Lors d’une mise à jour : identifiant de livre stable, notes, favoris, annotations et titres/matières personnalisés conservés. Si les pages changent, l’interface invite à vérifier la position des annotations.
- Extraction de la couche texte PDF.js, au maximum 500 pages et environ 250 000 caractères par fichier pour borner le traitement. Les limites sont signalées ; elles n’empêchent pas la lecture du PDF complet. Un extrait de 50 000 caractères est disponible pour les cartes.
- Sources indexées dans `ai.documents`, sélectionnables dans l’assistant. Le bouton d’un PDF dans Sync présélectionne la source dans l’assistant.
- Création de cartes depuis les définitions extraites et relues, avec la répétition espacée existante. Pas de génération automatique de connaissances inexistantes.
- Un PDF Goodnotes manuscrit peut ne pas avoir de couche texte. Le PDF reste consultable hors ligne ; il n’est pas annoncé comme reconnu ou exploitable par l’IA sans OCR. L’OCR massif des 107 PDF n’est pas activé implicitement.
- Déconnexion : copies conservées. Effacement explicite : livres et sources Drive retirés avec leurs copies et brouillons associés. Les autres livres, flashcards déjà validées et documents Studio restent conservés.

## Vérifications

- `backend/.venv/bin/python -m pytest backend/tests/test_studyx_sync.py -q` depuis la racine (ou `tests/test_studyx_sync.py` depuis backend) : OAuth/state/PKCE, CSRF/origine, séparation des espaces, renouvellement, déconnexion et simulation de 107 fichiers avec modifications/suppressions/parcours incomplet.
- `node --test tests/studyx-sync.test.mjs` : classement et plan incrémental.
- `node tests/studyx-sync-browser.mjs` : 107 PDF valides synthétiques, vrais décodage/indexation/stockage dans un navigateur isolé, 2 téléchargements additionnels pour un PDF modifié et un nouveau, conservation des notes/favoris/titre/matière, archive distante, absence de doublons, déconnexion, effacement isolé et trois tailles. L’API Google est simulée dans ce test.
- `node tests/studyx-sync-offline-browser.mjs` : PDF importé, lecture et notes dans la PWA préparée, conservation après rechargement sans réseau. API simulée au moment de l’import.
- `npm test` et `npm run build` : vérifications globales et construction PWA.

Les tests avec Google simulé ne prouvent pas le consentement OAuth réel du compte utilisateur. Tant que le client OAuth n’est pas installé, le statut réel indique `configured=false`, `connected=false`. Ne pas annoncer les 107 PDF personnels comme importés dans le navigateur avant cette dernière validation.

## Limites d’hébergement

Le frontend reste compatible avec Netlify, mais ce backend est actuellement un service **personnel local sur Mac**. Il n’est pas exposé au réseau et n’est pas un service OAuth public multiutilisateur. Déployer le frontend ne transporte ni le trousseau, ni le cache du Mac, ni ses autorisations vers Netlify ou un iPad. Les copies du navigateur ne se transfèrent pas automatiquement entre appareils. Une publication distante exige une architecture serveur authentifiée/HTTPS et une revue distincte.

## Sources officielles

- OAuth Web : https://developers.google.com/identity/protocols/oauth2/web-server
- Consentement et scopes : https://developers.google.com/workspace/guides/configure-oauth-consent
- Drive files.list : https://developers.google.com/workspace/drive/api/reference/rest/v3/files/list
- Téléchargements : https://developers.google.com/workspace/drive/api/guides/manage-downloads
- Quotas / Standard Tier : https://developers.google.com/workspace/drive/api/guides/quotas

## Résultat des vérifications locales avant connexion réelle

- 136 tests JavaScript réussis.
- 30 tests Python réussis (PRONOTE existant et STUDYX Sync). Une ancienne assertion attendait encore 15 minutes pour PRONOTE ; elle a été alignée sur le réglage existant de 5 minutes demandé précédemment, sans modifier le connecteur.
- Parcours navigateur avec 107 PDF synthétiques réussi ; parcours PWA hors connexion avec PDF et notes persistantes réussi.
- Compilation TypeScript/Vite/PWA réussie, avec les avertissements de taille des modules lourds existants.
- Statut réel du service au dernier contrôle : configuration OAuth absente, Google déconnecté, trousseau macOS disponible. L’installation du JSON et le consentement Google restent nécessaires pour importer les PDF personnels depuis cette nouvelle intégration.

## Connexion réelle et import des cours personnels

Le fichier OAuth choisi dans le sélecteur macOS a été installé dans le dossier privé du service. La copie téléchargée correspondante et la copie serveur ont été protégées en mode 0600. Aucun contenu d’identifiant n’a été affiché dans le chat. Le contrôle des ressources frontend construites n’y a trouvé ni secret client, ni jeton d’accès, ni jeton de renouvellement.

Le consentement Google en lecture seule a abouti dans l’espace connecté STUDYX. Premier transfert réel : 107 PDF sur 107, environ 404,8 Mio, aucune erreur de téléchargement. Les 107 copies privées du service ont été relues pour vérifier leur en-tête PDF et leur taille. Les checksums fournis par Google sont vérifiés pendant le téléchargement.

Un rapport local ne transmet au service que des compteurs de copies navigateur, de sources indexées et d’erreurs, sans contenu de cours ni jeton Google. Il est séparé par espace et protégé par le même cookie/nonce CSRF que les autres opérations. Ces compteurs servent à distinguer un transfert Google terminé d’un import IndexedDB encore en cours.

## Fonction arrêtée à la demande de l’utilisateur

STUDYX Sync est désactivé : service 8766 arrêté, démarrage automatique retiré du lanceur, option automatique coupée dans les manifestes privés et fournisseur frontend remplacé par une vue inactive. Aucune requête Sync n’est émise par cette vue (vérifié dans un navigateur isolé). Les PDF, données et autorisations déjà conservés n’ont pas été effacés. Toute réactivation nécessite une nouvelle demande explicite de l’utilisateur.
