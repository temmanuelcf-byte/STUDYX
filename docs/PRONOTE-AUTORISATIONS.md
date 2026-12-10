# PRONOTE : compatibilité et autorisations

Vérification documentaire et publique : **6 décembre 2026**, fuseau de référence **Pacific/Tahiti**. Ce document distingue les capacités documentées, les observations publiques et les vérifications encore nécessaires. Il ne constitue pas un avis juridique.

## Vérification de l'établissement

La page publique [PRONOTE du lycée Samuel RAAPOTO](https://9840394f.index-education.net/pronote/) répond, affiche « Lycée Samuel RAAPOTO général » et annonce **PRONOTE 2026.2.9**. Aucune connexion au compte d'un élève, aucun QR code et aucune donnée scolaire privée n'ont été utilisés pour cette vérification. Le message d'incompatibilité du navigateur visible dans l'extraction de texte ne permet pas de conclure à une incompatibilité du connecteur.

**La disponibilité du site ne valide ni l'authentification QR ni la compatibilité fonctionnelle de pronotepy avec cette version.** Une vérification réelle doit être faite par l'utilisateur, depuis son propre espace et dans le respect des autorisations applicables.

## Matrice de compatibilité

| Élément | Preuve disponible | Limite / vérification nécessaire |
| --- | --- | --- |
| Démonstration officielle | La documentation utilise `https://demo.index-education.net/pronote/eleve.html`. Le dépôt propose `python -m pronotepy.test_pronotepy`. | Le résultat réel du test appartient au rapport d'exécution ; le test officiel ne couvre pas toutes les fonctions. |
| Version de bibliothèque | pronotepy est sous licence MIT et en mode maintenance ; le dépôt continue les corrections/adaptations annoncées. | Épingler la version effectivement testée. Les exemples de la branche principale peuvent différer de la version PyPI. |
| QR / connexion par jeton | Méthodes documentées `qrcode_login`, `token_login`, `export_credentials`. | Un accès à la démo par mot de passe ne valide pas le QR de l'établissement. |
| Lycée Samuel RAAPOTO | Page publique accessible, version annoncée 2026.2.9. | Compatibilité authentifiée **non vérifiée** par la recherche documentaire. |
| Données scolaires | API documentée pour cours datés, devoirs, notes, coefficients et évaluations. | Disponibilité dépendant du compte, des droits, du paramétrage et de la version serveur ; un résultat vide doit rester vide. |
| Alternance Q1/Q2 | Les cours datés importés portent leur date réelle. | Aucune correspondance universelle entre Q1/Q2 et semaine ISO paire/impaire n'est établie ici. Préserver le réglage scolaire de STUDYX. |
| Fuseau | Choix produit : Pacific/Tahiti. | Tester séparément les dates scolaires et les horodatages ; ne pas convertir une simple date de devoir comme un instant UTC. |
| Repli ICS | Export iCal prévu par PRONOTE lorsqu'il est autorisé. | L'ICS d'emploi du temps ne remplace pas une synchronisation des notes et coefficients. |

Sources de la matrice : [dépôt officiel pronotepy](https://github.com/bain3/pronotepy), [démarrage officiel](https://pronotepy.readthedocs.io/en/stable/quickstart.html), [API clients](https://pronotepy.readthedocs.io/en/stable/api/clients.html), [classes de données](https://pronotepy.readthedocs.io/en/stable/api/data.html). Il s'agit d'un connecteur communautaire ; le dépôt précise qu'il n'utilise pas l'API officielle HYPERPLANNING.

## Parcours QR et expiration

1. L'utilisateur ouvre lui-même son espace PRONOTE officiel et termine les étapes de sécurité demandées par son établissement.
2. Il génère un QR via le bouton prévu dans son espace et choisit un code de vérification à quatre chiffres. Le [guide officiel d'installation mobile](https://docs.index-education.com/docs_fr/fr-pronote-support-fiche-373-1533-installer-l-application-mobile.php) décrit ce parcours.
3. Le QR et son code sont transmis uniquement au connecteur privé dans l'interface dédiée. **Ne pas les envoyer dans un chat, une capture publique, une URL, une sauvegarde frontend ou un journal.** Le QR contient du matériel d'authentification.
4. Un [support officiel de septembre 2023, page 15](https://www.index-education.com/contenu/telechargement/pn/v2023.0/pdf/Atelier_Aidants_Numeriques_et_PRONOTE_2023.pdf#page=15) indique dix minutes de validité pour le code éphémère généré. Cette durée historique ne garantit pas le réglage actuel du serveur 2026 : suivre l'indication affichée par PRONOTE. En cas d'expiration, demander un nouveau QR dans l'espace officiel.

L'[API clients pronotepy](https://pronotepy.readthedocs.io/en/stable/api/clients.html) attend un objet QR comportant `login`, `jeton`, `url`, le code à quatre chiffres et un identifiant d'application `uuid` conservé entre les connexions. Certaines politiques nécessitent aussi un PIN de compte ou un appareil reconnu. Respecter les challenges ; ne pas utiliser d'option pour les contourner.

La [documentation de démarrage](https://pronotepy.readthedocs.io/en/stable/quickstart.html) précise que le jeton de connexion change à chaque connexion. Le backend doit conserver la nouvelle valeur après réussite et éviter les connexions concurrentes. Une reconnexion refusée doit produire un état « Reconnecter PRONOTE », sans boucle d'essais de codes.

## Données et synchronisation

Les [classes officielles](https://pronotepy.readthedocs.io/en/stable/api/data.html) exposent notamment les notes et évaluations par période, des coefficients parfois optionnels et des acquisitions de compétences. Ne pas convertir « Absent », « Dispense » ou une valeur manquante en zéro. Les périodes de notation (trimestres/semestres) ne sont pas l'alternance Q1/Q2.

La [documentation de démarrage](https://pronotepy.readthedocs.io/en/stable/quickstart.html) avertit que les identifiants des objets changent entre sessions et que les anciens objets doivent être renouvelés après réinitialisation. **Un identifiant distant seul ne suffit donc pas au dédoublonnage persistant.**

Choix d'ingénierie à vérifier dans le code, et non quotas officiels :

- Une synchronisation manuelle explicite, un verrou par compte, un délai minimal et une reprise progressive après erreur.
- Une synchronisation automatique peu fréquente, uniquement lorsqu'elle est activée, en ligne et avec l'application visible ; aucun maintien permanent de session.
- Des fenêtres de dates bornées, des empreintes stables et un rapprochement des modifications pour distinguer « nouveau » et « modifié ».
- Un cache IndexedDB limité aux données scolaires normalisées, isolé par compte ; aucun jeton PRONOTE, QR, code secret ou URL d'abonnement dans ce cache.
- Aucune remontée automatique de ces imports vers Supabase, une IA externe ou les fichiers publiés sur Netlify.
- Une déconnexion effaçant les secrets serveur et un effacement distinct des données importées, sans supprimer les contenus saisis manuellement dans STUDYX.

## Solution alternative ICS

L'[aide officielle de l'emploi du temps](https://doc.index-education.com/fr/pronote/parents/Vie_scolaire/Emploi_du_temps.htm) précise que l'export iCal dépend de l'autorisation de l'établissement. Depuis l'emploi du temps, sélectionner les semaines et utiliser l'export iCal proposé. Importer ensuite le fichier `.ics` personnel dans STUDYX.

Préférer le fichier à une URL d'abonnement dans cette version. Une URL d'abonnement peut donner accès au calendrier de celui qui la possède : la traiter comme une donnée confidentielle. Respecter les dates, les fuseaux, les occurrences, les exceptions et les identifiants UID de l'ICS ; un nouvel import ne doit pas multiplier les événements. Un fichier importé est un instantané, il ne se met pas à jour tout seul.

## Conditions et publication publique

Les [CGU publiques INDEX ÉDUCATION](https://www.index-education.com/fr/mentions-legales.php), mises à jour le 8 janvier 2025 selon la page consultée, visent le site `index-education.com` et ses sites associés. Leur rubrique d'utilisation interdit notamment la récupération de données sans autorisation expresse écrite, l'utilisation de technologies autres que celles prévues et la perturbation du service. **La portée exacte de ces conditions pour le service scolaire `.index-education.net`, le contrat du lycée et l'usage envisagé doit être confirmée avec l'établissement et INDEX ÉDUCATION.** L'existence de pronotepy et sa licence MIT ne prouvent pas cette autorisation.

Les [CGVU officielles du 16 septembre 2026](https://www.index-education.com/contenu/telechargement/doc/CGVU-INDEX-EDUCATION-2026.pdf) sont un contrat entre l'éditeur et le client souscripteur. Le §19.3 (p.18) décrit des transferts vers des partenaires encadrés par convention et sous la responsabilité du client. Les dispositions « Connecteurs partenaire » (pp.42–43) prévoient une activation par le chef d'établissement pour une solution partenaire. Elles ne présentent pas pronotepy comme un connecteur approuvé. Des voies officielles peuvent impliquer une souscription : aucune offre payante ne doit être activée pour STUDYX sans accord distinct. La [page officielle des connecteurs](https://www.index-education.com/fr/pronote-info326-connecteurs-partenaires.php) décrit ces intégrations.

Avant une ouverture publique du backend de synchronisation :

- [ ] Faire confirmer par écrit les conditions applicables et l'autorisation d'intégration à l'établissement / à l'éditeur, en décrivant le flux réellement prévu.
- [ ] Valider avec le responsable compétent les finalités, les données minimales, l'hébergement, la durée de conservation, l'information des familles et les modalités d'effacement.
- [ ] Vérifier l'isolation des comptes, l'authentification du backend, le chiffrement des secrets serveur, la limitation des requêtes et l'absence de secrets dans logs/cache/export.
- [ ] Terminer un essai autorisé de QR réel et une seconde synchronisation après renouvellement de session.
- [ ] Tester déconnexion, suppression, comptes séparés, mode hors ligne et retour réseau.
- [ ] Conserver l'importation ICS autorisée comme alternative ; aucune collecte d'identifiants d'autres personnes et aucun contournement.

Le fonctionnement local privé et l'importation d'un fichier personnel permettent d'avancer techniquement ; ils ne remplacent pas la vérification des conditions applicables. Cette fiche ne conclut ni à une autorisation acquise ni à une interdiction juridique générale de tout usage personnel.

## Limites de cette recherche

Lecture de documentation officielle et consultation de la page publique uniquement. Pas de tentative de connexion au lycée, pas de capture de QR privé, pas de validation d'un PIN, pas de tests de charge. La réussite du test de démonstration, les tests locaux et les essais utilisateur doivent être consignés séparément avec la version réellement exécutée.
