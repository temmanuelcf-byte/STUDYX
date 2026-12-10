# Connecteur PRONOTE local de STUDYX

Service facultatif en lecture seule. L’import ICS fonctionne aussi sans le
connecteur. Sur Mac, une connexion scolaire ouverte depuis un compte STUDYX
peut conserver un jeton d’appareil PRONOTE dans le Trousseau macOS. Le service
vérifie le compte STUDYX avant d’accéder à la liaison correspondante. Les mots de
passe, QR codes et codes de sécurité sont utilisés pendant la connexion.
Le jeton d’appareil reste dans le Trousseau de ce Mac.

Les clients ouverts sont en mémoire. Le service nettoie les sessions inactives
après une heure pour un invité ou douze heures pour un compte STUDYX. La
fermeture du service efface ces sessions de sa mémoire. Si une liaison est
enregistrée dans le Trousseau, une ouverture ultérieure peut créer une nouvelle
session à partir du jeton d’appareil. « Déconnecter » dans la page PRONOTE
supprime la liaison. Une déconnexion de STUDYX conserve le jeton dans le
Trousseau pour le retour au même compte.

## Installation gratuite

Python 3.11 ou plus récent avec OpenSSL est recommandé. Le Python système 3.9
du Mac a passé les tests mais sa version LibreSSL est signalée non prise en
charge par urllib3. Sur ce Mac, `/opt/homebrew/bin/python3` est disponible.

```sh
cd backend
python3 -m venv .venv
.venv/bin/python -m pip install -r requirements-dev.txt
.venv/bin/python -m studyx_pronote.main
```

Le lanceur écoute **uniquement `127.0.0.1:8765`**, sans journaux d’accès ni
documentation API exposée. Un seul processus/worker évite les reprises et les
rotations de jeton concurrentes. Le proxy Vite transmet `/api/pronote` au
connecteur. Les origines locales autorisées sont listées dans `main.py`. Utilise
`http://127.0.0.1:5177` avec le lanceur fourni. Le service vérifie aussi l’en-tête
Host.

Le backend vérifie le jeton STUDYX auprès du même projet Supabase que le
frontend. Il lit les paramètres publics dans `src/account/project.json` ou dans
les variables `VITE_SUPABASE_URL` et `VITE_SUPABASE_PUBLISHABLE_KEY` exportées
dans son environnement. Il a uniquement besoin de la clé publique. macOS
peut demander de déverrouiller le Trousseau ou d’autoriser son utilisation.
Après la mise à jour depuis l’ancien service, reconnecte une fois PRONOTE.
L’ancienne session n’existait qu’en mémoire.

La [liste de configuration](../docs/PRONOTE-CONFIGURATION.md) décrit le
parcours sur le Mac, les vérifications à faire et les préparatifs de publication.

```sh
.venv/bin/python -m pytest -q
.venv/bin/python scripts/smoke_demo.py
```

Le second script accède réellement à la démonstration publique et affiche
uniquement des compteurs. Il ne crée aucune donnée, ne marque aucun devoir
comme fait et ne contacte aucun compte de l’établissement. Aucun test réseau
n’est lancé implicitement par pytest.

## Démonstration, puis établissement

La version figée est `pronotepy 2.15.7` (MIT). Le projet annonce être en
maintenance : compatibilité et corrections, sans promesse de nouvelles fonctions.
Il s’agit d’un connecteur communautaire, pas d’une API officielle d’INDEX ÉDUCATION.

Le mode démonstration utilise seulement les identifiants publics documentés :
`demonstration` / `pronotevs` sur `https://demo.index-education.net/pronote/eleve.html`.
La démo fonctionne avec le service réel ; aucune fixture n’est substituée en
cas de panne.

Pour l’établissement, générer un QR code depuis **son propre espace élève** du
lycée Samuel RAAPOTO, choisir son code de confirmation à 4 chiffres et les
transmettre une seule fois au connecteur depuis les paramètres STUDYX. Un QR
contient un secret : le traiter comme un moyen de connexion, pas comme un lien
public. Les champs sont transitoires. L’éventuel second facteur PRONOTE reste
obligatoire (`skip_2fa=False`). Si la liaison est active, le service conserve
le jeton mobile et renouvelle sa valeur lorsqu’elle change. Si PRONOTE refuse
la reprise ou demande une nouvelle vérification, une nouvelle connexion est
requise. Les comptes ENT utilisent le parcours de connexion prévu par leur
établissement.

Seuls les deux hôtes officiels démo/établissement sont autorisés. L’espace
doit être `eleve.html` ou `mobile.eleve.html` ; HTTPS/443, sans userinfo ni
fragment. Tous les appels suivants et rafraîchissements sont protégés par le
transport allowlisté : pas de redirection, pas de changement d’hôte, TLS vérifié,
timeout connexion 5 s / lecture 20 s, pas de proxy d’environnement.
Les pièces jointes, messages, adresses, profils et données des autres élèves ne
sont ni téléchargés ni projetés dans le dashboard.

## Contrat frontend

Préfixe : `/api/pronote`. Chaque requête porte :

- `X-STUDYX-Workspace: guest` ou l’ID local du compte STUDYX.
- `Authorization: Bearer …` pour les comptes STUDYX. Le backend vérifie le
  jeton auprès de Supabase et exige que l’identité corresponde au compte.
- Une origine explicitement autorisée. Pour un GET même origine sans `Origin`,
  un `Referer` autorisé et `Sec-Fetch-Site: same-origin` sont exigés.
- `credentials: 'same-origin'` pour le cookie HttpOnly et SameSite=Strict
  de l’espace invité.
- Pour les POST, `X-STUDYX-CSRF` reçu par GET `/status` et JSON Content-Type.

Le compte vérifié détermine la session et l’entrée du Trousseau. Les invités
et la démonstration utilisent une session temporaire. Pour une reprise, le
frontend lit d’abord le statut, puis appelle `/resume` avec le nonce CSRF.
En cas de reprise possible, le backend conserve la valeur rafraîchie du jeton.
En cas de révocation ou de nouvelle vérification demandée par PRONOTE,
l’interface indique qu’il faut se reconnecter.

| Méthode | Route | Corps | Réponse |
|---|---|---|---|
| GET | `/status` | — | Status |
| POST | `/connect/demo` | `{}` | Status, sans synchronisation implicite |
| POST | `/connect/qr` | `{qrCode: objet ou JSON, pin: '1234', accountPin?: '…'}` | Status |
| POST | `/resume` | `{}` | Status après reprise de la liaison |
| POST | `/sync` | `{start?: 'YYYY-MM-DD', end?: 'YYYY-MM-DD'}` | Snapshot |
| POST | `/disconnect` | `{}` | `{disconnected: true}` |

Status : `{connected, mode, instance, accountKey, timezone, csrfToken, lastSync,
expiresAt, minimumSyncSeconds: 300, retryAfterSeconds, linked, linkState}`.

`linkState` indique si la connexion est active dans le Trousseau (`active`),
à reprendre (`remembered`), temporaire (`temporary`), bloquée à cause du
Trousseau (`unavailable`) ou à relier à nouveau (`reconnect`).

Une synchronisation toutes les 5 minutes au plus, y compris après une erreur,
et 5 essais de connexion par tranche de 15 minutes au maximum pour tout le
processus. L’automatisation appartient au frontend : visible/en ligne et
désactivable, sans minuterie de maintien de session sur le serveur.
Les erreurs sont contrôlées : `{error: {code, message, retryAfterSeconds?}}`.
Le délai est aussi dans `Retry-After` pour HTTP 429. Le frontend doit conserver
son cache en cas d’erreur. Les erreurs Pydantic ne réaffichent jamais les entrées.
Les exceptions distantes et les traces ne sont jamais renvoyées ni journalisées.

Le Snapshot v1 contient :

```text
schema, source='pronote', mode, instance, accountKey,
timezone='Pacific/Tahiti', sourceTimezone, syncedAt, window{start,end},
periods[{id,name,start,end}],
lessons[{id,subject,start,end,room,teacher,canceled,status,groups,sourceCycle:null}],
homework[{id,subject,date,description,done}],
grades[{id,subject,date,title,value,valueLabel,outOf,coefficient,periodId,isBonus,isOptional}],
evaluations[{id,subject,date,title,description,coefficient,periodId,
              acquisitions[{name,level,value}]}],
warnings[{code,message}], changes{newHomeworkIds,newGradeIds}
```

Les dates de devoir/note/période sont des jours scolaires et gardent leur date.
Les horaires de cours de l’établissement sont interprétés en `Pacific/Tahiti`.
Les horaires de la démo sont interprétés en `Europe/Paris`, puis convertis à
Tahiti (le jour affiché peut donc différer). La fenêtre couvre au maximum 63
jours ; défaut : aujourd’hui à Tahiti −7 jours jusqu’à +35 jours. Les notes et
évaluations couvrent toutes les périodes accessibles, pas seulement la fenêtre.

Les libellés de périodes et groupes proviennent de PRONOTE. Une période
« Trimestre 1 » n’est pas un cycle Q1, et la parité ISO n’est pas une preuve de
Q1/Q2. Le connecteur ne déduit donc aucun Q1/Q2 et conserve `sourceCycle:null`.
Le calendrier Q1/Q2 manuel existant de STUDYX reste indépendant.

Les identifiants internes PRONOTE changent d’une session à l’autre selon sa
documentation. Les ID projetés sont des empreintes sémantiques stables ; aucune
clé secrète n’y entre. Les doublons exacts sont éliminés. Deux évaluations
strictement identiques le même jour ne sont pas distinguables. Une note dont la
valeur est corrigée peut changer d’empreinte : remplacer les notes importées du
même namespace/périodes à partir du snapshot courant, sans effacer les notes
manuelles. `changes` est une aide par session, le frontend doit faire son propre
rapprochement durable. `accountKey` est un pseudonyme instance+nom+classe, et
change en cas de changement de classe.

## Netlify et publication

Netlify sert le frontend statique et la PWA. Pour la synchronisation PRONOTE
depuis Internet, il faut héberger un service distinct, avec un proxy HTTPS de
même origine, un coffre serveur, des cookies Secure et des contrôles adaptés
aux comptes multiples. Le Trousseau utilisé ici appartient au Mac local.
Avant une ouverture publique, vérifier les autorisations auprès de
l’établissement et du fournisseur. La [fiche PRONOTE](../docs/PRONOTE-AUTORISATIONS.md)
décrit les points à vérifier.

Sources officielles consultées le 6 décembre 2026 :

- https://github.com/bain3/pronotepy
- https://pronotepy.readthedocs.io/en/stable/quickstart.html
- https://pronotepy.readthedocs.io/en/stable/api/clients.html
- https://pronotepy.readthedocs.io/en/stable/api/data.html

## Vérifications effectuées

- Test réel en lecture seule de la démo : **réussi**, 8 périodes, 38 cours,
  2 devoirs, 104 notes, 68 évaluations sur la fenêtre de 14 jours à partir du
  début d’année scolaire de la démo ; aucune alerte métier. Ces compteurs
  décrivent cette exécution, pas une quantité garantie.
- Tests mock API/unitaires : cookies, CSRF, origines, Host, isolation des
  workspaces, expiration/déconnexion, cadence, QR sans fuite d’entrée,
  allowlist/redirections, normalisation Unicode/nombres et fuseau Tahiti.
- QR réel de l’établissement, second facteur réel, continuité de session
  longue et réseau coupé/rétabli : **à valider avec le compte autorisé de
  l’utilisateur**, sans contourner les protections de PRONOTE.

## Connexion sans QR
Le formulaire utilise `POST /api/pronote/connect/password` avec
`{username, password, accountPin?}` pour l’instance élève du lycée. Après
l’authentification et les vérifications demandées, le connecteur tente
d’obtenir un jeton mobile depuis la session ouverte. Il applique le parcours
mobile de PRONOTE et conserve uniquement le jeton associé au compte STUDYX.
Si l’instance refuse cet enregistrement, la connexion ouverte reste
temporaire. Le QR créé depuis l’espace PRONOTE peut alors servir à relier le
compte. L’interface indique ensuite si le Trousseau a accepté la liaison.

Validation : connexion réelle par mot de passe à la démo officielle, 38 cours/2 devoirs/104 notes/68 évaluations ; 25 tests backend réussis. Compte lycée réel à valider.

La synchronisation automatique est active par défaut et après une connexion réussie ; elle reste désactivable dans STUDYX. Les délais plus longs imposés par PRONOTE sont respectés. L’application fermée, masquée ou hors ligne ne synchronise pas.
